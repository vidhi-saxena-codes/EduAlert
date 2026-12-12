"""Streamlit frontend for StudentWell AI – University Student Early Warning & Support System.

Interactive features for authorized university staff:
1. Live single-student what-if: move a slider and the result updates instantly.
2. Batch screening with clickable charts, filters, threshold impact and drill-down.
3. Transparent rule + Isolation Forest detection breakdown.
4. 12-department routing review and manual staff reassignment.
5. Human-in-the-loop draft review (never sent automatically).
6. An editable review queue that records every staff decision.
"""

from __future__ import annotations

import hashlib
import json
from datetime import datetime
from pathlib import Path
from typing import Any

import altair as alt
import numpy as np
import pandas as pd
import streamlit as st

from config.department_mapping import APPROVED_ROUTING_DEPARTMENTS
from config.thresholds import DEFAULT_THRESHOLDS, DetectionThresholds
from data.generate_dataset import ACADEMIC_DEPARTMENTS
from graph.workflow import run_studentwell_workflow
from models.isolation_forest import (
    DEFAULT_MODEL_PATH,
    EngagementIsolationForest,
    get_or_train_model,
)
from routing.department_router import apply_manual_reassignment
from utils.validators import REQUIRED_COLUMNS

PROJECT_ROOT = Path(__file__).resolve().parent
SAMPLE_CSV_PATH = PROJECT_ROOT / "data" / "students.csv"

# ---------------------------------------------------------------------------
# Design tokens
# ---------------------------------------------------------------------------
TEAL = "#1F6F78"
TEAL_SOFT = "#B9C6C8"
AMBER = "#C98A1B"
ROSE = "#B5483E"
SAGE = "#5E8C6A"
SLATE = "#8A97A0"

STATUS_STYLE: dict[str, tuple[str, str, str]] = {
    "Pending human review": ("orange", ":material/rate_review:", AMBER),
    "No significant change detected": ("green", ":material/check_circle:", SAGE),
    "Insufficient data": ("gray", ":material/help:", SLATE),
    "Processing error": ("red", ":material/error:", ROSE),
}

RULE_LABELS = {
    "attendance_decline": "Attendance decline",
    "assignment_decline": "Assignment decline",
    "marks_decline": "Marks decline",
}
OUTCOME_LABELS = {
    "rule_and_anomaly": "Threshold decline + unusual pattern",
    "rule_only": "Threshold decline",
    "anomaly_only": "Unusual pattern only",
    "neither": "No signal",
    "insufficient_data": "Insufficient data",
}
DROP_COLS = {
    "Attendance decline": "Attendance drop",
    "Assignment decline": "Assignment drop",
    "Marks decline": "Marks drop",
}
DECISIONS = ["Awaiting", "Draft approved", "No action needed"]

PRESETS: dict[str, dict[str, Any]] = {
    "Multi-indicator decline": {
        "student_id": "STU_DEMO_01", "department": "Mechanical Engineering",
        "previous_attendance": 92.0, "current_attendance": 58.0,
        "previous_assignments": 88.0, "current_assignments": 45.0,
        "previous_marks": 82.0, "current_marks": 63.0,
        "support_request": False, "support_context": "",
    },
    "Voluntary support + LMS issue": {
        "student_id": "STU_DEMO_02", "department": "Computer Science",
        "previous_attendance": 88.0, "current_attendance": 86.0,
        "previous_assignments": 85.0, "current_assignments": 83.0,
        "previous_marks": 79.0, "current_marks": 78.0,
        "support_request": True,
        "support_context": "Unable to access LMS portal for assignment upload",
    },
    "Normal stable engagement": {
        "student_id": "STU_DEMO_03", "department": "Mathematics",
        "previous_attendance": 87.0, "current_attendance": 89.0,
        "previous_assignments": 84.0, "current_assignments": 85.0,
        "previous_marks": 80.0, "current_marks": 82.0,
        "support_request": False, "support_context": "",
    },
    "Unusual engagement pattern": {
        "student_id": "STU_DEMO_04", "department": "Physics",
        "previous_attendance": 36.0, "current_attendance": 35.0,
        "previous_assignments": 45.0, "current_assignments": 92.0,
        "previous_marks": 96.0, "current_marks": 97.0,
        "support_request": False, "support_context": "",
    },
}
FORM_FIELDS = [
    "student_id", "department", "previous_attendance", "current_attendance",
    "previous_assignments", "current_assignments", "previous_marks",
    "current_marks", "support_request", "support_context",
]

st.set_page_config(
    page_title="StudentWell AI – Early Warning Dashboard",
    page_icon=":material/school:",
    layout="wide",
)

st.markdown(
    """
    <style>
    @import url('https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700&display=swap');
    /* Font on text only: a wildcard would also hit icon spans and turn icons into words. */
    .stApp, .stApp p, .stApp li, .stApp label, .stApp h1, .stApp h2, .stApp h3,
    .stApp h4, .stApp input, .stApp textarea, .stApp button p,
    .stApp [data-testid="stCaptionContainer"] { font-family: 'Public Sans', sans-serif; }
    .stApp [data-testid="stIconMaterial"],
    .stApp span[class*="material"] { font-family: 'Material Symbols Rounded', 'Material Symbols Outlined' !important; }
    .block-container { padding-top: 2.2rem; max-width: 1280px; }
    h1 { font-weight: 700; letter-spacing: -0.02em; }
    h2, h3 { font-weight: 600; letter-spacing: -0.01em; }
    div[data-testid="stTabs"] button[role="tab"] { font-weight: 600; }
    </style>
    """,
    unsafe_allow_html=True,
)


