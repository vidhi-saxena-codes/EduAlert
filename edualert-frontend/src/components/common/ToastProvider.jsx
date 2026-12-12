import { createContext, useContext, useState, useCallback } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, variant = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback(id => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, dismissToast }}>
      {children}
      <div
        className="fixed right-4 bottom-4 z-50 flex flex-col gap-2 sm:right-5 sm:bottom-5"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map(toast => {
          const isError = toast.variant === "error";
          return (
            <div
              key={toast.id}
              role="status"
              className={`animate-ea-toast flex max-w-sm items-center gap-2.5 rounded-lg border-l-4 px-3.5 py-2.5 text-xs font-medium text-white shadow-lg ${
                isError
                  ? "border-[#FDA29B] bg-[#B42318]"
                  : "border-[#287C78] bg-[#173B57]"
              }`}
            >
              {isError ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-[#FDA29B]" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7CE0DA]" aria-hidden="true" />
              )}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-white/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return ctx;
}
