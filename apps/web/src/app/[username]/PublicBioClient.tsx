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
  Share2,
} from "lucide-react";
import { PlatformLogoIcon } from "@/components/bio/PlatformLogoIcon";

export interface PublicBioProfile {
  username: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  theme: string;
  bgColor: string | null;
  cardColor: string | null;
  accentColor: string | null;
  textColor: string | null;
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

const THEME_PRESETS: Record<
  string,
  { bgColor: string; cardColor: string; accentColor: string; textColor: string }
> = {
  "ice-blue": {
    bgColor: "#F4F8FF",
    cardColor: "#FFFFFF",
    accentColor: "#0052FF",
    textColor: "#0B152B",
  },
  minimal: {
    bgColor: "#FFFFFF",
    cardColor: "#F8FAFC",
    accentColor: "#0B152B",
    textColor: "#0B152B",
  },
  midnight: {
    bgColor: "#0B152B",
    cardColor: "#15223E",
    accentColor: "#00B8FF",
    textColor: "#FFFFFF",
  },
};

export function PublicBioClient({
  profile,
  blocks,
}: {
  profile: PublicBioProfile;
  blocks: PublicBioBlock[];
}) {
  const isMidnight = profile.theme === "midnight";
  const preset = THEME_PRESETS[profile.theme] || THEME_PRESETS["ice-blue"];
  const resolvedBg = profile.bgColor || preset.bgColor;
  const resolvedCard = profile.cardColor || preset.cardColor;
  const resolvedAccent = profile.accentColor || preset.accentColor;
  const resolvedText = profile.textColor || preset.textColor;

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
  const [shareCopied, setShareCopied] = useState(false);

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

  async function handleShareProfile() {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: profile.displayName,
          text: profile.headline || `Check out ${profile.displayName} on Neshvo`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy if user cancels or share fails
      }
    }
    if (shareUrl) {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1800);
    }
  }

  const cardSurfaceStyle: React.CSSProperties = {
    backgroundColor: resolvedCard,
    borderColor: "rgba(148, 163, 184, 0.32)",
    color: resolvedText,
  };

  return (
    <div
      style={{ backgroundColor: resolvedBg, color: resolvedText }}
      className="relative min-h-screen sm:py-8 sm:px-4 font-sans overflow-x-hidden"
    >
      {/* Dimmed desktop outer backdrop so the centered box stands out */}
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none fixed inset-0 bg-slate-950/[0.16] z-0"
      />

      {/* Centered Bio Box */}
      <div
        style={{ backgroundColor: resolvedBg, color: resolvedText }}
        className="relative z-10 w-full sm:max-w-[580px] mx-auto min-h-screen sm:min-h-[calc(100vh-4rem)] sm:rounded-[28px] sm:shadow-[0_24px_60px_-15px_rgba(11,21,43,0.25)] sm:border sm:border-black/[0.06] px-4 py-6 sm:px-8 sm:py-8 flex flex-col justify-between overflow-hidden"
      >
        {/* Subtle ambient top glow inside the box */}
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(ellipse 75% 45% at 50% 0%, ${resolvedAccent}22 0%, transparent 75%)`,
          }}
          className="pointer-events-none absolute inset-x-0 top-0 h-72 z-0"
        />

        <main className="relative z-10 w-full space-y-6">
          {/* Top Action Row (Brand left, Share right) */}
          <div className="flex items-center justify-between animate-bio-fade-up">
            <Link
              href="/"
              aria-label="Neshvo Home"
              style={cardSurfaceStyle}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:scale-95"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo/neshvo-icon.png"
                alt="Neshvo"
                className="h-6 w-6 rounded-md object-contain"
              />
            </Link>

            <button
              type="button"
              onClick={handleShareProfile}
              aria-label="Share profile"
              style={cardSurfaceStyle}
              className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full border text-xs font-semibold shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:scale-95 cursor-pointer ${
                shareCopied ? "px-3.5" : "w-10"
              }`}
            >
              {shareCopied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <Share2 className="h-4 w-4 opacity-85" />
              )}
            </button>
          </div>

        {/* Profile Header */}
        <header className="text-center space-y-2.5 animate-bio-fade-up">
          {profile.avatarUrl ? (
            <div className="mx-auto h-24 w-24 rounded-full overflow-hidden border-2 border-white/90 bg-white shadow-md transition-transform duration-300 hover:scale-[1.03]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                decoding="async"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div
              style={{ backgroundColor: resolvedAccent }}
              className="mx-auto h-24 w-24 rounded-full text-white flex items-center justify-center text-2xl font-black shadow-md transition-transform duration-300 hover:scale-[1.03]"
            >
              {profile.displayName[0]?.toUpperCase() || "N"}
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{profile.displayName}</h1>
          {profile.headline && (
            <p className="text-xs sm:text-sm font-semibold opacity-75">
              {profile.headline}
            </p>
          )}
          {profile.bio && (
            <p className="text-sm leading-relaxed max-w-md mx-auto opacity-85">
              {profile.bio}
            </p>
          )}
        </header>

        {/* Content Blocks */}
        <div className="space-y-3.5">
          {blocks.map((block, index) => {
            const staggerStyle = {
              animationDelay: `${Math.min(80 + index * 40, 420)}ms`,
            };

            if (block.type === "heading") {
              return (
                <h2
                  key={block.id}
                  style={staggerStyle}
                  className="animate-bio-fade-up pt-3 text-xs font-mono font-bold uppercase tracking-wider text-center opacity-70"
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
                  style={{ ...cardSurfaceStyle, ...staggerStyle }}
                  className="group animate-bio-fade-up flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-2xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.985]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="transition-transform duration-200 group-hover:scale-105">
                      <PlatformLogoIcon type="whatsapp" title={block.title} url={waHref} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{block.title}</p>
                      {block.subtitle && (
                        <p className="text-xs mt-0.5 opacity-75">
                          {block.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 opacity-60 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </a>
              );
            }

            if (block.type === "upi") {
              if (!profile.upiId) return null;
              return (
                <div
                  key={block.id}
                  style={cardSurfaceStyle}
                  className="flex items-center justify-between gap-3 rounded-2xl border px-5 py-4 shadow-2xs"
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
                    style={{ backgroundColor: resolvedAccent }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white hover:opacity-90 cursor-pointer shrink-0"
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
                  style={cardSurfaceStyle}
                  className="rounded-2xl border p-5 space-y-4 shadow-xs"
                >
                  <div>
                    <h2 className="text-base font-bold">{block.title}</h2>
                    {block.type === "lead_form" && block.subtitle && (
                      <p className="text-xs mt-0.5 opacity-75">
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
                            style={
                              active
                                ? { backgroundColor: resolvedAccent, color: "#FFFFFF" }
                                : {
                                    backgroundColor: isMidnight ? "rgba(255,255,255,0.1)" : "rgba(148,163,184,0.16)",
                                    color: resolvedText,
                                  }
                            }
                            className="rounded-xl px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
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
                          style={{ backgroundColor: resolvedAccent }}
                          className="h-10 w-full rounded-xl hover:opacity-90 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer disabled:opacity-60"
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
                style={{ ...cardSurfaceStyle, ...staggerStyle }}
                className="group animate-bio-fade-up flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-2xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.985]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <PlatformLogoIcon type={block.type} title={block.title} url={block.url} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{block.title}</p>
                    {block.subtitle && (
                      <p className="text-xs mt-0.5 opacity-75">
                        {block.subtitle}
                      </p>
                    )}
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 opacity-60 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
              </a>
            );
          })}
        </div>
      </main>

      <footer className="relative z-10 pt-10 text-center space-y-4">
        <div>
          <Link
            href="/pages"
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0B152B] px-5 py-2.5 text-xs font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
          >
            <span>Get your own</span>
            <span className="font-black text-[#0052FF]">Neshvo</span>
          </Link>
        </div>
        <nav
          aria-label="Profile footer"
          className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] opacity-70"
        >
          <Link href="/cookies" className="hover:underline hover:opacity-100">
            Cookie Preferences
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href={`/report?username=${encodeURIComponent(profile.username)}`}
            className="hover:underline hover:opacity-100"
          >
            Report
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacy" className="hover:underline hover:opacity-100">
            Privacy
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/explore" className="hover:underline hover:opacity-100">
            Explore
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href={`/${encodeURIComponent(profile.username)}/about`}
            className="hover:underline hover:opacity-100"
          >
            About this account
          </Link>
        </nav>
      </footer>
      </div>
    </div>
  );
}