# ---------------------------------------------------------------------------
# Data, model and caching
# ---------------------------------------------------------------------------
@st.cache_resource(show_spinner="Loading Isolation Forest reference model...")
def load_reference_model() -> EngagementIsolationForest | None:
    try:
        return get_or_train_model(
            model_path=DEFAULT_MODEL_PATH,
            reference_csv_path=SAMPLE_CSV_PATH,
            thresholds=DEFAULT_THRESHOLDS,
            retrain=False,
        )
    except Exception:
        return None


@st.cache_data(show_spinner=False)
def load_reference_cohort() -> pd.DataFrame:
    """Reference cohort with decline (drop) columns, used for comparisons."""
    if not SAMPLE_CSV_PATH.exists():
        return pd.DataFrame(columns=list(DROP_COLS.values()))
    df = pd.read_csv(SAMPLE_CSV_PATH)
    return pd.DataFrame(
        {
            "Attendance drop": df["previous_attendance"] - df["current_attendance"],
            "Assignment drop": df["previous_assignments"] - df["current_assignments"],
            "Marks drop": df["previous_marks"] - df["current_marks"],
        }
    )


@st.cache_data(show_spinner=False, max_entries=512)
def evaluate_cached(
    payload_json: str, cfg: tuple[float, float, float], _model: Any
) -> dict[str, Any]:
    """Fast deterministic evaluation (no LLM) so the UI can respond live."""
    thresholds = DetectionThresholds(
        attendance_decline=cfg[0], assignment_decline=cfg[1], marks_decline=cfg[2]
    )
    return run_studentwell_workflow(
        json.loads(payload_json),
        thresholds=thresholds,
        anomaly_model=_model,
        use_llm=False,
    )


def _h(text: str) -> str:
    return hashlib.md5(text.encode("utf-8")).hexdigest()[:8]


# ---------------------------------------------------------------------------
# State
# ---------------------------------------------------------------------------
def _init_session_state() -> None:
    defaults: dict[str, Any] = {
        "latest_alert": None,
        "batch_results": [],
        "batch_sig": None,
        "batch_source": None,
        "batch_df": None,
        "review_log": {},
        "route_overrides": {},
        "ai_explanations": {},
        "flash": None,
        "att_thresh": float(DEFAULT_THRESHOLDS.attendance_decline),
        "ass_thresh": float(DEFAULT_THRESHOLDS.assignment_decline),
        "mrk_thresh": float(DEFAULT_THRESHOLDS.marks_decline),
    }
    for key, val in defaults.items():
        if key not in st.session_state:
            st.session_state[key] = val
    first = PRESETS["Multi-indicator decline"]
    for field in FORM_FIELDS:
        st.session_state.setdefault(f"f_{field}", first[field])


def _on_preset_change() -> None:
    choice = st.session_state.get("preset_choice")
    if choice in PRESETS:
        for field in FORM_FIELDS:
            st.session_state[f"f_{field}"] = PRESETS[choice][field]


def _reset_thresholds() -> None:
    st.session_state["att_thresh"] = float(DEFAULT_THRESHOLDS.attendance_decline)
    st.session_state["ass_thresh"] = float(DEFAULT_THRESHOLDS.assignment_decline)
    st.session_state["mrk_thresh"] = float(DEFAULT_THRESHOLDS.marks_decline)


def _flash(message: str) -> None:
    st.session_state["flash"] = message


def _status_badge(status: str) -> None:
    color, icon, _ = STATUS_STYLE.get(status, STATUS_STYLE["Processing error"])
    st.badge(status, icon=icon, color=color)


def _log_decision(alert: dict[str, Any], decision: str, note: str = "") -> None:
    routing = alert.get("routing", {})
    st.session_state["review_log"][str(alert.get("student_id"))] = {
        "Student": alert.get("student_id"),
        "Branch": alert.get("academic_department"),
        "Decision": decision,
        "Departments": ", ".join(routing.get("recommended_departments", [])),
        "Staff note": note,
        "Decided at": datetime.now().strftime("%Y-%m-%d %H:%M"),
    }


def _alert_to_row(idx: int, alert: dict[str, Any]) -> dict[str, Any]:
    det = alert.get("detection", {})
    rte = alert.get("routing", {})
    meas = alert.get("measurements", {}) or {}
    signals = (
        len(det.get("triggered_rules", []))
        + int(bool(det.get("anomaly_detected")))
        + int(bool(det.get("support_request")))
    )

    def drop(key: str) -> float:
        value = (meas.get(key) or {}).get("drop")
        return float(value) if value is not None else np.nan

    return {
        "_i": idx,
        "Student": alert.get("student_id"),
        "Branch": alert.get("academic_department"),
        "Status": alert.get("status"),
        "Signals": signals,
        "Declines": ", ".join(RULE_LABELS.get(r, r) for r in det.get("triggered_rules", [])),
        "Unusual pattern": bool(det.get("anomaly_detected")),
        "Support request": bool(det.get("support_request")),
        "Route to": ", ".join(rte.get("recommended_departments", [])),
        "Attendance drop": drop("attendance"),
        "Assignment drop": drop("assignments"),
        "Marks drop": drop("marks"),
    }


