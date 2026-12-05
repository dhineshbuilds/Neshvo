"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  COOKIE_CONSENT_EVENT,
  readCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";

export function CookieBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(readCookieConsent() === null);

    const onUpdated = () => setVisible(false);
    window.addEventListener(COOKIE_CONSENT_EVENT, onUpdated);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onUpdated);
  }, []);

  if (!visible || pathname === "/cookies") return null;

  return (
    <aside
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:w-[360px] z-50 rounded-2xl border border-[#D4E3FA] bg-white p-4 shadow-[0_14px_36px_rgba(11,21,43,0.12)]"
    >
      <div className="flex flex-col gap-3">
        <p className="text-xs text-[#243B6B] leading-relaxed">
          We use essential cookies to keep you signed in and secure, plus optional cookies to improve Neshvo.{" "}
          <Link
            href="/cookies"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0052FF] hover:underline"
          >
            Cookie Policy
          </Link>
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              saveCookieConsent({ analytics: false, preferences: false });
              setVisible(false);
            }}
            className="h-8 flex-1 rounded-lg border border-[#D4E3FA] bg-white px-3 text-xs font-semibold text-[#243B6B] hover:bg-[#F4F8FF] transition-colors cursor-pointer"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => {
              saveCookieConsent({ analytics: true, preferences: true });
              setVisible(false);
            }}
            className="h-8 flex-1 rounded-lg bg-[#0052FF] px-3 text-xs font-semibold text-white hover:bg-[#0040D1] transition-colors cursor-pointer"
          >
            Accept cookies
          </button>
        </div>
      </div>
    </aside>
  );
}
