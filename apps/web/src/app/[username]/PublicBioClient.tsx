"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";

export interface PublicBioProfile {
  username: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  theme: string;
  whatsappNumber: string | null;
  upiId: string | null;
}

export interface PublicBioBlock {
  id: string;
  type: string;
  title: string;
  subtitle: string | null;
  url: string | null;
  intentTag: string | null;
}

export function PublicBioClient({
  profile,
  blocks,
}: {
  profile: PublicBioProfile;
  blocks: PublicBioBlock[];
}) {
  const isMidnight = profile.theme === "midnight";
  const isMinimal = profile.theme === "minimal";

  const [selectedIntent, setSelectedIntent] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedWhatsappUrl, setSubmittedWhatsappUrl] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [upiCopied, setUpiCopied] = useState(false);

  function trackClick(blockId: string) {
    fetch(`/api/bio/public/${encodeURIComponent(profile.username)}/click/${encodeURIComponent(blockId)}`, {
      method: "POST",
      keepalive: true,
    }).catch(() => {});
  }

  async function handleEnquirySubmit(e: React.FormEvent, source: "smart_funnel" | "bio_form") {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/bio/public/${encodeURIComponent(profile.username)}/enquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contact,
          intent: selectedIntent,
          budget,
          message,
          source,
        }),
      });
      const data = (await res.json()) as { success?: boolean; whatsappUrl?: string | null; error?: string };
      if (!res.ok) {
        setSubmitError(data.error || "Could not send enquiry.");
        return;
      }
      setSubmittedSuccess(true);
      setSubmittedWhatsappUrl(data.whatsappUrl || null);
      setName("");
      setContact("");
      setBudget("");
      setMessage("");
    } catch {
      setSubmitError("Network error while sending enquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyUpi() {
    if (!profile.upiId) return;
    await navigator.clipboard.writeText(profile.upiId).catch(() => {});
    setUpiCopied(true);
    window.setTimeout(() => setUpiCopied(false), 1800);
  }

  const cardSurface = isMidnight
    ? "border-white/15 bg-white/5 text-white hover:border-[#00B8FF]/60"
    : "border-[#D4E3FA] bg-white text-[#0B152B] hover:border-[#0052FF]/50 shadow-2xs";

  return (
    <div
      className={`min-h-screen flex flex-col justify-between px-4 py-10 sm:py-14 font-sans ${
        isMidnight
          ? "bg-[#0B152B] text-white"
          : isMinimal
          ? "bg-white text-[#0B152B]"
          : "bg-[#F4F8FF] text-[#0B152B]"
      }`}
    >
      <main className="w-full max-w-[540px] mx-auto space-y-6">
        {/* Profile Header */}
        <header className="text-center space-y-2.5">
          {profile.avatarUrl ? (
            <div className="mx-auto h-20 w-20 rounded-3xl overflow-hidden border border-[#D4E3FA] bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="mx-auto h-20 w-20 rounded-3xl bg-[#0052FF] text-white flex items-center justify-center text-2xl font-black shadow-sm">
              {profile.displayName[0]?.toUpperCase() || "N"}
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{profile.displayName}</h1>
          {profile.headline && (
            <p className={`text-xs sm:text-sm font-semibold ${isMidnight ? "text-slate-300" : "text-[#4D6699]"}`}>
              {profile.headline}
            </p>
          )}
          {profile.bio && (
            <p className={`text-sm leading-relaxed max-w-md mx-auto ${isMidnight ? "text-slate-300" : "text-[#243B6B]"}`}>
              {profile.bio}
            </p>
          )}
        </header>

        {/* Content Blocks */}
        <div className="space-y-3.5">
          {blocks.map((block) => {
            if (block.type === "heading") {
              return (
                <h2
                  key={block.id}
                  className={`pt-3 text-xs font-mono font-bold uppercase tracking-wider text-center ${
                    isMidnight ? "text-slate-400" : "text-[#4D6699]"
                  }`}
                >
                  {block.title}
                </h2>
              );
            }

            if (block.type === "whatsapp") {
              const waHref = profile.whatsappNumber
                ? `https://wa.me/${profile.whatsappNumber}?text=${encodeURIComponent(
                    `Hi ${profile.displayName}, I visited your Neshvo page!`
                  )}`
                : null;
              if (!waHref) return null;
              return (
                <a
                  key={block.id}
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackClick(block.id)}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 transition-all ${cardSurface}`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{block.title}</p>
                    {block.subtitle && (
                      <p className={`text-xs mt-0.5 ${isMidnight ? "text-slate-300" : "text-[#4D6699]"}`}>
                        {block.subtitle}
                      </p>
                    )}
                  </div>
                  <MessageCircle className="h-5 w-5 text-emerald-500 shrink-0" />
                </a>
              );
            }

            if (block.type === "upi") {
              if (!profile.upiId) return null;
              return (
                <div
                  key={block.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${cardSurface}`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{block.title}</p>
                    <p className="text-xs font-mono mt-0.5 opacity-80">{profile.upiId}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      trackClick(block.id);
                      handleCopyUpi();
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0052FF] px-3 text-xs font-semibold text-white hover:bg-[#0040D1] cursor-pointer shrink-0"
                  >
                    {upiCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{upiCopied ? "Copied" : "Copy UPI"}</span>
                  </button>
                </div>
              );
            }

            if (block.type === "intent_funnel" || block.type === "lead_form") {
              const options =
                block.type === "intent_funnel"
                  ? (block.subtitle || "Website, Mobile App, Consultation, Other")
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : [];
              const showForm = block.type === "lead_form" || selectedIntent !== null;

              return (
                <section
                  key={block.id}
                  className={`rounded-2xl border p-5 space-y-4 ${
                    isMidnight
                      ? "border-[#0052FF]/40 bg-white/5 text-white"
                      : "border-[#0052FF]/25 bg-white text-[#0B152B] shadow-xs"
                  }`}
                >
                  <div>
                    <h2 className="text-base font-bold">{block.title}</h2>
                    {block.type === "lead_form" && block.subtitle && (
                      <p className={`text-xs mt-0.5 ${isMidnight ? "text-slate-300" : "text-[#4D6699]"}`}>
                        {block.subtitle}
                      </p>
                    )}
                  </div>

                  {block.type === "intent_funnel" && options.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {options.map((opt) => {
                        const active = selectedIntent === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setSelectedIntent(opt);
                              setSubmittedSuccess(false);
                              trackClick(block.id);
                            }}
                            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? "bg-[#0052FF] text-white"
                                : isMidnight
                                ? "bg-white/10 text-white hover:bg-white/20"
                                : "bg-[#EBF3FF] text-[#0052FF] hover:bg-[#D6E7FF]"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {submittedSuccess ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-bold">
                        <Check className="h-4 w-4 text-emerald-600" />
                        <span>Enquiry sent!</span>
                      </div>
                      {submittedWhatsappUrl && (
                        <a
                          href={submittedWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Continue on WhatsApp</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  ) : (
                    showForm && (
                      <form
                        onSubmit={(e) =>
                          handleEnquirySubmit(e, block.type === "intent_funnel" ? "smart_funnel" : "bio_form")
                        }
                        className="space-y-3"
                      >
                        {submitError && (
                          <p className="text-xs font-medium text-rose-600">{submitError}</p>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            className="h-10 rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                          />
                          <input
                            type="text"
                            required
                            value={contact}
                            onChange={(e) => setContact(e.target.value)}
                            placeholder="WhatsApp or Email"
                            className="h-10 rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <input
                          type="text"
                          value={budget}
                          onChange={(e) => setBudget(e.target.value)}
                          placeholder="Estimated budget (optional)"
                          className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Tell us briefly what you need..."
                          className="w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] p-3 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={submitting}
                          className="h-10 w-full rounded-xl bg-[#0052FF] hover:bg-[#0040D1] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                          <span>{profile.whatsappNumber ? "Send & Continue to WhatsApp" : "Send Enquiry"}</span>
                        </button>
                      </form>
                    )
                  )}
                </section>
              );
            }

            // Default: "link" or "service"
            const safeUrl = block.url || "#";
            return (
              <a
                key={block.id}
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackClick(block.id)}
                className={`flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 transition-all ${cardSurface}`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">{block.title}</p>
                  {block.subtitle && (
                    <p className={`text-xs mt-0.5 ${isMidnight ? "text-slate-300" : "text-[#4D6699]"}`}>
                      {block.subtitle}
                    </p>
                  )}
                </div>
                <ArrowUpRight className="h-4 w-4 opacity-70 shrink-0" />
              </a>
            );
          })}
        </div>
      </main>

      <footer className="pt-12 text-center">
        <Link
          href="/"
          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
            isMidnight ? "text-slate-400 hover:text-white" : "text-[#4D6699] hover:text-[#0052FF]"
          }`}
        >
          <span>Made with</span>
          <span className="font-black">Neshvo</span>
        </Link>
      </footer>
    </div>
  );
}