# ---------------------------------------------------------------------------
# Charts
# ---------------------------------------------------------------------------
def _before_after_chart(measurements: dict[str, Any]) -> alt.Chart | None:
    rows = []
    for key, label in (("attendance", "Attendance"), ("assignments", "Assignments"), ("marks", "Marks")):
        m = measurements.get(key, {}) or {}
        if m.get("previous") is not None:
            rows.append({"Indicator": label, "Period": "Previous", "Value": m["previous"]})
        if m.get("current") is not None:
            rows.append({"Indicator": label, "Period": "Current", "Value": m["current"]})
    if not rows:
        return None
    return (
        alt.Chart(pd.DataFrame(rows))
        .mark_bar(cornerRadiusTopLeft=3, cornerRadiusTopRight=3)
        .encode(
            x=alt.X("Indicator:N", axis=alt.Axis(labelAngle=0, title=None), sort=None),
            xOffset="Period:N",
            y=alt.Y("Value:Q", scale=alt.Scale(domain=[0, 100]), axis=alt.Axis(title="%")),
            color=alt.Color(
                "Period:N",
                scale=alt.Scale(domain=["Previous", "Current"], range=[TEAL_SOFT, TEAL]),
                legend=alt.Legend(orient="top", title=None),
            ),
            tooltip=["Indicator", "Period", alt.Tooltip("Value:Q", format=".1f")],
        )
        .properties(height=240)
    )


def _cohort_chart(measurements: dict[str, Any], xlabel: str, ylabel: str) -> alt.Chart | None:
    ref = load_reference_cohort()
    xcol, ycol = DROP_COLS[xlabel], DROP_COLS[ylabel]
    key_for = {"Attendance drop": "attendance", "Assignment drop": "assignments", "Marks drop": "marks"}
    sx = (measurements.get(key_for[xcol]) or {}).get("drop")
    sy = (measurements.get(key_for[ycol]) or {}).get("drop")
    if ref.empty or sx is None or sy is None:
        return None
    cohort = (
        alt.Chart(ref)
        .mark_circle(size=40, color=TEAL_SOFT, opacity=0.45)
        .encode(
            x=alt.X(f"{xcol}:Q", title=f"{xlabel} (pp)"),
            y=alt.Y(f"{ycol}:Q", title=f"{ylabel} (pp)"),
            tooltip=[alt.Tooltip(f"{xcol}:Q", format=".1f"), alt.Tooltip(f"{ycol}:Q", format=".1f")],
        )
    )
    me = pd.DataFrame({xcol: [sx], ycol: [sy], "Label": ["This student"]})
    point = (
        alt.Chart(me)
        .mark_point(size=260, filled=True, color=ROSE, stroke="white", strokeWidth=2)
        .encode(x=f"{xcol}:Q", y=f"{ycol}:Q", tooltip=["Label"])
    )
    return alt.layer(cohort, point).properties(height=240)


def _status_donut(df: pd.DataFrame) -> alt.Chart:
    counts = df["Status"].value_counts().rename_axis("Status").reset_index(name="Students")
    domain = list(STATUS_STYLE)
    return (
        alt.Chart(counts)
        .mark_arc(innerRadius=60, outerRadius=105)
        .encode(
            theta="Students:Q",
            color=alt.Color(
                "Status:N",
                scale=alt.Scale(domain=domain, range=[STATUS_STYLE[s][2] for s in domain]),
                legend=alt.Legend(orient="right", title=None),
            ),
            tooltip=["Status", "Students"],
        )
        .properties(height=280)
    )


def _branch_bar(df: pd.DataFrame) -> alt.Chart:
    counts = (
        df[df["Status"] == "Pending human review"]["Branch"]
        .fillna("Unspecified").value_counts().rename_axis("Branch").reset_index(name="Flagged")
    )
    return (
        alt.Chart(counts)
        .mark_bar(color=AMBER, cornerRadiusEnd=3)
        .encode(
            y=alt.Y("Branch:N", sort="-x", title=None),
            x=alt.X("Flagged:Q", title="Students pending review", axis=alt.Axis(tickMinStep=1)),
            tooltip=["Branch", "Flagged"],
        )
        .properties(height=280)
    )


