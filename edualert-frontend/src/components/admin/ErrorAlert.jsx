import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "../common/Button";

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECDCA] border-l-4 border-l-[#B42318] bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-semibold">Unable to load data:</strong> {message}
        </span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
