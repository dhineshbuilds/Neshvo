export type CookieConsentState = {
  essential: true;
  analytics: boolean;
  preferences: boolean;
  updatedAt: string;
};

const STORAGE_KEY = "neshvo_cookie_consent";
const COOKIE_NAME = "neshvo_cookie_consent";
export const COOKIE_CONSENT_EVENT = "neshvo:cookie-consent-updated";

export function readCookieConsent(): CookieConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    return {
      essential: true,
      analytics: Boolean(parsed.analytics),
      preferences: Boolean(parsed.preferences),
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCookieConsent(next: { analytics: boolean; preferences: boolean }): CookieConsentState {
  const state: CookieConsentState = {
    essential: true,
    analytics: next.analytics,
    preferences: next.preferences,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const encoded = encodeURIComponent(JSON.stringify({ analytics: state.analytics, preferences: state.preferences }));
      const maxAge = 60 * 60 * 24 * 365;
      document.cookie = `${COOKIE_NAME}=${encoded}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
      window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: state }));
    } catch {
      // Ignore storage errors in restricted browser contexts
    }
  }

  return state;
}