def _explore_chart(df: pd.DataFrame, xlabel: str, ylabel: str, thresholds: DetectionThresholds):
    xcol, ycol = DROP_COLS[xlabel], DROP_COLS[ylabel]
    data = df.dropna(subset=[xcol, ycol])
    pick = alt.selection_point(name="pick", fields=["_i"], on="click", clear="dblclick")
    domain = list(STATUS_STYLE)
    thr = {
        "Attendance decline": thresholds.attendance_decline,
        "Assignment decline": thresholds.assignment_decline,
        "Marks decline": thresholds.marks_decline,
    }
    points = (
        alt.Chart(data)
        .mark_circle(opacity=0.8, stroke="white", strokeWidth=1)
        .encode(
            x=alt.X(f"{xcol}:Q", title=f"{xlabel} (pp)"),
            y=alt.Y(f"{ycol}:Q", title=f"{ylabel} (pp)"),
            size=alt.Size("Signals:Q", scale=alt.Scale(domain=[0, 5], range=[70, 420]), legend=None),
            color=alt.Color(
                "Status:N",
                scale=alt.Scale(domain=domain, range=[STATUS_STYLE[s][2] for s in domain]),
                legend=alt.Legend(orient="top", title=None),
            ),
            opacity=alt.condition(pick, alt.value(0.95), alt.value(0.5)),
            tooltip=["Student", "Branch", "Status", "Signals", "Declines",
                     alt.Tooltip(f"{xcol}:Q", format=".1f"), alt.Tooltip(f"{ycol}:Q", format=".1f")],
        )
        .add_params(pick)
    )
    rule_x = alt.Chart(pd.DataFrame({"t": [thr[xlabel]]})).mark_rule(
        strokeDash=[5, 4], color=ROSE, opacity=0.7).encode(x="t:Q")
    rule_y = alt.Chart(pd.DataFrame({"t": [thr[ylabel]]})).mark_rule(
        strokeDash=[5, 4], color=ROSE, opacity=0.7).encode(y="t:Q")
    return alt.layer(points, rule_x, rule_y).properties(height=320)


