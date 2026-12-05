import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export function SessionExpired() {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
    >
      <LockKeyhole aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-600" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-amber-950">Your session has expired</p>
        <p className="mt-0.5 text-xs text-amber-800">
          Please log in again to continue where you left off.
        </p>
      </div>
      <Link
        href="/login?expired=1"
        className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100"
      >
        Log in again
      </Link>
    </div>
  );
}
