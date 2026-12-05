"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Instagram,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  Send,
  X,
} from "lucide-react";
import { authClient } from "@/lib/neon";
import { useAuthStore, type UserType } from "@/lib/auth-store";
import { safeInternalPath } from "@/lib/safe-redirect";
import { OtpInput } from "./OtpInput";

type EmailFlow = "sign-in" | "sign-up" | "verify-email" | "forgot-password" | "reset-password";

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function authError(result: unknown) {
  if (!result || typeof result !== "object") return null;
  const error = (result as { error?: { code?: string; message?: string } | null }).error;
  return error ? `${error.code ?? ""} ${error.message ?? ""}`.trim() : null;
}

type NeonAuthResultData = {
  token?: unknown;
  user?: { name?: unknown; image?: unknown; emailVerified?: unknown };
};

function authResultData(result: unknown): NeonAuthResultData | null {
  if (!result || typeof result !== "object") return null;
  const data = (result as { data?: unknown }).data;
  if (!data || typeof data !== "object") return null;
  const direct = data as NeonAuthResultData & {
    session?: {
      token?: unknown;
      access_token?: unknown;
      user?: NeonAuthResultData["user"];
    } | null;
  };
  return {
    token: direct.token ?? direct.session?.token ?? direct.session?.access_token,
    user: direct.user ?? direct.session?.user,
  };
}

function friendlyAuthError(value: unknown, fallback: string) {
  const message = typeof value === "string" ? value : value instanceof Error ? value.message : "";
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid email or password") || normalized.includes("invalid credentials")) {
    return "The email or password is incorrect.";
  }
  if (normalized.includes("too many") || normalized.includes("rate limit")) {
    return "Too many attempts. Wait a few minutes, then try again.";
  }
  if (normalized.includes("expired")) return "That code has expired. Request a new one.";
  if (normalized.includes("invalid otp") || normalized.includes("invalid code")) {
    return "That verification code is not valid. Check the email and try again.";
  }
  if (normalized.includes("enter the 6-digit code")) return "Enter the 6-digit code from your email.";
  if (normalized.includes("enter your password")) return "Enter your password.";
  if (normalized.includes("already exists") || normalized.includes("user already")) {
    return "An account already exists for this email. Sign in or reset the password.";
  }
  if (normalized.includes("password") && normalized.includes("8")) {
    return "Use at least 8 characters for your password.";
  }
  return fallback;
}

