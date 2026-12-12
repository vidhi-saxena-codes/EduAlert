export function Card({
  title,
  subtitle,
  action,
  children,
  className = "",
  bodyClassName = "",
  interactive = false
}) {
  return (
    <section
      className={`${interactive ? "ea-card-interactive" : "ea-card"} ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAF0] px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="truncate text-[15px] font-semibold tracking-tight text-[#173B57]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#718096]">{subtitle}</p>
            )}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={bodyClassName || "p-5"}>{children}</div>
    </section>
  );
}