# ---------------------------------------------------------------------------
# Student detail view
# ---------------------------------------------------------------------------
def _render_alert_details(
    alert: dict[str, Any],
    key_prefix: str,
    ai_key: str | None = None,
    ai_payload: dict[str, Any] | None = None,
    thresholds: DetectionThresholds | None = None,
    model: Any = None,
    use_llm: bool = False,
) -> None:
    student_id = alert.get("student_id")

    # Re-apply any manual department override staff made earlier
    override = st.session_state["route_overrides"].get(str(student_id))
    if override and alert.get("routing"):
        alert["routing"] = apply_manual_reassignment(alert["routing"], override[0], override[1])

    status = alert.get("status", "Processing error")
    detection = alert.get("detection", {})
    explanation = alert.get("explanation", {})
    routing = alert.get("routing", {})
    support = alert.get("support", {})
    measurements = alert.get("measurements", {})

    with st.container(horizontal=True, vertical_alignment="center"):
        st.subheader(f"{student_id}", anchor=False)
        _status_badge(status)
        if alert.get("academic_department"):
            st.caption(alert["academic_department"])

    captions = {
        "Pending human review": "Staff review is needed before any outreach.",
        "No significant change detected": "No threshold declines, anomalies or support requests were found.",
        "Insufficient data": "Some engagement fields are missing, so only partial metrics are shown.",
    }
    if status in captions:
        st.caption(captions[status])
    if alert.get("errors"):
        st.error("; ".join(alert["errors"]), title="Fix these fields and run again")

    # Signal meter
    signals = (
        len(detection.get("triggered_rules", []))
        + int(bool(detection.get("anomaly_detected")))
        + int(bool(detection.get("support_request")))
    )
    st.progress(signals / 5, text=f"Signal strength: {signals} of 5")

    metrics_col, chart_col = st.columns([1, 1.25], gap="large")
    with metrics_col:
        for label, key in (("Attendance", "attendance"), ("Assignments", "assignments"), ("Marks", "marks")):
            metric = measurements.get(key, {}) or {}
            curr, prev, drop = metric.get("current"), metric.get("previous"), metric.get("drop")
            delta_str = (
                f"{round(-drop, 1):+.1f} pp (was {prev:.1f}%)"
                if drop is not None and prev is not None else None
            )
            st.metric(label, f"{curr:.1f}%" if curr is not None else "Missing", delta=delta_str, border=True)
    with chart_col:
        with st.container(border=True):
            view = st.segmented_control(
                "Chart", ["Before vs after", "Compare with cohort"],
                default="Before vs after", key=f"{key_prefix}_chartview",
                label_visibility="collapsed",
            )
            if view == "Compare with cohort":
                ax, ay = st.columns(2)
                xl = ax.selectbox("Across", list(DROP_COLS), index=0, key=f"{key_prefix}_cx")
                yl = ay.selectbox("Up", list(DROP_COLS), index=2, key=f"{key_prefix}_cy")
                chart = _cohort_chart(measurements, xl, yl)
                if chart is not None:
                    st.altair_chart(chart, width="stretch")
                    st.caption("Red dot is this student. Grey dots are the reference cohort. Further up and right means a bigger decline.")
                else:
                    st.caption("Needs both indicators to compare.")
            else:
                chart = _before_after_chart(measurements)
                if chart is not None:
                    st.altair_chart(chart, width="stretch")
                else:
                    st.caption("No indicator values to chart.")

    # Signals + explanation
    with st.container(border=True):
        st.markdown("**Signals**")
        with st.container(horizontal=True):
            triggered = detection.get("triggered_rules", [])
            for rule in triggered:
                st.badge(RULE_LABELS.get(rule, rule), icon=":material/trending_down:", color="red")
            if detection.get("anomaly_detected"):
                st.badge("Unusual pattern", icon=":material/query_stats:", color="orange")
            if detection.get("support_request"):
                st.badge("Asked for support", icon=":material/support_agent:", color="blue")
            if signals == 0:
                st.badge("No signals", icon=":material/check:", color="green")
        outcome = detection.get("outcome_category")
        st.caption(f"Outcome: {OUTCOME_LABELS.get(outcome, outcome)}")
        st.write(explanation.get("text", ""))

        if ai_payload is not None and ai_key and use_llm and status == "Pending human review":
            if st.button("Rewrite explanation with AI", icon=":material/auto_awesome:", key=f"{key_prefix}_ai_btn"):
                with st.spinner("Asking the model..."):
                    ai_alert = run_studentwell_workflow(
                        ai_payload, thresholds=thresholds, anomaly_model=model, use_llm=True
                    )
                st.session_state["ai_explanations"][ai_key] = ai_alert.get("explanation", {})
                _flash("Explanation rewritten")
                st.rerun(scope="fragment")

        with st.expander("Show detection evidence"):
            for rule_name, desc in (detection.get("rule_evidence") or {}).items():
                st.markdown(f"- **{RULE_LABELS.get(rule_name, rule_name)}:** {desc}")
            st.markdown(
                f"- **Isolation Forest score:** `{detection.get('anomaly_score')}` "
                f"({'unusual' if detection.get('anomaly_detected') else 'typical'})"
            )
            st.caption(detection.get("anomaly_note", ""))
            method, model_used = explanation.get("generation_method"), explanation.get("model_used")
            st.caption(f"Explanation written by: {method}" + (f" ({model_used})" if model_used else ""))

    route_col, support_col = st.columns(2, gap="large")
    with route_col:
        with st.container(border=True):
            st.markdown("**Where to send this**")
            rec_depts = routing.get("recommended_departments", [])
            if rec_depts:
                with st.container(horizontal=True):
                    for dept in rec_depts:
                        st.badge(dept, icon=":material/alt_route:", color="blue")
            else:
                st.caption("No department assigned yet.")
            st.write(routing.get("routing_reason", ""))

            with st.expander("Change department"):
                dkey = _h("|".join(rec_depts))
                selected_depts = st.multiselect(
                    "Support departments", options=list(APPROVED_ROUTING_DEPARTMENTS),
                    default=rec_depts, key=f"{key_prefix}_depts_{dkey}",
                )
                staff_reason = st.text_input(
                    "Why are you changing it?", placeholder="Short note for the record",
                    key=f"{key_prefix}_reason_{dkey}",
                )
                if st.button("Save department", icon=":material/save:", key=f"{key_prefix}_reassign_btn"):
                    if not selected_depts:
                        st.warning("Select at least one department.")
                    elif not staff_reason.strip():
                        st.warning("Add a short note before saving.")
                    else:
                        st.session_state["route_overrides"][str(student_id)] = (selected_depts, staff_reason)
                        _flash(f"Department saved for {student_id}")
                        st.rerun()

    with support_col:
        with st.container(border=True):
            st.markdown("**Outreach draft**")
            st.caption(support.get("recommended_action", ""))
            draft_msg = st.text_area(
                "Message (never sent automatically)", value=support.get("draft_message", ""),
                height=140, key=f"{key_prefix}_draft_{_h(support.get('draft_message', ''))}",
            )
            resources = support.get("suggested_resources", [])
            if resources:
                with st.expander("Suggested resources"):
                    for res in resources:
                        st.markdown(f"- {res}")

            decided = st.session_state["review_log"].get(str(student_id))
            if decided:
                st.success(f"{decided['Decision']} at {decided['Decided at']}", icon=":material/task_alt:")
            with st.container(horizontal=True):
                if draft_msg.strip() and st.button(
                    "Approve draft", type="primary", icon=":material/verified_user:",
                    key=f"{key_prefix}_approve_btn",
                ):
                    _log_decision(alert, "Draft approved", draft_msg.strip())
                    _flash(f"Draft approved for {student_id}")
                    st.rerun()
                if st.button("No action needed", icon=":material/do_not_disturb_on:", key=f"{key_prefix}_dismiss_btn"):
                    _log_decision(alert, "No action needed")
                    _flash(f"Marked {student_id} as no action needed")
                    st.rerun()

    with st.container(horizontal=True, horizontal_alignment="right"):
        st.download_button(
            "Download alert JSON", data=json.dumps(alert, indent=2),
            file_name=f"{student_id or 'student'}_alert.json", mime="application/json",
            icon=":material/download:", key=f"{key_prefix}_download",
        )


