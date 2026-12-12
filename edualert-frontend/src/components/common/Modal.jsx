import { useEffect } from "react";
import { X } from "lucide-react";

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-2xl"
};

export function Modal({ open, title, onClose, size = "md", children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = event => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="animate-ea-fade fixed inset-0 z-50 flex items-center justify-center bg-[#102B40]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-ea-modal flex max-h-[90vh] w-full ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        } flex-col overflow-hidden rounded-xl border border-[#E5EAF0] bg-white shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#E5EAF0] bg-white px-5 py-4">
          <h3 className="truncate text-[16px] font-semibold tracking-tight text-[#173B57]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] hover:bg-[#F5F7FA] hover:text-[#173B57]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
