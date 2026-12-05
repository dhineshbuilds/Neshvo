"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { LegalLayout } from "@/components/ui/legal-layout";
import { readCookieConsent, saveCookieConsent } from "@/lib/cookie-consent";

export default function CookiesPage() {
  const [analytics, setAnalytics] = useState(true);
  const [preferences, setPreferences] = useState(true);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    const existing = readCookieConsent();
    if (existing) {
      setAnalytics(existing.analytics);
      setPreferences(existing.preferences);
    }
  }, []);

  function handleSave(nextAnalytics: boolean, nextPreferences: boolean, message: string) {
    setAnalytics(nextAnalytics);
    setPreferences(nextPreferences);
    saveCookieConsent({ analytics: nextAnalytics, preferences: nextPreferences });
    setSavedMessage(message);
  }

  return (
    <LegalLayout
      title="Cookie Policy"
      subtitle="Learn how Neshvo uses essential and optional cookies, and manage your cookie preferences at any time."
      lastUpdated="December 4, 2026"
      activeTab="cookies"
    >
      {/* Interactive Cookie Preferences Panel */}
      <section className="rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0B152B]">Manage Cookie Preferences</h2>
            <p className="text-xs text-[#4D6699] mt-0.5">
              Essential cookies are always active so authentication and security work properly.
            </p>
          </div>
          {savedMessage && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              {savedMessage}
            </span>
          )}
        </div>

        <div className="space-y-3">
          {/* Essential */}
          <div className="flex items-start justify-between gap-4 rounded-lg bg-white border border-[#E2ECFC] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#0B152B]">Strictly Necessary Cookies</p>
              <p className="text-xs text-[#4D6699] mt-0.5">
                Required for login sessions, OAuth state, CSRF protection, and storing your cookie choice.
              </p>
            </div>
            <span className="rounded-md bg-[#EBF3FF] px-2.5 py-1 text-[11px] font-bold text-[#0052FF] shrink-0">
              Always on
            </span>
          </div>

          {/* Preferences */}
          <label className="flex items-start justify-between gap-4 rounded-lg bg-white border border-[#E2ECFC] p-3.5 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#0B152B]">Preference Cookies</p>
              <p className="text-xs text-[#4D6699] mt-0.5">
                Remembers UI choices such as your selected currency (INR/USD) and billing cycle.
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#D4E3FA] accent-[#0052FF] cursor-pointer shrink-0"
            />
          </label>

          {/* Analytics */}
          <label className="flex items-start justify-between gap-4 rounded-lg bg-white border border-[#E2ECFC] p-3.5 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#0B152B]">Analytics Cookies</p>
              <p className="text-xs text-[#4D6699] mt-0.5">
                Helps us understand page performance and improve onboarding reliability.
              </p>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#D4E3FA] accent-[#0052FF] cursor-pointer shrink-0"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => handleSave(true, true, "All cookies accepted")}
            className="h-9 rounded-lg bg-[#0052FF] px-4 text-xs font-semibold text-white hover:bg-[#0040D1] transition-colors cursor-pointer"
          >
            Accept all cookies
          </button>
          <button
            type="button"
            onClick={() => handleSave(analytics, preferences, "Preferences saved")}
            className="h-9 rounded-lg border border-[#D4E3FA] bg-white px-4 text-xs font-semibold text-[#0B152B] hover:border-[#0052FF]/40 transition-colors cursor-pointer"
          >
            Save preferences
          </button>
          <button
            type="button"
            onClick={() => handleSave(false, false, "Essential only saved")}
            className="h-9 rounded-lg px-3 text-xs font-semibold text-[#4D6699] hover:text-[#0B152B] transition-colors cursor-pointer"
          >
            Essential only
          </button>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">1. What Cookies We Use</h2>
        <div className="overflow-x-auto rounded-xl border border-[#E2ECFC]">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8FBFF] text-[#0B152B] border-b border-[#E2ECFC]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Cookie / Key</th>
                <th className="px-4 py-2.5 font-semibold">Category</th>
                <th className="px-4 py-2.5 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2ECFC]">
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs text-[#0B152B]">neshvo_session / neon-auth</td>
                <td className="px-4 py-2.5">Essential</td>
                <td className="px-4 py-2.5">Keeps you securely signed in across pages.</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs text-[#0B152B]">neshvo_cookie_consent</td>
                <td className="px-4 py-2.5">Essential</td>
                <td className="px-4 py-2.5">Stores your cookie consent choices for 12 months.</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs text-[#0B152B]">neshvo_prefs</td>
                <td className="px-4 py-2.5">Preferences</td>
                <td className="px-4 py-2.5">Remembers selected pricing currency and UI settings.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">2. Controlling Cookies in Your Browser</h2>
        <p>
          You can also block or delete cookies from your browser settings at any time. Note that blocking strictly necessary cookies will prevent you from signing in to your Neshvo workspace.
        </p>
      </section>
    </LegalLayout>
  );
}