# ---------------------------------------------------------------------------
# Tab: single student (live)
# ---------------------------------------------------------------------------
@st.fragment
def _tab_single(thresholds: DetectionThresholds, model, use_llm: bool) -> None:
    st.pills("Start from an example", options=list(PRESETS), key="preset_choice", on_change=_on_preset_change)

    with st.container(border=True):
        c1, c2, c3 = st.columns(3, vertical_alignment="bottom")
        c1.text_input("Student ID (pseudonymous)", key="f_student_id")
        dept_options = list(ACADEMIC_DEPARTMENTS) + ["Other / Unspecified"]
        if st.session_state["f_department"] not in dept_options:
            st.session_state["f_department"] = dept_options[0]
        c2.selectbox("Academic branch", options=dept_options, key="f_department")
        c3.toggle("Student asked for support", key="f_support_request")

        m1, m2, m3 = st.columns(3, gap="medium")
        for col, title, prev_key, curr_key in (
            (m1, "Attendance", "previous_attendance", "current_attendance"),
            (m2, "Assignments", "previous_assignments", "current_assignments"),
            (m3, "Marks", "previous_marks", "current_marks"),
        ):
            with col.container(border=True):
                st.markdown(f"**{title}**")
                st.slider("Previous", 0.0, 100.0, step=1.0, format="%d%%", key=f"f_{prev_key}")
                st.slider("Current", 0.0, 100.0, step=1.0, format="%d%%", key=f"f_{curr_key}")
        if st.session_state["f_support_request"]:
            st.text_input(
                "What did the student ask for? (optional)", key="f_support_context",
                placeholder="e.g. LMS login issue, scholarship, exam timetable, counselling",
            )

    ss = st.session_state
    payload = {
        "student_id": ss["f_student_id"],
        "department": ss["f_department"],
        "previous_attendance": ss["f_previous_attendance"],
        "current_attendance": ss["f_current_attendance"],
        "previous_assignments": ss["f_previous_assignments"],
        "current_assignments": ss["f_current_assignments"],
        "previous_marks": ss["f_previous_marks"],
        "current_marks": ss["f_current_marks"],
        "support_request": bool(ss["f_support_request"]),
        "support_context": (ss["f_support_context"].strip() or None) if ss["f_support_request"] else None,
    }
    payload_json = json.dumps(payload, sort_keys=True)
    cfg = (thresholds.attendance_decline, thresholds.assignment_decline, thresholds.marks_decline)
    ai_key = _h(payload_json + str(cfg))

    alert = evaluate_cached(payload_json, cfg, model)
    ai_expl = ss["ai_explanations"].get(ai_key)
    if ai_expl:
        alert["explanation"] = ai_expl
    ss["latest_alert"] = alert

    st.caption("Results update as you move the sliders.")
    _render_alert_details(
        alert, key_prefix="single", ai_key=ai_key, ai_payload=payload,
        thresholds=thresholds, model=model, use_llm=use_llm,
    )


