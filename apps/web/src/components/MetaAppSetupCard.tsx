"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignalPanel, StatusChip } from "@/components/workspace/signal-ui";
import { fetchWithAppSession } from "@/lib/session-fetch";
import { useAuthStore } from "@/lib/auth-store";
import Link from "next/link";

interface AppConfigResponse {
  configured: boolean;
  appId: string | null;
  configId: string | null;
  maskedSecret: string | null;
  verifyToken: string;
  redirectUri: string;
  webhookUrl: string;
  source: "user" | "env" | "none";
}

function CopyField({ label, value }: { label?: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className={label ? "space-y-1" : ""}>
      {label && <span className="block text-[11px] font-semibold text-[#4D6699]">{label}</span>}
      <div className="flex items-center gap-2 rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3 py-2">
        <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-[#0B152B]">{value}</code>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#D4E3FA] bg-white px-2.5 text-[11px] font-semibold text-[#0052FF] hover:bg-[#EBF3FF] transition-colors cursor-pointer"
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
    </div>
  );
}

export function MetaAppSetupCard({
  onConfiguredChange,
}: {
  onConfiguredChange?: (configured: boolean) => void;
}) {
  const [config, setConfig] = useState<AppConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [appId, setAppId] = useState("");
  const [configId, setConfigId] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const requestConfig = async (url: string, init?: RequestInit) => {
    const response = await fetchWithAppSession(url, init);
    if (response.status === 401) {
      setSessionExpired(true);
      useAuthStore.getState().setUser(null);
      setShowSecret(false);
      setNotice(null);
      setError("Your Neshvo session has expired. Sign in again to update your Instagram credentials.");
    } else if (response.ok) {
      setSessionExpired(false);
    }
    return response;
  };

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await requestConfig("/api/instagram/app-config");
      if (!res.ok) {
        if (res.status !== 401) setError("Could not load Meta App credentials. Refresh to try again.");
        return;
      }
      const data = (await res.json()) as AppConfigResponse;
      setConfig(data);
      if (data.appId) setAppId(data.appId);
      if (data.configId) setConfigId(data.configId);
      onConfiguredChange?.(data.configured);
    } catch {
      setError("Could not load Meta App credentials. Check your connection and refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await requestConfig("/api/instagram/app-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: appId.trim(),
          configId: configId.trim() || null,
          ...(appSecret.trim() ? { appSecret: appSecret.trim() } : {}),
        }),
      });
      if (res.status === 401) return;
      const data = (await res.json()) as AppConfigResponse & { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not save Meta App credentials.");
        return;
      }
      setConfig(data);
      setAppSecret("");
      setShowSecret(false);
      setNotice("Credentials encrypted and saved. You can now click Connect Instagram.");
      onConfiguredChange?.(true);
    } catch {
      setError("Network error while saving credentials.");
    } finally {
      setSaving(false);
    }
  };

  const handleRotateToken = async () => {
    setRotating(true);
    setError(null);
    try {
      const res = await requestConfig("/api/instagram/app-config/rotate-token", { method: "POST" });
      if (res.status === 401) return;
      const data = (await res.json()) as { verifyToken?: string; error?: string };
      if (!res.ok || !data.verifyToken) {
        setError(data.error || "Could not rotate verify token.");
        return;
      }
      setConfig((prev) => (prev ? { ...prev, verifyToken: data.verifyToken! } : prev));
      setNotice("Webhook verify token rotated. Update the new token in Meta Developers.");
    } catch {
      setError("Network error while rotating verify token.");
    } finally {
      setRotating(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await requestConfig("/api/instagram/app-config", { method: "DELETE" });
      if (res.status === 401) return;
      const data = (await res.json()) as AppConfigResponse;
      if (res.ok) {
        setConfig(data);
        setAppId(data.appId || "");
        setConfigId(data.configId || "");
        setAppSecret("");
        setNotice("Personal Meta App credentials removed.");
        onConfiguredChange?.(data.configured);
      }
    } catch {
      setError("Could not remove credentials.");
    } finally {
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <SignalPanel className="p-6">
        <div className="h-40 animate-pulse rounded-xl bg-[#E2ECFC]" />
      </SignalPanel>
    );
  }

  return (
    <SignalPanel className="p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-[#E2ECFC]">
        <div>
          <h3 className="text-base font-bold text-[#0B152B]">Meta / Instagram API Configuration</h3>
          <p className="text-xs sm:text-sm text-[#4D6699] mt-0.5">
            Enter your Meta Developer App credentials to enable Instagram OAuth and webhooks.
          </p>
        </div>
        <StatusChip tone={config?.configured ? "success" : "neutral"}>
          {config?.configured ? "Configured" : "Not configured"}
        </StatusChip>
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-900">
          {error}
          {sessionExpired && (
            <Link href="/login?expired=1&callbackUrl=%2Finstagram%2Fsetup" className="ml-2 font-semibold underline">
              Sign in again
            </Link>
          )}
        </div>
      )}

      {notice && (
        <div role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT: Credentials Form */}
        <form onSubmit={handleSave} className="lg:col-span-5 space-y-4">
          <div>
            <label htmlFor="meta-app-id" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
              Instagram App ID
            </label>
            <input
              id="meta-app-id"
              type="text"
              inputMode="numeric"
              required
              value={appId}
              onChange={(e) => setAppId(e.target.value.replace(/\D/g, "").slice(0, 32))}
              placeholder="e.g. 123456789012345"
              className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 font-mono text-xs sm:text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:border-[#0052FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15"
            />
          </div>

          <div>
            <label htmlFor="meta-config-id" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
              Unified Login Configuration ID <span className="font-normal text-[#4D6699]">(Recommended)</span>
            </label>
            <input
              id="meta-config-id"
              type="text"
              inputMode="numeric"
              value={configId}
              onChange={(e) => setConfigId(e.target.value.replace(/\D/g, "").slice(0, 32))}
              placeholder="e.g. 2496102747819270"
              className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 font-mono text-xs sm:text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:border-[#0052FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="meta-app-secret" className="block text-xs font-semibold text-[#0B152B]">
                Instagram App Secret
              </label>
              {config?.maskedSecret && (
                <span className="font-mono text-[11px] text-[#4D6699]">Saved: {config.maskedSecret}</span>
              )}
            </div>
            <div className="relative">
              <input
                id="meta-app-secret"
                type={showSecret ? "text" : "password"}
                required={!config?.configured}
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                placeholder={config?.configured ? "Leave blank to keep existing secret" : "Paste your Meta App Secret"}
                autoComplete="new-password"
                className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] pl-3.5 pr-10 font-mono text-xs sm:text-sm text-[#0B152B] placeholder:text-[#94A3B8] focus:border-[#0052FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                aria-label={showSecret ? "Hide secret" : "Show secret"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4D6699] hover:text-[#0B152B] cursor-pointer"
              >
                {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button type="submit" disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{config?.configured ? "Update credentials" : "Save credentials"}</span>
            </Button>

            {config?.source === "user" && (
              <Button
                type="button"
                variant="secondary"
                disabled={removing}
                onClick={handleRemove}
                className="gap-1.5 text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </Button>
            )}
          </div>
        </form>

        {/* RIGHT: Copy-Paste Endpoints */}
        <div className="lg:col-span-7 space-y-3.5 rounded-2xl border border-[#E2ECFC] bg-[#F8FBFF] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-[#0B152B]">
              Meta Developer URLs &amp; Token
            </h4>
            <a
              href="https://developers.facebook.com/apps"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052FF] hover:underline"
            >
              <span>Meta Developers</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <p className="text-xs text-[#4D6699] leading-relaxed">
            Add the Redirect URI under <strong>Business Login</strong> and the Callback URL &amp; Verify Token under <strong>Webhooks</strong> (<code>comments</code>, <code>messages</code>).
          </p>

          <div className="space-y-3 pt-1">
            {config?.redirectUri && <CopyField label="OAuth Redirect URI" value={config.redirectUri} />}
            {config?.webhookUrl && <CopyField label="Webhook Callback URL" value={config.webhookUrl} />}
            {config?.verifyToken && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#4D6699]">Webhook Verify Token</span>
                  {config.source === "user" && (
                    <button
                      type="button"
                      onClick={handleRotateToken}
                      disabled={rotating}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0052FF] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${rotating ? "animate-spin" : ""}`} />
                      <span>Rotate token</span>
                    </button>
                  )}
                </div>
                <CopyField value={config.verifyToken} />
              </div>
            )}
          </div>
        </div>
      </div>
    </SignalPanel>
  );
}
