const { EarlyWarning, Notification, Student } = require("../models");

const AVERAGE_ROUND = value => Math.round(value);

/**
 * Checks whether a trailing sequence (last 3 or 4 readings) shows a consistent
 * downward trend without triggering on tiny single-step noise.
 */
const hasConsistentDownwardTrend = (series, minNetDrop = 6) => {
    if (!Array.isArray(series) || series.length < 3) {
        return false;
    }

    const checkWindow = (windowSize, minStrictDrops) => {
        if (series.length < windowSize) return false;
        const win = series.slice(-windowSize);
        let strictDrops = 0;
        for (let i = 0; i < win.length - 1; i += 1) {
            if (win[i] < win[i + 1]) return false;
            if (win[i] > win[i + 1]) strictDrops += 1;
        }
        const netDrop = win[0] - win[win.length - 1];
        return strictDrops >= minStrictDrops && netDrop >= minNetDrop;
    };

    return checkWindow(3, 2) || checkWindow(4, 3);
};

/**
 * Detects genuine downward trends or significant drops compared with the
 * student's prior historical baseline without triggering on minor noise.
 */
const detectStudentDeclines = (student) => {
    if (!student) return [];

    const alerts = [];

    // 1. Attendance decline detection
    const rawAttHist = Array.isArray(student.attendanceHistory)
        ? student.attendanceHistory.map(h => h?.percentage).filter(v => typeof v === "number")
        : [];
    const currentAtt =
        typeof student.attendancePercentage === "number"
            ? student.attendancePercentage
            : rawAttHist.length > 0
            ? rawAttHist[rawAttHist.length - 1]
            : null;

    if (currentAtt !== null && rawAttHist.length >= 2) {
        const priorAtt = rawAttHist.slice(0, -1);
        const baselineAvg = priorAtt.reduce((sum, v) => sum + v, 0) / priorAtt.length;
        const dropFromBaseline = baselineAvg - currentAtt;
        const consistentDown = hasConsistentDownwardTrend(rawAttHist, 6);

        if ((consistentDown && dropFromBaseline >= 4) || dropFromBaseline >= 8) {
            const roundedAvg = AVERAGE_ROUND(baselineAvg);
            const severity = currentAtt < 60 || dropFromBaseline >= 15 ? "High" : "Medium";
            const summary = `Your attendance has dropped from your usual ${roundedAvg}% to ${currentAtt}%. Consider improving your class attendance.`;

            alerts.push({
                warningId: `AUTO-ATT-${student.studentId}`,
                category: "Attendance",
                severity,
                title: "Attendance Declining",
                summary,
                currentValue: currentAtt,
                baselineAverage: roundedAvg,
                reasons: [
                    `Attendance dropped from usual average of ${roundedAvg}% to ${currentAtt}%`,
                    consistentDown
                        ? "Consistent downward attendance trend across recent months"
                        : "Significant attendance drop below prior baseline"
                ],
                actionUrl: "/student/academics"
            });
        }
    }

    // 2. Academic marks decline detection
    const rawMarksHist = Array.isArray(student.academicHistory)
        ? student.academicHistory.map(h => h?.marksPercentage).filter(v => typeof v === "number")
        : [];
    const currentMarks =
        typeof student.marksPercentage === "number"
            ? student.marksPercentage
            : rawMarksHist.length > 0
            ? rawMarksHist[rawMarksHist.length - 1]
            : null;

    if (currentMarks !== null && rawMarksHist.length >= 2) {
        const priorMarks = rawMarksHist.slice(0, -1);
        const baselineAvg = priorMarks.reduce((sum, v) => sum + v, 0) / priorMarks.length;
        const dropFromBaseline = baselineAvg - currentMarks;
        const consistentDown = hasConsistentDownwardTrend(rawMarksHist, 6);

        if ((consistentDown && dropFromBaseline >= 4) || dropFromBaseline >= 7) {
            const roundedAvg = AVERAGE_ROUND(baselineAvg);
            const severity = currentMarks < 40 || dropFromBaseline >= 14 ? "High" : "Medium";
            const summary = `Your academic performance has declined from your usual ${roundedAvg}% to ${currentMarks}% compared with your previous results. Academic advisor support is available.`;

            alerts.push({
                warningId: `AUTO-ACAD-${student.studentId}`,
                category: "Academics",
                severity,
                title: "Academic Performance Declining",
                summary,
                currentValue: currentMarks,
                baselineAverage: roundedAvg,
                reasons: [
                    `Aggregate marks declined from usual average of ${roundedAvg}% to ${currentMarks}%`,
                    consistentDown
                        ? "Consistent downward academic trend across recent semesters"
                        : "Significant marks drop compared with previous semester results"
                ],
                actionUrl: "/student/academics"
            });
        }
    }

    return alerts;
};

