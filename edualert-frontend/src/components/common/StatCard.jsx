export function StatCard({
  label,
  value,
  meta,
  icon: Icon,
  tone = "navy",
  loading = false,
  onClick
}) {
  if (loading) {
    return (
      <div className="ea-card h-28 animate-pulse p-5">
        <div className="mb-3 h-3.5 w-24 rounded bg-[#E5EAF0]" />
        <div className="mb-2 h-7 w-16 rounded bg-[#E5EAF0]" />
        <div className="h-3 w-32 rounded bg-[#F5F7FA]" />
      </div>
    );
  }

  const toneClasses = {
    navy: "bg-[#EBF1F6] text-[#173B57]",
    teal: "bg-[#E9F2F1] text-[#287C78]",
    warn: "bg-[#FFFAEB] text-[#B54708]",
    risk: "bg-[#FEF3F2] text-[#B42318]"
  };

  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`${
        onClick ? "ea-card-interactive cursor-pointer hover:-translate-y-0.5" : "ea-card"
      } w-full p-5 text-left`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-[#718096]">{label}</span>
        {Icon && (
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              toneClasses[tone] || toneClasses.navy
            }`}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <div className="tabular-nums text-[26px] font-bold leading-tight tracking-tight text-[#173B57]">
        {value}
      </div>
      {meta && <p className="mt-1.5 text-[11px] font-medium text-[#718096]">{meta}</p>}
    </Tag>
  );
}
