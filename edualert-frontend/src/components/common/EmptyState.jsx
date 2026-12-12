import { Inbox } from "lucide-react";

export function EmptyState({ title, description, action, icon: Icon = Inbox }) {
  return (
    <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F5F7FA]/70 px-6 py-8 text-center">
      {Icon && (
        <div
          className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5EAF0] bg-white text-[#718096]"
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </div>
      )}
      {title && <h4 className="text-sm font-semibold text-[#173B57]">{title}</h4>}
      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs text-[#718096]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