/**
 * Synchronizes automatic EarlyWarning and Notification documents for a single student
 * idempotently (never creates duplicates, resolves auto-warnings if the student recovers).
 */
const syncStudentDeclineAlerts = async (student) => {
    if (!student?.studentId) return [];

    const detected = detectStudentDeclines(student);
    const detectedById = new Map(detected.map(a => [a.warningId, a]));
    const departmentId = student.departmentId || "DEPT-ADV";
    const autoIds = [`AUTO-ATT-${student.studentId}`, `AUTO-ACAD-${student.studentId}`];

    const existingWarnings = await EarlyWarning.find({
        warningId: { $in: autoIds }
    });
    const existingMap = new Map(existingWarnings.map(w => [w.warningId, w]));

    for (const alert of detected) {
        const existingWarning = existingMap.get(alert.warningId);
        if (!existingWarning) {
            await EarlyWarning.create({
                warningId: alert.warningId,
                studentId: student.studentId,
                departmentId,
                riskLevel: alert.severity,
                reasons: alert.reasons,
                status: "Active",
                category: alert.category,
                currentValue: alert.currentValue,
                baselineAverage: alert.baselineAverage,
                summary: alert.summary
            });
        } else if (existingWarning.status === "Active" || existingWarning.status === "Acknowledged") {
            const needsUpdate =
                existingWarning.riskLevel !== alert.severity ||
                existingWarning.currentValue !== alert.currentValue ||
                existingWarning.baselineAverage !== alert.baselineAverage ||
                existingWarning.summary !== alert.summary;
            if (needsUpdate) {
                existingWarning.riskLevel = alert.severity;
                existingWarning.reasons = alert.reasons;
                existingWarning.currentValue = alert.currentValue;
                existingWarning.baselineAverage = alert.baselineAverage;
                existingWarning.summary = alert.summary;
                existingWarning.category = alert.category;
                existingWarning.departmentId = departmentId;
                await existingWarning.save();
            }
        }

        // Persist corresponding student notification only once per warningId
        const existingNotification = await Notification.findOne({
            warningId: alert.warningId,
            studentId: student.studentId
        }).lean();

        if (!existingNotification) {
            await Notification.create({
                title: alert.title,
                message: alert.summary,
                targetRole: "Student",
                studentId: student.studentId,
                warningId: alert.warningId,
                category: alert.category,
                severity: alert.severity,
                isRead: false,
                actionUrl: alert.actionUrl
            });
        }
    }

    // Auto-resolve previously active decline warnings if the student recovered
    for (const existingWarning of existingWarnings) {
        if (
            !detectedById.has(existingWarning.warningId) &&
            (existingWarning.status === "Active" || existingWarning.status === "Acknowledged")
        ) {
            existingWarning.status = "Resolved";
            await existingWarning.save();
        }
    }

    // Return active/acknowledged decline alerts for immediate dashboard visibility
    const refreshedWarnings = await EarlyWarning.find({
        warningId: { $in: autoIds },
        status: { $in: ["Active", "Acknowledged"] }
    })
        .sort({ createdAt: -1 })
        .lean();

    return refreshedWarnings.map(w => {
        const matched = detectedById.get(w.warningId);
        return {
            warningId: w.warningId,
            category: w.category || matched?.category || "General",
            severity: w.riskLevel,
            status: w.status,
            title:
                w.category === "Attendance"
                    ? "Attendance Declining"
                    : "Academic Performance Declining",
            message: w.summary || matched?.summary || (w.reasons || [])[0] || "",
            currentValue: w.currentValue ?? matched?.currentValue ?? null,
            baselineAverage: w.baselineAverage ?? matched?.baselineAverage ?? null,
            actionUrl: "/student/academics",
            createdAt: w.createdAt
        };
    });
};

const evaluateAllStudentsDeclineAlerts = async () => {
    const students = await Student.find({}).lean();
    let totalAlertsActive = 0;
    for (const student of students) {
        const active = await syncStudentDeclineAlerts(student);
        totalAlertsActive += active.length;
    }
    return {
        studentsEvaluated: students.length,
        activeDeclineAlerts: totalAlertsActive
    };
};

module.exports = {
    detectStudentDeclines,
    syncStudentDeclineAlerts,
    evaluateAllStudentsDeclineAlerts
};