# ---------------------------------------------------------------------------
# Tab: batch screening
# ---------------------------------------------------------------------------
def _tab_batch(thresholds: DetectionThresholds, model) -> None:
    st.caption("Upload a CSV with these columns: " + ", ".join(f"`{c}`" for c in REQUIRED_COLUMNS))
    col_up, col_sample = st.columns([3, 1], vertical_alignment="bottom")
    uploaded_file = col_up.file_uploader("Student CSV", type=["csv"])
    if col_sample.button("Try sample cohort (20 rows)", icon=":material/dataset:", width="stretch"):
        st.session_state["batch_source"] = "sample"

    cfg = (thresholds.attendance_decline, thresholds.assignment_decline, thresholds.marks_decline)
    sig: tuple | None = None
    if uploaded_file is not None:
        sig = ("upload", uploaded_file.name, uploaded_file.size, *cfg)
        source_df_loader = lambda: pd.read_csv(uploaded_file)  # noqa: E731
    elif st.session_state["batch_source"] == "sample" and SAMPLE_CSV_PATH.exists():
        sig = ("sample", *cfg)
        source_df_loader = lambda: pd.read_csv(SAMPLE_CSV_PATH).head(20)  # noqa: E731

    if sig is not None and sig != st.session_state["batch_sig"]:
        df_input = source_df_loader()
        missing = [c for c in REQUIRED_COLUMNS if c not in df_input.columns]
        if missing:
            st.error(f"Missing columns: {', '.join(missing)}. Add them and upload again.",
                     title="CSV doesn't match the expected format")
        else:
            progress = st.progress(0.0, text="Evaluating students...")
            results, total = [], len(df_input)
            for i, (_, row) in enumerate(df_input.iterrows(), start=1):
                results.append(run_studentwell_workflow(
                    row.to_dict(), thresholds=thresholds, anomaly_model=model, use_llm=False))
                progress.progress(i / total, text=f"Evaluating students... {i}/{total}")
            progress.empty()
            st.session_state["batch_results"] = results
            st.session_state["batch_sig"] = sig

    batch_results: list[dict[str, Any]] = st.session_state["batch_results"]
    if not batch_results:
        st.info("Upload a CSV or try the sample cohort to see flagged students.", icon=":material/upload_file:")
        return

    full_df = pd.DataFrame([_alert_to_row(i, r) for i, r in enumerate(batch_results)])
    pending_cnt = int((full_df["Status"] == "Pending human review").sum())
    stable_cnt = int((full_df["Status"] == "No significant change detected").sum())
    issue_cnt = len(full_df) - pending_cnt - stable_cnt

    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Students evaluated", len(full_df), border=True)
    k2.metric("Pending review", pending_cnt, border=True)
    k3.metric("Stable", stable_cnt, border=True)
    k4.metric("Missing data / errors", issue_cnt, border=True)

    # Threshold impact (rule only) versus defaults
    def rule_hits(t: DetectionThresholds) -> int:
        hit = (
            (full_df["Attendance drop"] >= t.attendance_decline)
            | (full_df["Assignment drop"] >= t.assignment_decline)
            | (full_df["Marks drop"] >= t.marks_decline)
        )
        return int(hit.sum())

    now_hits, default_hits = rule_hits(thresholds), rule_hits(DEFAULT_THRESHOLDS)
    diff = now_hits - default_hits
    if diff == 0:
        st.caption(f":material/tune: {now_hits} students trip a decline rule at these thresholds. Change the sidebar sliders to see the effect.")
    else:
        word = "more" if diff > 0 else "fewer"
        st.caption(f":material/tune: {now_hits} students trip a decline rule, {abs(diff)} {word} than at the default thresholds.")

    # Filters
    f1, f2, f3 = st.columns([1.2, 1.2, 1], vertical_alignment="bottom")
    status_filter = f1.multiselect(
        "Status", options=list(STATUS_STYLE),
        default=["Pending human review"] if pending_cnt else [], placeholder="All statuses")
    branch_filter = f2.multiselect(
        "Branch", options=sorted(full_df["Branch"].dropna().unique()), placeholder="All branches")
    search = f3.text_input("Search student ID", placeholder="e.g. STU0042")

    view = full_df
    if status_filter:
        view = view[view["Status"].isin(status_filter)]
    if branch_filter:
        view = view[view["Branch"].isin(branch_filter)]
    if search.strip():
        view = view[view["Student"].astype(str).str.contains(search.strip(), case=False)]
    view = view.sort_values(["Signals", "Student"], ascending=[False, True]).reset_index(drop=True)

    if view.empty:
        st.info("No students match these filters. Clear a filter to see more.")
        return

    chosen_idx: int | None = None
    with st.container(border=True):
        mode = st.segmented_control(
            "Chart", ["Explore students", "Outcome mix", "By branch"],
            default="Explore students", key="batch_chart_mode", label_visibility="collapsed")
        if mode == "Outcome mix":
            st.altair_chart(_status_donut(view), width="stretch")
        elif mode == "By branch":
            if (view["Status"] == "Pending human review").any():
                st.altair_chart(_branch_bar(view), width="stretch")
            else:
                st.caption("Nobody in this view is pending review.")
        else:
            ax, ay = st.columns(2)
            xl = ax.selectbox("Across", list(DROP_COLS), index=0, key="batch_x")
            yl = ay.selectbox("Up", list(DROP_COLS), index=2, key="batch_y")
            event_chart = st.altair_chart(
                _explore_chart(view, xl, yl, thresholds),
                width="stretch", on_select="rerun", key="batch_scatter")
            st.caption("Click a dot to open that student (double-click to clear). Dashed lines show your thresholds. Bigger dots have more signals.")
            picked = (event_chart.selection or {}).get("pick") if event_chart else None
            if picked:
                chosen_idx = int(picked[0]["_i"])

    st.markdown("#### Students")
    st.caption(f"{len(view)} of {len(full_df)} students. Select a row to open the full review.")
    event = st.dataframe(
        view.drop(columns=["Attendance drop", "Assignment drop", "Marks drop"]),
        hide_index=True, width="stretch", height=min(420, 40 + 35 * len(view)),
        on_select="rerun", selection_mode="single-row",
        column_config={
            "_i": None,
            "Signals": st.column_config.ProgressColumn(
                "Signals", min_value=0, max_value=5, format="%d / 5",
                help="Threshold declines + unusual pattern + support request"),
            "Unusual pattern": st.column_config.CheckboxColumn("Unusual pattern"),
            "Support request": st.column_config.CheckboxColumn("Support request"),
        },
        key="batch_table",
    )
    st.download_button(
        "Download this list (CSV)",
        data=view.drop(columns=["_i"]).to_csv(index=False),
        file_name="studentwell_batch_summary.csv", mime="text/csv", icon=":material/download:")

    rows = event.selection.rows if event and event.selection else []
    if rows:
        chosen_idx = int(view.iloc[rows[0]]["_i"])
    if chosen_idx is not None and 0 <= chosen_idx < len(batch_results):
        st.divider()
        _render_alert_details(batch_results[chosen_idx], key_prefix=f"batch_{chosen_idx}")