function getPasswordStrength(password: string) {
  if (!password) return { score: 0, label: "", color: "bg-[#E2ECFC]" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-[#00B8FF]" };
  return { score: 4, label: "Strong", color: "bg-emerald-500" };
}

export default function LoginPage() {
  const reducedMotion = useReducedMotion();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authUser = useAuthStore((state) => state.user);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [emailFlow, setEmailFlow] = useState<EmailFlow>("sign-in");
  const [resendAfter, setResendAfter] = useState(0);
  const [loadingProvider, setLoadingProvider] = useState<"google" | "email" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("expired") === "1") {
      setError("Your session expired. Sign in again to continue.");
      return;
    }
    const callbackError = params.get("error");
    if (callbackError) {
      setError(friendlyAuthError(callbackError, "Sign-in could not be completed. Please try again."));
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated && !authUser) return;
    const params = new URLSearchParams(window.location.search);
    window.location.replace(safeInternalPath(params.get("callbackUrl")));
  }, [isAuthenticated, authUser]);

  useEffect(() => {
    if (resendAfter <= 0) return;
    const timer = window.setInterval(() => setResendAfter((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [resendAfter]);

  function validateConsent() {
    if (agreed) return true;
    setError("Please accept the Terms & Conditions and Privacy Policy to continue.");
    return false;
  }

  function changeFlow(nextFlow: EmailFlow) {
    setEmailFlow(nextFlow);
    setError(null);
    setNotice(null);
    setCode("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  }

  function validateEmail() {
    const value = normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 254) {
      setError("Enter a valid email address.");
      return null;
    }
    setEmail(value);
    return value;
  }

  function validateNewPassword() {
    if (password.length < 8 || password.length > 128) {
      setError("Use a password between 8 and 128 characters.");
      return false;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return false;
    }
    return true;
  }

  async function syncSessionAndContinue(authResult?: unknown) {
    const directData = authResultData(authResult);
    let user = directData?.user;
    let token = typeof directData?.token === "string" ? directData.token : null;

    if (!user || !token) {
      const sessionResult = await authClient.getSession();
      const sessionError = authError(sessionResult);
      if (sessionError || !sessionResult?.data?.user) throw new Error(sessionError || "No session was created.");
      user = sessionResult.data.user;
      const session = sessionResult.data.session as { token?: unknown; access_token?: unknown } | null;
      token = typeof session?.token === "string"
        ? session.token
        : typeof session?.access_token === "string" ? session.access_token : null;
    }

    let appUser: UserType | undefined;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch("/api/auth/sync-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          user: {
            name: typeof user?.name === "string" ? user.name : undefined,
            image: typeof user?.image === "string" ? user.image : undefined,
          },
          ...(token ? { session: { token } } : {}),
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as { user?: UserType };
        appUser = data.user;
        break;
      }
      if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 200 * (attempt + 1)));
    }

    if (!appUser) throw new Error("The account session could not be prepared.");
    useAuthStore.getState().setUser(appUser);
    const params = new URLSearchParams(window.location.search);
    window.location.replace(safeInternalPath(params.get("callbackUrl")));
  }

  async function sendEmailVerification(targetEmail: string) {
    const result = await authClient.emailOtp.sendVerificationOtp({
      email: targetEmail,
      type: "email-verification",
    });
    const resultError = authError(result);
    if (resultError) throw new Error(resultError);
    setResendAfter(60);
  }

  async function handleEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetEmail = validateEmail();
    if (!targetEmail) return;
    if ((emailFlow === "sign-up" || emailFlow === "sign-in") && !validateConsent()) return;
    setLoadingProvider("email");
    setError(null);
    setNotice(null);
    let authenticationSucceeded = false;
    let verificationSucceeded = false;

    try {
      if (emailFlow === "sign-in") {
        if (!password) throw new Error("Enter your password.");
        const result = await authClient.signIn.email({ email: targetEmail, password });
        const resultError = authError(result);
        if (resultError) {
          const lowerError = resultError.toLowerCase();
          if (lowerError.includes("not verified") || lowerError.includes("verify your email")) {
            await sendEmailVerification(targetEmail);
            setEmailFlow("verify-email");
            setNotice(`We sent a 6-digit code to ${targetEmail}.`);
            return;
          }
          throw new Error(resultError);
        }
        authenticationSucceeded = true;
        await syncSessionAndContinue(result);
        return;
      }

      if (emailFlow === "sign-up") {
        if (!validateNewPassword()) return;
        const localName = targetEmail.split("@")[0].replace(/[._-]+/g, " ").trim() || "Creator";
        const result = await authClient.signUp.email({ email: targetEmail, password, name: localName });
        const resultError = authError(result);
        if (resultError) throw new Error(resultError);
        const signupData = authResultData(result);
        if (signupData?.user?.emailVerified === true) {
          authenticationSucceeded = true;
          await syncSessionAndContinue(result);
          return;
        }

        setEmailFlow("verify-email");
        setCode("");
        setResendAfter(60);
        setNotice(`We sent a 6-digit code to ${targetEmail}. It expires shortly.`);
        return;
      }

      if (emailFlow === "verify-email") {
        if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit code from your email.");
        const result = await authClient.emailOtp.verifyEmail({ email: targetEmail, otp: code });
        const resultError = authError(result);
        if (resultError) throw new Error(resultError);
        verificationSucceeded = true;
        const verifiedData = authResultData(result);
        if (typeof verifiedData?.token === "string") {
          authenticationSucceeded = true;
          await syncSessionAndContinue(result);
          return;
        }
        const signInResult = await authClient.signIn.email({ email: targetEmail, password });
        const signInError = authError(signInResult);
        if (signInError) {
          setEmailFlow("sign-in");
          setCode("");
          setNotice("Email verified. Sign in to open your workspace.");
          return;
        }
        authenticationSucceeded = true;
        await syncSessionAndContinue(signInResult);
        return;
      }

      if (emailFlow === "forgot-password") {
        const result = await authClient.emailOtp.requestPasswordReset({ email: targetEmail });
        const resultError = authError(result);
        if (resultError) throw new Error(resultError);
        setEmailFlow("reset-password");
        setResendAfter(60);
        setNotice(`If an account exists for ${targetEmail}, a 6-digit reset code is on its way.`);
        return;
      }

      if (!validateNewPassword()) return;
      if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit code from your email.");
      const result = await authClient.emailOtp.resetPassword({ email: targetEmail, otp: code, password });
      const resultError = authError(result);
      if (resultError) throw new Error(resultError);
      setEmailFlow("sign-in");
      setCode("");
      setConfirmPassword("");
      setNotice("Password updated. Sign in with your new password.");
    } catch (caughtError) {
      if (verificationSucceeded) {
        setEmailFlow("sign-in");
        setCode("");
        setError(null);
        setNotice("Email verified. Sign in to open your workspace.");
      } else if (authenticationSucceeded) {
        setError(null);
        setNotice("You’re signed in. Press Sign In once more to finish opening it.");
      } else {
        setError(friendlyAuthError(caughtError, "We couldn’t complete that request. Check your details and try again."));
      }
    } finally {
      setLoadingProvider(null);
    }
  }

  async function resendCode() {
    if (resendAfter > 0 || loadingProvider) return;
    const targetEmail = validateEmail();
    if (!targetEmail) return;
    setLoadingProvider("email");
    setError(null);
    try {
      if (emailFlow === "reset-password") {
        const result = await authClient.emailOtp.requestPasswordReset({ email: targetEmail });
        const resultError = authError(result);
        if (resultError) throw new Error(resultError);
      } else {
        await sendEmailVerification(targetEmail);
      }
      setResendAfter(60);
      setNotice("A new code has been sent. Only the latest code will work.");
    } catch (caughtError) {
      setError(friendlyAuthError(caughtError, "We couldn’t send another code. Try again in a moment."));
    } finally {
      setLoadingProvider(null);
    }
  }

  async function handleGoogleLogin() {
    if (!validateConsent()) return;
    setLoadingProvider("google");
    setError(null);
    try {
      const params = new URLSearchParams(window.location.search);
      const callbackPath = safeInternalPath(params.get("callbackUrl"));
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}${callbackPath}`,
      });
      const resultError = authError(result);
      if (resultError) throw new Error(resultError);
    } catch {
      setError("Google OAuth is not configured on this instance. Please sign in with your email and password.");
      setLoadingProvider(null);
    }
  }

  const isLoading = loadingProvider !== null;
  const isEntryFlow = emailFlow === "sign-in" || emailFlow === "sign-up";
  const isLockedEmailFlow = emailFlow === "verify-email" || emailFlow === "reset-password";
  const passwordStrength = getPasswordStrength(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const heading =
    emailFlow === "sign-up"
      ? "Create your account"
      : emailFlow === "verify-email"
      ? "Check your inbox"
      : emailFlow === "forgot-password"
      ? "Forgot password?"
      : emailFlow === "reset-password"
      ? "Set a new password"
      : "Welcome back";

  const description =
    emailFlow === "sign-up"
      ? "Launch your Instagram automation workspace in seconds."
      : emailFlow === "verify-email"
      ? "Enter the 6-digit verification code we sent to your email."
      : emailFlow === "forgot-password"
      ? "Enter your email and we’ll send a 6-digit recovery code."
      : emailFlow === "reset-password"
      ? "Enter your 6-digit code and choose a new password."
      : "Sign in to your Neshvo workspace to manage automations.";

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FF] text-[#0B152B] font-sans relative overflow-x-hidden">
      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-[1140px] mx-auto px-5 sm:px-8 pt-4 pb-1 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <img
            src="/logo/neshvo-icon.png"
            alt="Neshvo"
            className="h-8 w-8 rounded-lg object-contain shrink-0"
          />
          <span className="font-inter text-xl font-black tracking-tight text-[#0B152B]">
            Nesh<span className="text-[#0052FF]">vo</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#4D6699] hover:text-[#0052FF] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to home</span>
        </Link>
      </header>

      {/* Main 2-Column Split */}
      <main className="relative z-10 flex-1 w-full max-w-[1140px] mx-auto px-5 sm:px-8 py-4 lg:py-6 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-[1.12fr_420px] gap-8 lg:gap-10 items-center">
          {/* LEFT: Product Preview */}
          <div className="space-y-5 text-left">
            <div className="space-y-2.5">
              <h1 className="font-inter text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-[-0.03em] leading-[1.08] text-[#0B152B]">
                Automate your Instagram DMs with{" "}
                <span className="text-[#0052FF]">Neshvo</span>
              </h1>

              <p className="text-sm sm:text-base text-[#4D6699] leading-relaxed max-w-lg">
                Turn comments, story mentions, and DMs into instant replies and captured leads.
              </p>
            </div>

            {/* Clean Instagram Flow Preview */}
            <div className="hidden sm:block rounded-2xl bg-white border border-[#D4E3FA] p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                {/* Left: Instagram Triggers */}
                <div className="flex flex-col gap-2 shrink-0 w-[166px]">
                  <div className="flex items-center gap-2.5 rounded-xl bg-[#F8FBFF] border border-[#D4E3FA] px-2.5 py-2">
                    <span className="h-7 w-7 rounded-lg bg-gradient-to-tr from-[#F09433] via-[#DC2743] to-[#BC1888] flex items-center justify-center text-white shrink-0">
                      <Instagram className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[11px] font-bold text-[#0B152B]">IG Post &amp; Reels</div>
                      <div className="text-[10px] text-[#4D6699]">Story mentions</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-white border border-[#0052FF]/30 px-2.5 py-2">
                    <span className="h-6 w-6 rounded-full bg-[#0052FF] text-[10px] font-bold text-white flex items-center justify-center shrink-0">
                      M
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="text-[10.5px] font-bold text-[#0B152B] truncate">mira.design</div>
                      <div className="text-[10px] text-[#4D6699] truncate">Commented “LINK”</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-xl bg-[#F8FBFF] border border-[#D4E3FA] px-2.5 py-2">
                    <span className="h-7 w-7 rounded-lg bg-[#EBF3FF] text-[#0052FF] flex items-center justify-center shrink-0">
                      <Send className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[11px] font-bold text-[#0B152B]">IG Direct</div>
                      <div className="text-[10px] text-[#4D6699]">Instant DM</div>
                    </div>
                  </div>
                </div>

                <ArrowRight className="h-4 w-4 text-[#94A3B8] shrink-0" />

                {/* Center Neshvo Hub */}
                <div className="h-11 w-11 rounded-xl bg-[#F8FBFF] border border-[#D4E3FA] flex items-center justify-center shrink-0">
                  <img
                    src="/logo/neshvo-icon.png"
                    alt="Neshvo"
                    className="h-7 w-7 rounded-md object-contain"
                  />
                </div>

                <ArrowRight className="h-4 w-4 text-[#94A3B8] shrink-0" />

                {/* Right: Instagram DM Thread */}
                <div className="flex-1 min-w-0 rounded-xl bg-[#F8FBFF] border border-[#D4E3FA] p-3 space-y-2.5">
                  <div className="flex items-center gap-2 pb-2 border-b border-[#E2ECFC]">
                    <div className="h-6 w-6 rounded-full p-[1.5px] bg-gradient-to-tr from-[#F09433] via-[#DC2743] to-[#BC1888] shrink-0">
                      <img
                        src="/avatars/owner.png"
                        alt="dhineshbuilds"
                        className="h-full w-full rounded-full object-cover border border-white"
                      />
                    </div>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-[#0B152B] truncate">
                        <span>dhineshbuilds</span>
                        <svg width="11" height="11" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" fill="#0095F6" />
                          <path d="M8.5 12.2l2.3 2.3 4.8-4.8" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div className="text-[9.5px] text-[#4D6699]">Active now</div>
                    </div>
                  </div>

                  <div className="flex justify-start">
                    <div className="max-w-[88%] rounded-[16px] rounded-bl-[4px] bg-[#EFEFEF] px-3 py-1.5 text-[11px] text-[#0B152B] leading-snug">
                      LINK — can you share the guide?
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-0.5">
                    <div className="max-w-[92%] rounded-[16px] rounded-br-[4px] bg-[#0052FF] px-3 py-1.5 text-[11px] font-medium text-white leading-snug">
                      Sent! Here is your instant access link.
                    </div>
                    <span className="text-[9px] text-[#4D6699] pr-1">Seen just now</span>
                  </div>
                </div>
              </div>
            </div>

            <ul className="hidden sm:grid grid-cols-1 gap-2 text-xs sm:text-[13px] text-[#243B6B]">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#0052FF] shrink-0" />
                <span>Replies to Reel &amp; post comments automatically</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#0052FF] shrink-0" />
                <span>Connects via official Meta OAuth — no password stored</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#0052FF] shrink-0" />
                <span>Captures leads and tracks link clicks 24/7</span>
              </li>
            </ul>
          </div>

          {/* RIGHT: Crisp White Auth Card */}
          <div className="flex justify-center lg:justify-end">
            <section
              aria-labelledby="login-title"
              className="w-full max-w-[420px] rounded-2xl bg-white border border-[#D4E3FA] p-5 sm:p-6 shadow-[0_12px_32px_rgba(11,21,43,0.06)]"
            >
              {/* Segmented Mode Switcher for Sign In / Create Account */}
              {isEntryFlow ? (
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="mb-4 grid grid-cols-2 rounded-xl bg-[#F1F6FF] p-1 border border-[#E2ECFC]"
                >
                  {(
                    [
                      { id: "sign-in", label: "Sign In" },
                      { id: "sign-up", label: "Create Account" },
                    ] as const
                  ).map((tab) => {
                    const active = emailFlow === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        disabled={isLoading}
                        onClick={() => changeFlow(tab.id)}
                        className={`relative h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          active ? "text-[#0B152B]" : "text-[#4D6699] hover:text-[#0B152B]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={reducedMotion ? undefined : "auth-tab-pill"}
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-white shadow-xs border border-[#D4E3FA]/80"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF3FF] border border-[#0052FF]/20 text-[#0052FF]">
                  {emailFlow === "verify-email" ? (
                    <MailCheck className="h-5 w-5" />
                  ) : (
                    <KeyRound className="h-5 w-5" />
                  )}
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={emailFlow}
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                >
                  <div className="mb-5">
                    <h2 id="login-title" className="text-2xl font-bold tracking-tight text-[#0B152B]">
                      {heading}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#4D6699]">{description}</p>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      aria-live="polite"
                      className="mb-4 flex items-start justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                          !
                        </span>
                        <p>{error}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setError(null)}
                        aria-label="Dismiss error"
                        className="text-rose-400 hover:text-rose-700 cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {notice && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="mb-4 flex items-start justify-between gap-2.5 rounded-xl border border-[#0052FF]/25 bg-[#EBF3FF] px-3.5 py-2.5 text-xs font-medium text-[#0B152B]"
                    >
                      <div className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0052FF]" />
                        <p>{notice}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotice(null)}
                        aria-label="Dismiss notice"
                        className="text-[#4D6699] hover:text-[#0B152B] cursor-pointer shrink-0"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleEmailSubmit} autoComplete="off" className="space-y-3.5">
                    {isLockedEmailFlow ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Mail className="h-4 w-4 text-[#0052FF] shrink-0" />
                          <span className="text-xs sm:text-sm font-semibold text-[#0B152B] truncate">
                            {email}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => changeFlow(emailFlow === "verify-email" ? "sign-up" : "forgot-password")}
                          className="text-xs font-semibold text-[#0052FF] hover:underline shrink-0 cursor-pointer"
                        >
                          Change
                        </button>
                      </div>
                    ) : (
                      <div>
                        <label htmlFor="login-email" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
                          Email address
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4D6699]" />
                          <input
                            id="login-email"
                            name="email"
                            type="email"
                            autoComplete="off"
                            inputMode="email"
                            maxLength={254}
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@company.com"
                            className="h-11 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] pl-10 pr-3.5 text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:border-[#0052FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15 transition-all"
                          />
                        </div>
                      </div>
                    )}

                    {(emailFlow === "verify-email" || emailFlow === "reset-password") && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="verification-code" className="block text-xs font-semibold text-[#0B152B]">
                            6-digit verification code
                          </label>
                          <button
                            type="button"
                            onClick={resendCode}
                            disabled={resendAfter > 0 || isLoading}
                            className="text-[11px] font-semibold text-[#0052FF] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {resendAfter > 0 ? `Resend in ${resendAfter}s` : "Resend code"}
                          </button>
                        </div>
                        <OtpInput
                          id="verification-code"
                          value={code}
                          onChange={setCode}
                          disabled={isLoading}
                        />
                        <p className="mt-1.5 text-[11px] text-[#4D6699]">
                          Tip: You can paste all 6 digits directly from your email.
                        </p>
                      </div>
                    )}

                    {(emailFlow === "sign-in" || emailFlow === "sign-up" || emailFlow === "reset-password") && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="login-password" className="block text-xs font-semibold text-[#0B152B]">
                            {emailFlow === "reset-password" ? "New password" : "Password"}
                          </label>
                          {emailFlow === "sign-in" && (
                            <button
                              type="button"
                              onClick={() => changeFlow("forgot-password")}
                              className="text-xs font-semibold text-[#0052FF] hover:underline cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4D6699]" />
                          <input
                            id="login-password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            minLength={emailFlow === "sign-in" ? undefined : 8}
                            maxLength={128}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={emailFlow === "sign-in" ? "Enter your password" : "At least 8 characters"}
                            className="h-11 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] pl-10 pr-10 text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:border-[#0052FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4D6699] hover:text-[#0B152B] cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>

                        {(emailFlow === "sign-up" || emailFlow === "reset-password") && password.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <div className="grid grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1 rounded-full transition-colors ${
                                    passwordStrength.score >= step ? passwordStrength.color : "bg-[#E2ECFC]"
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-[#4D6699]">
                              <span>{password.length >= 8 ? "8+ characters met" : "Use at least 8 characters"}</span>
                              <span className="font-semibold text-[#0B152B]">{passwordStrength.label}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {(emailFlow === "sign-up" || emailFlow === "reset-password") && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="confirm-password" className="block text-xs font-semibold text-[#0B152B]">
                            Confirm password
                          </label>
                          {confirmPassword.length > 0 && (
                            <span
                              className={`text-[11px] font-semibold ${
                                passwordsMatch ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {passwordsMatch ? "Passwords match" : "Does not match"}
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4D6699]" />
                          <input
                            id="confirm-password"
                            name="confirmPassword"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your password"
                            className="h-11 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] pl-10 pr-3.5 text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:border-[#0052FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15 transition-all"
                          />
                        </div>
                      </div>
                    )}

                    {isEntryFlow && (
                      <label className="flex items-start gap-2.5 rounded-xl border border-[#E2ECFC] bg-[#F8FBFF] px-3 py-2.5 text-xs text-[#4D6699] cursor-pointer select-none leading-snug">
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={(e) => setAgreed(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-[#D4E3FA] accent-[#0052FF] cursor-pointer shrink-0"
                        />
                        <span>
                          I accept the{" "}
                          <Link
                            href="/terms"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="font-semibold text-[#0052FF] hover:underline"
                          >
                            Terms &amp; Conditions
                          </Link>{" "}
                          and{" "}
                          <Link
                            href="/privacy"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="font-semibold text-[#0052FF] hover:underline"
                          >
                            Privacy Policy
                          </Link>
                          .
                        </span>
                      </label>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="h-11 w-full rounded-xl bg-gradient-to-r from-[#0052FF] to-[#00B8FF] hover:from-[#0040D1] hover:to-[#0099DB] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-[#0052FF]/20 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {loadingProvider === "email" ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Please wait…</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {emailFlow === "sign-up"
                              ? "Create account"
                              : emailFlow === "verify-email"
                              ? "Verify & continue"
                              : emailFlow === "forgot-password"
                              ? "Send reset code"
                              : emailFlow === "reset-password"
                              ? "Update password"
                              : "Sign In"}
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                </motion.div>
              </AnimatePresence>

              {isEntryFlow ? (
                <>
                  <div className="my-4 flex items-center gap-3 text-xs text-[#94A3B8]">
                    <span className="h-px flex-1 bg-[#E2ECFC]" />
                    <span>or continue with</span>
                    <span className="h-px flex-1 bg-[#E2ECFC]" />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    className="h-11 w-full rounded-xl border border-[#D4E3FA] bg-white hover:bg-[#F8FBFF] hover:border-[#93C5FD] text-sm font-semibold text-[#0B152B] inline-flex items-center justify-center gap-2.5 shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                  >
                    {loadingProvider === "google" ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#0052FF]" />
                    ) : (
                      <GoogleIcon />
                    )}
                    <span>{loadingProvider === "google" ? "Opening Google…" : "Continue with Google"}</span>
                  </button>

                  <p className="mt-4 text-center text-xs text-[#4D6699]">
                    {emailFlow === "sign-in" ? (
                      <>
                        New to Neshvo?{" "}
                        <button
                          type="button"
                          onClick={() => changeFlow("sign-up")}
                          className="font-bold text-[#0052FF] hover:underline cursor-pointer"
                        >
                          Create account
                        </button>
                      </>
                    ) : (
                      <>
                        Already have an account?{" "}
                        <button
                          type="button"
                          onClick={() => changeFlow("sign-in")}
                          className="font-bold text-[#0052FF] hover:underline cursor-pointer"
                        >
                          Sign in
                        </button>
                      </>
                    )}
                  </p>
                </>
              ) : (
                <div className="mt-5 pt-4 border-t border-[#EBF3FF] flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => changeFlow("sign-in")}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#4D6699] hover:text-[#0052FF] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to sign in</span>
                  </button>
                  {emailFlow === "verify-email" && (
                    <button
                      type="button"
                      onClick={() => changeFlow("sign-up")}
                      className="font-semibold text-[#0052FF] hover:underline cursor-pointer"
                    >
                      Use different email
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
