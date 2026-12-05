"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Flag, Send } from "lucide-react";

const REPORT_REASONS = [
  "Spam or misleading links",
  "Impersonation or fake identity",
  "Phishing or unsafe content",
  "Copyright or trademark issue",
  "Other",
];

function ReportFormContent() {
  const searchParams = useSearchParams();
  const initialUsername = searchParams.get("username") || "";

  const [username, setUsername] = useState(initialUsername);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim()) return;
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-[#F4F8FF] text-[#0B152B] px-4 py-12 font-sans">
      <div className="max-w-lg mx-auto space-y-6">
        <Link
          href={initialUsername ? `/${encodeURIComponent(initialUsername)}` : "/"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4D6699] hover:text-[#0052FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{initialUsername ? `Back to /${initialUsername}` : "Back to Neshvo"}</span>
        </Link>

        <div className="rounded-2xl border border-[#D4E3FA] bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#EBF3FF] text-[#0052FF] flex items-center justify-center shrink-0">
              <Flag className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Report a Neshvo Page</h1>
              <p className="text-xs text-[#4D6699]">
                Help keep Neshvo safe. Reports are reviewed by our trust &amp; safety team.
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>Report received</span>
              </div>
              <p className="text-xs leading-relaxed">
                Thank you for flagging <span className="font-mono font-semibold">/{username}</span>. We will review
                your report under &ldquo;{reason}&rdquo; shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="report-username" className="block text-xs font-semibold mb-1.5">
                  Profile Username
                </label>
                <div className="flex items-center rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3 h-10 focus-within:border-[#0052FF] focus-within:bg-white">
                  <span className="text-xs font-mono text-[#4D6699] mr-1">/</span>
                  <input
                    id="report-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value.trim().toLowerCase())}
                    placeholder="username"
                    className="w-full bg-transparent text-xs sm:text-sm font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="report-reason" className="block text-xs font-semibold mb-1.5">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3 text-xs sm:text-sm focus:border-[#0052FF] focus:bg-white focus:outline-none"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-details" className="block text-xs font-semibold mb-1.5">
                  Details
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe the issue or specific link..."
                  className="w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] p-3 text-xs sm:text-sm focus:border-[#0052FF] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="report-email" className="block text-xs font-semibold mb-1.5">
                  Your Email (Optional)
                </label>
                <input
                  id="report-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 text-xs sm:text-sm focus:border-[#0052FF] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-[#0052FF] hover:bg-[#0040D1] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Submit Report</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F8FF]" />}>
      <ReportFormContent />
    </Suspense>
  );
}