# ---------------------------------------------------------------------------
# Tab: review queue
# ---------------------------------------------------------------------------
def _tab_queue() -> None:
    alerts: list[dict[str, Any]] = list(st.session_state["batch_results"])
    latest = st.session_state["latest_alert"]
    if latest is not None and all(a.get("student_id") != latest.get("student_id") for a in alerts):
        alerts.append(latest)
    pending = [a for a in alerts if a.get("status") == "Pending human review"]
    log = st.session_state["review_log"]
    awaiting = [a for a in pending if str(a.get("student_id")) not in log]

    q1, q2, q3 = st.columns(3)
    q1.metric("Awaiting decision", len(awaiting), border=True)
    q2.metric("Decided", len(log), border=True)
    q3.metric("Pending in total", len(pending), border=True)

    st.markdown("#### Awaiting decision")
    if awaiting:
        base = pd.DataFrame([_alert_to_row(i, a) for i, a in enumerate(awaiting)])
        editor_df = base[["_i", "Student", "Branch", "Signals", "Declines", "Route to"]].copy()
        editor_df["Decision"] = "Awaiting"
        editor_df["Staff note"] = ""
        edited = st.data_editor(
            editor_df, hide_index=True, width="stretch", key=f"queue_editor_{len(awaiting)}",
            disabled=["Student", "Branch", "Signals", "Declines", "Route to"],
            column_config={
                "_i": None,
                "Signals": st.column_config.ProgressColumn("Signals", min_value=0, max_value=5, format="%d / 5"),
                "Decision": st.column_config.SelectboxColumn("Decision", options=DECISIONS, required=True),
                "Staff note": st.column_config.TextColumn("Staff note", help="Optional. Draft approvals use the draft message when this is empty."),
            },
        )
        changed = edited[edited["Decision"] != "Awaiting"]
        if st.button(
            f"Save {len(changed)} decision{'s' if len(changed) != 1 else ''}",
            type="primary", icon=":material/save:", disabled=changed.empty,
        ):
            for _, row in changed.iterrows():
                alert = awaiting[int(row["_i"])]
                note = str(row["Staff note"] or "").strip()
                if row["Decision"] == "Draft approved" and not note:
                    note = alert.get("support", {}).get("draft_message", "")
                _log_decision(alert, row["Decision"], note)
            _flash(f"Saved {len(changed)} decision{'s' if len(changed) != 1 else ''}")
            st.rerun()
        st.caption("Set the Decision column on any row, then save. Nothing is sent to students.")
    else:
        st.info("Nothing is waiting for a decision.", icon=":material/task_alt:")

    st.markdown("#### Decisions this session")
    if log:
        log_df = pd.DataFrame(list(log.values()))
        pick = st.multiselect("Show decisions", DECISIONS[1:], default=DECISIONS[1:])
        st.dataframe(log_df[log_df["Decision"].isin(pick)], hide_index=True, width="stretch")
        with st.container(horizontal=True):
            st.download_button("Download decisions (CSV)", data=log_df.to_csv(index=False),
                               file_name="studentwell_decisions.csv", mime="text/csv", icon=":material/download:")
            if st.button("Undo all decisions", icon=":material/undo:"):
                st.session_state["review_log"] = {}
                _flash("Decisions cleared")
                st.rerun()
    else:
        st.caption("Decisions you save will appear here.")


# ---------------------------------------------------------------------------
# Page
# ---------------------------------------------------------------------------
def main_ui() -> None:
    _init_session_state()
    model = load_reference_model()

    flash = st.session_state.get("flash")
    if flash:
        st.toast(flash, icon=":material/check_circle:")
        st.session_state["flash"] = None

    head_l, head_r = st.columns([4, 1], vertical_alignment="bottom")
    with head_l:
        st.title("StudentWell AI", anchor=False)
        st.caption("Early-warning review for university staff: spot changes in engagement, then decide who to support.")
    with head_r:
        with st.popover("How this works", icon=":material/policy:", width="stretch"):
            st.markdown(
                "**What it does**\n\n"
                "- Compares previous and current attendance, assignments and marks.\n"
                "- Flags declines past your thresholds and unusual combinations (Isolation Forest).\n"
                "- Suggests which of 12 support departments should review the case.\n\n"
                "**What it never does**\n\n"
                "- Diagnose mental health or infer psychological risk.\n"
                "- Send a message to a student. Staff approve every draft."
            )

    with st.sidebar:
        st.header("Detection settings", anchor=False)
        st.caption("A decline at or above the threshold (in percentage points) is flagged. Every tab updates as you change these.")
        att_thresh = st.slider("Attendance", 5.0, 50.0, step=1.0, key="att_thresh", format="%d pp")
        ass_thresh = st.slider("Assignments", 5.0, 50.0, step=1.0, key="ass_thresh", format="%d pp")
        mrk_thresh = st.slider("Marks", 5.0, 50.0, step=1.0, key="mrk_thresh", format="%d pp")
        st.button("Reset to defaults", icon=":material/restart_alt:", on_click=_reset_thresholds)
        st.divider()
        use_llm = st.toggle(
            "Allow AI-written explanations", value=True,
            help="Single student only. Adds a 'Rewrite explanation with AI' button. Needs GROQ_API_KEY.")
        st.divider()
        if model is not None and model.is_fitted:
            st.caption(f":material/check_circle: Isolation Forest active ({model.training_sample_count} reference records)")
        else:
            st.warning("Isolation Forest unavailable. Only the rule engine is running.")

    thresholds = DetectionThresholds(
        attendance_decline=att_thresh, assignment_decline=ass_thresh, marks_decline=mrk_thresh)

    n_awaiting = sum(
        1 for a in st.session_state["batch_results"]
        if a.get("status") == "Pending human review"
        and str(a.get("student_id")) not in st.session_state["review_log"])
    tab_single, tab_batch, tab_queue = st.tabs([
        ":material/person: Single student",
        ":material/groups: Batch screening",
        f":material/inbox: Review queue ({n_awaiting})" if n_awaiting else ":material/inbox: Review queue",
    ])
    with tab_single:
        _tab_single(thresholds, model, use_llm)
    with tab_batch:
        _tab_batch(thresholds, model)
    with tab_queue:
        _tab_queue()


main_ui()