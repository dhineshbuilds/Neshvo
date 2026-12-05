import { AlertCircle } from "lucide-react";

export function PageLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
      <AlertCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-rose-600" />
      <p className="flex-1">We couldn’t load the latest information. Please try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-900 transition-colors hover:bg-rose-100 cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}
