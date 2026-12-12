const BADGE_VARIANTS = {
  resolved: "bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]",
  approved: "bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]",
  completed: "bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]",
  low: "bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]",
  "in progress": "bg-[#EFF8FF] text-[#175CD3] border-[#B2DDFF]",
  acknowledged: "bg-[#EFF8FF] text-[#175CD3] border-[#B2DDFF]",
  "under review": "bg-[#EFF8FF] text-[#175CD3] border-[#B2DDFF]",
  pending: "bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]",
  medium: "bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]",
  urgent: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
  high: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
  active: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
  rejected: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
  dismissed: "bg-[#F5F7FA] text-[#718096] border-[#E5EAF0]",
  cancelled: "bg-[#F5F7FA] text-[#718096] border-[#E5EAF0]",
  all: "bg-[#E9F2F1] text-[#287C78] border-[#CBE4E2]",
  student: "bg-[#EBF1F6] text-[#173B57] border-[#D0DCE8]",
  teacher: "bg-[#E9F2F1] text-[#287C78] border-[#CBE4E2]"
};

export function StatusBadge({ value }) {
  const key = String(value || "").toLowerCase();
  const styles =
    BADGE_VARIANTS[key] || "bg-[#F5F7FA] text-[#718096] border-[#E5EAF0]";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${styles}`}
    >
      {value || "Unknown"}
    </span>
  );
}
