"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { PlatformLogoIcon } from "@/components/bio/PlatformLogoIcon";
import { PageSkeleton } from "@/components/PageSkeleton";
import { Button } from "@/components/ui/button";
import {
  SignalCell,
  SignalHeader,
  SignalPage,
  SignalPanel,
  StatusChip,
} from "@/components/workspace/signal-ui";

interface BioProfile {
  id: string;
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
  isPublished: boolean;
  views: number;
}

interface BioBlock {
  id: string;
  type: string;
  title: string;
  subtitle: string | null;
  url: string | null;
  intentTag: string | null;
  sortOrder: number;
  isActive: boolean;
  clicks: number;
}

interface BioEnquiry {
  id: string;
  name: string;
  contact: string;
  intent: string | null;
  budget: string | null;
  message: string | null;
  source: string;
  createdAt: string;
}

const THEME_PRESETS: Record<
  "ice-blue" | "minimal" | "midnight",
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

function validHexOrFallback(value: string, fallback: string): string {
  return /^#[0-9A-F]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}

function normalizeHexInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9a-fA-F#]/g, "").toUpperCase();
  const withoutHashes = cleaned.replace(/#/g, "").slice(0, 6);
  return `#${withoutHashes}`;
}

function splitWhatsappNumber(raw: string | null | undefined): { code: string; local: string } {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return { code: "91", local: "" };
  if (digits.length > 10) {
    return { code: digits.slice(0, digits.length - 10), local: digits.slice(-10) };
  }
  return { code: "91", local: digits };
}

function deriveUsernameFromDisplayName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "")
    .slice(0, 30);
}

const BLOCK_TYPES = [
  { value: "link", label: "Link Button" },
  { value: "intent_funnel", label: "Smart Conversion Funnel" },
  { value: "whatsapp", label: "WhatsApp Chat" },
  { value: "lead_form", label: "Lead Enquiry Form" },
  { value: "service", label: "Service Card" },
  { value: "upi", label: "UPI Payment" },
  { value: "heading", label: "Section Heading" },
] as const;

export default function MyPagesBuilderPage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [addingBlock, setAddingBlock] = useState(false);
  const [profile, setProfile] = useState<BioProfile | null>(null);
  const [blocks, setBlocks] = useState<BioBlock[]>([]);
  const [enquiries, setEnquiries] = useState<BioEnquiry[]>([]);

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [cropDraft, setCropDraft] = useState<{
    src: string;
    mime: string;
    zoom: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [whatsappCountryCode, setWhatsappCountryCode] = useState("91");
  const [whatsappLocalNumber, setWhatsappLocalNumber] = useState("");
  const [upiId, setUpiId] = useState("");
  const [theme, setTheme] = useState("ice-blue");
  const [bgColor, setBgColor] = useState(THEME_PRESETS["ice-blue"].bgColor);
  const [cardColor, setCardColor] = useState(THEME_PRESETS["ice-blue"].cardColor);
  const [accentColor, setAccentColor] = useState(THEME_PRESETS["ice-blue"].accentColor);
  const [textColor, setTextColor] = useState(THEME_PRESETS["ice-blue"].textColor);
  const [isPublished, setIsPublished] = useState(true);

  const [blockType, setBlockType] = useState<string>("link");
  const [blockTitle, setBlockTitle] = useState("");
  const [blockSubtitle, setBlockSubtitle] = useState("");
  const [blockUrl, setBlockUrl] = useState("");
  const [blockIntentTag, setBlockIntentTag] = useState("");
  const [editingBlock, setEditingBlock] = useState<{
    id: string;
    type: string;
    title: string;
    subtitle: string;
    url: string;
  } | null>(null);
  const [savingEditBlock, setSavingEditBlock] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://neshvo.dhineshbuilds.com");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    fetch("/api/bio/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { profile?: BioProfile | null; blocks?: BioBlock[]; enquiries?: BioEnquiry[] } | null) => {
        if (!data) return;
        if (data.profile) {
          setProfile(data.profile);
          setUsername(data.profile.username);
          setDisplayName(data.profile.displayName);
          setHeadline(data.profile.headline || "");
          setBio(data.profile.bio || "");
          setAvatarUrl(data.profile.avatarUrl || "");
          const parsedWa = splitWhatsappNumber(data.profile.whatsappNumber);
          setWhatsappCountryCode(parsedWa.code);
          setWhatsappLocalNumber(parsedWa.local);
          setUpiId(data.profile.upiId || "");
          const loadedTheme = data.profile.theme || "ice-blue";
          const preset =
            THEME_PRESETS[loadedTheme as keyof typeof THEME_PRESETS] || THEME_PRESETS["ice-blue"];
          setTheme(loadedTheme);
          setBgColor(data.profile.bgColor || preset.bgColor);
          setCardColor(data.profile.cardColor || preset.cardColor);
          setAccentColor(data.profile.accentColor || preset.accentColor);
          setTextColor(data.profile.textColor || preset.textColor);
          setIsPublished(data.profile.isPublished);
        }
        setBlocks(data.blocks || []);
        setEnquiries(data.enquiries || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const publicUrl = profile?.username ? `${origin}/${profile.username}` : "";
  const totalClicks = useMemo(() => blocks.reduce((sum, b) => sum + b.clicks, 0), [blocks]);
  const activeBlocks = useMemo(() => blocks.filter((b) => b.isActive), [blocks]);
  const resolvedPreviewColors = useMemo(
    () => ({
      bg: validHexOrFallback(bgColor, THEME_PRESETS["ice-blue"].bgColor),
      card: validHexOrFallback(cardColor, THEME_PRESETS["ice-blue"].cardColor),
      accent: validHexOrFallback(accentColor, THEME_PRESETS["ice-blue"].accentColor),
      text: validHexOrFallback(textColor, THEME_PRESETS["ice-blue"].textColor),
    }),
    [bgColor, cardColor, accentColor, textColor]
  );

  async function handleDownloadQr() {
    if (!publicUrl || !profile?.username) return;
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(publicUrl)}`;
    try {
      const res = await fetch(qrSrc);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${profile.username}-neshvo-qr.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(qrSrc, "_blank", "noopener,noreferrer");
    }
  }

  function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      setError("Please upload a PNG, JPG, WebP, or GIF image.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      setCropDraft({
        src: reader.result,
        mime: file.type === "image/png" ? "image/png" : "image/jpeg",
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      });
    };
    reader.readAsDataURL(file);
  }

  function handleApplyCircleCrop() {
    if (!cropDraft) return;
    const img = new Image();
    img.onload = () => {
      const size = 320;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Cover-fit the image into the 320x320 square, then apply zoom & offset
      const baseScale = Math.max(size / img.width, size / img.height);
      const drawW = img.width * baseScale * cropDraft.zoom;
      const drawH = img.height * baseScale * cropDraft.zoom;
      const dx = (size - drawW) / 2 + (cropDraft.offsetX / 100) * size;
      const dy = (size - drawH) / 2 + (cropDraft.offsetY / 100) * size;

      ctx.drawImage(img, dx, dy, drawW, drawH);

      let output = canvas.toDataURL(cropDraft.mime, 0.88);
      if (output.length > 240_000) {
        output = canvas.toDataURL("image/jpeg", 0.78);
      }
      if (output.length > 240_000) {
        setError("Image is too large even after compression. Try a smaller logo or paste an image URL.");
        return;
      }
      setAvatarUrl(output);
      setCropDraft(null);
      setNotice("Circle-fitted logo ready. Click Save profile to publish.");
    };
    img.onerror = () => setError("Could not process that image file.");
    img.src = cropDraft.src;
  }

  async function saveProfileRequest(): Promise<BioProfile | null> {
    const resolvedUsername = username.trim() || deriveUsernameFromDisplayName(displayName);
    const combinedWhatsapp = whatsappLocalNumber.trim()
      ? `${whatsappCountryCode.replace(/\D/g, "") || "91"}${whatsappLocalNumber.replace(/\D/g, "")}`
      : "";
    const res = await fetch("/api/bio/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: resolvedUsername,
        displayName,
        headline,
        bio,
        avatarUrl: avatarUrl.trim() || null,
        whatsappNumber: combinedWhatsapp,
        upiId,
        theme,
        bgColor: validHexOrFallback(bgColor, THEME_PRESETS["ice-blue"].bgColor),
        cardColor: validHexOrFallback(cardColor, THEME_PRESETS["ice-blue"].cardColor),
        accentColor: validHexOrFallback(accentColor, THEME_PRESETS["ice-blue"].accentColor),
        textColor: validHexOrFallback(textColor, THEME_PRESETS["ice-blue"].textColor),
        isPublished,
      }),
    });
    const data = (await res.json()) as { profile?: BioProfile; error?: string };
    if (!res.ok || !data.profile) {
      setError(data.error || "Could not save profile.");
      return null;
    }
    setProfile(data.profile);
    setUsername(data.profile.username);
    return data.profile;
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSavingProfile(true);
    try {
      const saved = await saveProfileRequest();
      if (saved) {
        setNotice("Profile saved.");
      }
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setAddingBlock(true);
    try {
      if (!profile) {
        if (!displayName.trim()) {
          setError("Enter your Display Name first.");
          return;
        }
        const saved = await saveProfileRequest();
        if (!saved) return;
      }
      const res = await fetch("/api/bio/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: blockType,
          title: blockTitle,
          subtitle: blockSubtitle,
          url: blockUrl,
          intentTag: blockIntentTag,
        }),
      });
      const data = (await res.json()) as { blocks?: BioBlock[]; error?: string };
      if (!res.ok || !data.blocks) {
        setError(data.error || "Could not add block.");
        return;
      }
      setBlocks(data.blocks);
      setBlockTitle("");
      setBlockSubtitle("");
      setBlockUrl("");
      setBlockIntentTag("");
      setNotice("Block added to your page.");
    } catch {
      setError("Network error while adding block.");
    } finally {
      setAddingBlock(false);
    }
  }

  async function handleBlockAction(blockId: string, payload: Record<string, unknown>) {
    const res = await fetch(`/api/bio/blocks/${blockId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as { blocks: BioBlock[] };
      setBlocks(data.blocks);
    }
  }

  async function handleDeleteBlock(blockId: string) {
    const res = await fetch(`/api/bio/blocks/${blockId}`, { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as { blocks: BioBlock[] };
      setBlocks(data.blocks);
      if (editingBlock?.id === blockId) {
        setEditingBlock(null);
      }
    }
  }

  async function handleSaveEditBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBlock) return;
    if (!editingBlock.title.trim()) {
      setError("Block title is required.");
      return;
    }
    if (editingBlock.type === "link" && !editingBlock.url.trim()) {
      setError("Enter a valid URL for this link.");
      return;
    }

    setError(null);
    setNotice(null);
    setSavingEditBlock(true);
    try {
      const res = await fetch(`/api/bio/blocks/${editingBlock.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editingBlock.title,
          subtitle: editingBlock.subtitle.trim() ? editingBlock.subtitle : null,
          url:
            editingBlock.type === "link" || editingBlock.type === "service"
              ? editingBlock.url.trim() || null
              : undefined,
        }),
      });
      const data = (await res.json()) as { blocks?: BioBlock[]; error?: string };
      if (!res.ok || !data.blocks) {
        setError(data.error || "Could not update block.");
        return;
      }
      setBlocks(data.blocks);
      setEditingBlock(null);
      setNotice("Block updated.");
    } catch {
      setError("Network error while updating block.");
    } finally {
      setSavingEditBlock(false);
    }
  }

  async function handleCopyUrl() {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="signal-page">
          <PageSkeleton kind="overview" />
        </div>
      </AppLayout>
    );
  }

  const isMidnightPreview = theme === "midnight";

  return (
    <AppLayout>
      <SignalPage>
        <SignalHeader
          title="My Pages"
          description="Build your public link-in-bio page, smart conversion funnel, and QR code."
          badge={
            <StatusChip tone={profile?.isPublished ? "success" : "neutral"}>
              {profile?.isPublished ? "Published" : "Draft"}
            </StatusChip>
          }
          actions={
            publicUrl ? (
              <>
                <Button type="button" variant="secondary" size="sm" onClick={handleCopyUrl} className="h-9 gap-2 px-3.5">
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? "Copied" : "Copy link"}</span>
                </Button>
                <Link href={`/${profile?.username}`} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="h-9 gap-2 px-3.5">
                    <span>Open page</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            ) : undefined
          }
        />

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-900">
            {error}
          </div>
        )}

        {notice && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-900">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {profile && (
          <div className="signal-panel signal-strip signal-strip--three">
            <SignalCell label="Page views" value={profile.views} hint="public profile visits" tone="violet" />
            <SignalCell label="Link clicks" value={totalClicks} hint="across active blocks" tone="pale" />
            <SignalCell label="Enquiries" value={enquiries.length} hint="captured via forms & funnels" tone="success" />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Editor & Enquiries */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Profile */}
            <SignalPanel className="p-6">
              <h2 className="text-base font-bold text-[#0B152B] mb-4">Profile</h2>
              <form id="bio-profile-form" onSubmit={handleSaveProfile} className="space-y-4">
                {/* Profile Photo / Logo */}
                <div className="rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center gap-4">
                    {avatarUrl ? (
                      <div className="h-14 w-14 rounded-full overflow-hidden border border-[#D4E3FA] bg-white shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={avatarUrl} alt="Profile logo preview" className="h-full w-full object-cover" />
                      </div>
                    ) : (
                      <div className="h-14 w-14 rounded-full bg-[#0052FF] text-white flex items-center justify-center text-lg font-black shrink-0">
                        {(displayName || "N")[0].toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-[200px] space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4E3FA] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B152B] hover:border-[#0052FF] cursor-pointer transition-colors">
                          <Upload className="h-3.5 w-3.5 text-[#0052FF]" />
                          <span>Upload Logo / Photo</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={handleAvatarFileChange}
                            className="sr-only"
                          />
                        </label>
                        {avatarUrl && !cropDraft && (
                          <button
                            type="button"
                            onClick={() =>
                              setCropDraft({
                                src: avatarUrl,
                                mime: "image/png",
                                zoom: 1,
                                offsetX: 0,
                                offsetY: 0,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D4E3FA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B152B] hover:border-[#0052FF] transition-colors"
                          >
                            <span>Adjust circle fit</span>
                          </button>
                        )}
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setAvatarUrl("");
                              setCropDraft(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D4E3FA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4D6699] hover:text-rose-600 transition-colors"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={avatarUrl.startsWith("data:") ? "" : avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder={avatarUrl.startsWith("data:") ? "Uploaded image ready (or paste an https:// URL)" : "Or paste an image URL (https://...)"}
                        className="h-8 w-full rounded-lg border border-[#D4E3FA] bg-white px-2.5 text-[11px] text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                      />
                    </div>
                  </div>

                  {cropDraft && (
                    <div className="rounded-xl border border-[#D4E3FA] bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B152B]">
                          Circle Fit &amp; Zoom
                        </span>
                        <span className="text-[11px] font-mono text-[#4D6699]">
                          {Math.round(cropDraft.zoom * 100)}%
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-[#0052FF] bg-[#F4F8FF] shrink-0 relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={cropDraft.src}
                            alt="Circle crop preview"
                            style={{
                              transform: `translate(${cropDraft.offsetX}%, ${cropDraft.offsetY}%) scale(${cropDraft.zoom})`,
                              transformOrigin: "center center",
                            }}
                            className="h-full w-full object-cover transition-transform duration-75"
                          />
                        </div>
                        <div className="flex-1 w-full space-y-2">
                          <label className="flex items-center justify-between gap-3 text-[11px] font-medium text-[#243B6B]">
                            <span className="w-16 shrink-0">Zoom</span>
                            <input
                              type="range"
                              min={1}
                              max={2.2}
                              step={0.02}
                              value={cropDraft.zoom}
                              onChange={(e) =>
                                setCropDraft((prev) => (prev ? { ...prev, zoom: Number(e.target.value) } : null))
                              }
                              className="w-full accent-[#0052FF]"
                            />
                          </label>
                          <label className="flex items-center justify-between gap-3 text-[11px] font-medium text-[#243B6B]">
                            <span className="w-16 shrink-0">Left / Right</span>
                            <input
                              type="range"
                              min={-40}
                              max={40}
                              step={1}
                              value={cropDraft.offsetX}
                              onChange={(e) =>
                                setCropDraft((prev) => (prev ? { ...prev, offsetX: Number(e.target.value) } : null))
                              }
                              className="w-full accent-[#0052FF]"
                            />
                          </label>
                          <label className="flex items-center justify-between gap-3 text-[11px] font-medium text-[#243B6B]">
                            <span className="w-16 shrink-0">Up / Down</span>
                            <input
                              type="range"
                              min={-40}
                              max={40}
                              step={1}
                              value={cropDraft.offsetY}
                              onChange={(e) =>
                                setCropDraft((prev) => (prev ? { ...prev, offsetY: Number(e.target.value) } : null))
                              }
                              className="w-full accent-[#0052FF]"
                            />
                          </label>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setCropDraft(null)}
                        >
                          Cancel
                        </Button>
                        <Button type="button" size="sm" onClick={handleApplyCircleCrop}>
                          Apply circle fit
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="bio-display-name" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
                    Display Name
                  </label>
                  <input
                    id="bio-display-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setDisplayName(nextName);
                      setUsername(deriveUsernameFromDisplayName(nextName));
                    }}
                    placeholder="DhineshBuilds"
                    className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] font-mono text-[#4D6699]">
                    Public link: {origin}/{username || deriveUsernameFromDisplayName(displayName) || "yourname"}
                  </p>
                </div>

                <div>
                  <label htmlFor="bio-headline" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
                    Headline
                  </label>
                  <input
                    id="bio-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Custom Software • Web • Mobile • AI"
                    className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="bio-description" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
                    Bio
                  </label>
                  <textarea
                    id="bio-description"
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Helping creators and businesses automate DMs and capture leads."
                    className="w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] p-3 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-5">
                    <label htmlFor="bio-whatsapp" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
                      WhatsApp Number
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-2.5 h-10 w-20 shrink-0 focus-within:border-[#0052FF] focus-within:bg-white">
                        <span className="text-xs font-mono text-[#4D6699] mr-0.5">+</span>
                        <input
                          id="bio-whatsapp-code"
                          aria-label="Country code"
                          type="text"
                          inputMode="numeric"
                          value={whatsappCountryCode}
                          onChange={(e) => setWhatsappCountryCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                          placeholder="91"
                          className="w-full bg-transparent font-mono text-xs text-[#0B152B] focus:outline-none"
                        />
                      </div>
                      <input
                        id="bio-whatsapp"
                        type="text"
                        inputMode="numeric"
                        value={whatsappLocalNumber}
                        onChange={(e) => setWhatsappLocalNumber(e.target.value.replace(/\D/g, "").slice(0, 12))}
                        placeholder="9025873422"
                        className="h-10 w-full min-w-0 rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 font-mono text-xs text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="bio-upi" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
                      UPI ID (Optional)
                    </label>
                    <input
                      id="bio-upi"
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="name@upi"
                      className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3.5 font-mono text-xs text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="bio-theme" className="block text-xs font-semibold text-[#0B152B] mb-1.5">
                      Theme
                    </label>
                    <select
                      id="bio-theme"
                      value={theme}
                      onChange={(e) => {
                        const nextTheme = e.target.value;
                        setTheme(nextTheme);
                        const preset = THEME_PRESETS[nextTheme as keyof typeof THEME_PRESETS];
                        if (preset) {
                          setBgColor(preset.bgColor);
                          setCardColor(preset.cardColor);
                          setAccentColor(preset.accentColor);
                          setTextColor(preset.textColor);
                        }
                      }}
                      className="h-10 w-full rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] px-3 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:bg-white focus:outline-none"
                    >
                      <option value="ice-blue">Ice Blue</option>
                      <option value="minimal">Minimal White</option>
                      <option value="midnight">Midnight Navy</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                </div>

                {/* 4 Brand Color Picks */}
                <div className="rounded-xl border border-[#D4E3FA] bg-[#F8FBFF] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0B152B]">Brand Colors</span>
                    <button
                      type="button"
                      onClick={() => {
                        const preset = THEME_PRESETS["ice-blue"];
                        setTheme("ice-blue");
                        setBgColor(preset.bgColor);
                        setCardColor(preset.cardColor);
                        setAccentColor(preset.accentColor);
                        setTextColor(preset.textColor);
                      }}
                      className="text-[11px] font-semibold text-[#0052FF] hover:underline"
                    >
                      Reset to Ice Blue
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      [
                        {
                          id: "color-bg",
                          label: "Background",
                          value: bgColor,
                          setter: setBgColor,
                          fallback: THEME_PRESETS["ice-blue"].bgColor,
                        },
                        {
                          id: "color-card",
                          label: "Card / Button",
                          value: cardColor,
                          setter: setCardColor,
                          fallback: THEME_PRESETS["ice-blue"].cardColor,
                        },
                        {
                          id: "color-accent",
                          label: "Accent / CTA",
                          value: accentColor,
                          setter: setAccentColor,
                          fallback: THEME_PRESETS["ice-blue"].accentColor,
                        },
                        {
                          id: "color-text",
                          label: "Text",
                          value: textColor,
                          setter: setTextColor,
                          fallback: THEME_PRESETS["ice-blue"].textColor,
                        },
                      ] as const
                    ).map((item) => {
                      const safePickerHex = validHexOrFallback(item.value, item.fallback);
                      return (
                        <div key={item.id} className="space-y-1">
                          <label htmlFor={item.id} className="block text-[11px] font-medium text-[#4D6699]">
                            {item.label}
                          </label>
                          <div className="flex items-center gap-1.5 rounded-lg border border-[#D4E3FA] bg-white px-2 h-9 focus-within:border-[#0052FF]">
                            <input
                              type="color"
                              aria-label={`${item.label} color picker`}
                              value={safePickerHex}
                              onChange={(e) => {
                                setTheme("custom");
                                item.setter(e.target.value.toUpperCase());
                              }}
                              className="h-5 w-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                            />
                            <input
                              id={item.id}
                              type="text"
                              value={item.value}
                              maxLength={7}
                              onChange={(e) => {
                                setTheme("custom");
                                item.setter(normalizeHexInput(e.target.value));
                              }}
                              placeholder={item.fallback}
                              className="w-full min-w-0 bg-transparent font-mono text-[11px] text-[#0B152B] focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </form>
            </SignalPanel>

            {/* 2. Blocks Builder */}
            <SignalPanel className="p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#0B152B]">Content Blocks</h2>
                <p className="text-xs text-[#4D6699] mt-0.5">
                  Add links, WhatsApp buttons, Smart Conversion Funnels, or Lead Forms.
                </p>
              </div>

              <form onSubmit={handleAddBlock} className="rounded-xl border border-[#E2ECFC] bg-[#F8FBFF] p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={blockType}
                    onChange={(e) => setBlockType(e.target.value)}
                    aria-label="Block type"
                    className="h-10 rounded-xl border border-[#D4E3FA] bg-white px-3 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                  >
                    {BLOCK_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={blockTitle}
                    onChange={(e) => setBlockTitle(e.target.value)}
                    placeholder={
                      blockType === "intent_funnel"
                        ? "What are you looking for?"
                        : blockType === "whatsapp"
                        ? "Chat on WhatsApp"
                        : "Block title"
                    }
                    className="h-10 rounded-xl border border-[#D4E3FA] bg-white px-3.5 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={blockSubtitle}
                    onChange={(e) => setBlockSubtitle(e.target.value)}
                    placeholder={
                      blockType === "intent_funnel"
                        ? "Options (comma-separated: Website, App, AI)"
                        : "Subtitle or short description (optional)"
                    }
                    className="h-10 rounded-xl border border-[#D4E3FA] bg-white px-3.5 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                  />
                  {(blockType === "link" || blockType === "service") && (
                    <input
                      type="text"
                      required={blockType === "link"}
                      value={blockUrl}
                      onChange={(e) => setBlockUrl(e.target.value)}
                      placeholder="https://..."
                      className="h-10 rounded-xl border border-[#D4E3FA] bg-white px-3.5 text-xs sm:text-sm text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                    />
                  )}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={addingBlock || !profile} className="gap-1.5">
                    {addingBlock ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                    <span>{profile ? "Add block" : "Save profile first"}</span>
                  </Button>
                </div>
              </form>

              {blocks.length === 0 ? (
                <p className="text-xs text-[#4D6699] py-4 text-center">
                  No blocks yet. Add a Link Button, WhatsApp Chat, or Smart Conversion Funnel above.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {blocks.map((block, index) => {
                    const isEditing = editingBlock?.id === block.id;
                    return (
                      <div
                        key={block.id}
                        className="rounded-xl border border-[#D4E3FA] bg-white px-3.5 py-2.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {(block.type === "link" || block.type === "service" || block.type === "whatsapp") && (
                              <PlatformLogoIcon type={block.type} title={block.title} url={block.url} size="sm" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="rounded bg-[#EBF3FF] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#0052FF]">
                                  {block.type.replace("_", " ")}
                                </span>
                                <p className="truncate text-sm font-semibold text-[#0B152B]">{block.title}</p>
                              </div>
                              {(block.subtitle || block.url) && (
                                <p className="truncate text-xs text-[#4D6699] mt-0.5">{block.url || block.subtitle}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-mono text-[#4D6699] mr-1">{block.clicks} clicks</span>
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleBlockAction(block.id, { direction: "up" })}
                              className="signal-icon-button !h-8 !w-8"
                              aria-label="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === blocks.length - 1}
                              onClick={() => handleBlockAction(block.id, { direction: "down" })}
                              className="signal-icon-button !h-8 !w-8"
                              aria-label="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingBlock(
                                  isEditing
                                    ? null
                                    : {
                                        id: block.id,
                                        type: block.type,
                                        title: block.title,
                                        subtitle: block.subtitle || "",
                                        url: block.url || "",
                                      }
                                )
                              }
                              className={`signal-icon-button !h-8 !w-8 ${isEditing ? "border-[#0052FF] text-[#0052FF]" : ""}`}
                              aria-label="Edit block"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBlockAction(block.id, { isActive: !block.isActive })}
                              className="signal-icon-button !h-8 !w-8"
                              aria-label={block.isActive ? "Hide block" : "Show block"}
                            >
                              {block.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBlock(block.id)}
                              className="signal-icon-button !h-8 !w-8 text-rose-600 hover:text-rose-700"
                              aria-label="Delete block"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {isEditing && editingBlock && (
                          <form
                            onSubmit={handleSaveEditBlock}
                            className="rounded-lg border border-[#E2ECFC] bg-[#F8FBFF] p-3 space-y-2.5"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                required
                                value={editingBlock.title}
                                onChange={(e) =>
                                  setEditingBlock((prev) => (prev ? { ...prev, title: e.target.value } : null))
                                }
                                placeholder="Block title"
                                className="h-9 rounded-lg border border-[#D4E3FA] bg-white px-3 text-xs text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                              />
                              {editingBlock.type !== "heading" && (
                                <input
                                  type="text"
                                  value={editingBlock.subtitle}
                                  onChange={(e) =>
                                    setEditingBlock((prev) => (prev ? { ...prev, subtitle: e.target.value } : null))
                                  }
                                  placeholder={
                                    editingBlock.type === "intent_funnel"
                                      ? "Options (comma-separated)"
                                      : "Subtitle (optional)"
                                  }
                                  className="h-9 rounded-lg border border-[#D4E3FA] bg-white px-3 text-xs text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                                />
                              )}
                            </div>
                            {(editingBlock.type === "link" || editingBlock.type === "service") && (
                              <input
                                type="text"
                                required={editingBlock.type === "link"}
                                value={editingBlock.url}
                                onChange={(e) =>
                                  setEditingBlock((prev) => (prev ? { ...prev, url: e.target.value } : null))
                                }
                                placeholder="https://..."
                                className="h-9 w-full rounded-lg border border-[#D4E3FA] bg-white px-3 text-xs text-[#0B152B] focus:border-[#0052FF] focus:outline-none"
                              />
                            )}
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => setEditingBlock(null)}
                              >
                                Cancel
                              </Button>
                              <Button type="submit" size="sm" disabled={savingEditBlock} className="gap-1.5">
                                {savingEditBlock && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                <span>Save changes</span>
                              </Button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </SignalPanel>

            {/* 3. Captured Enquiries */}
            <SignalPanel className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0B152B]">Captured Enquiries</h2>
                <span className="text-xs font-mono text-[#4D6699]">{enquiries.length} total</span>
              </div>
              {enquiries.length === 0 ? (
                <p className="text-xs text-[#4D6699]">
                  Enquiries submitted from your Smart Conversion Funnel or Lead Form will appear here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {enquiries.map((item) => (
                    <div key={item.id} className="rounded-xl border border-[#E2ECFC] bg-[#F8FBFF] p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#0B152B]">{item.name}</span>
                        {item.intent && (
                          <span className="rounded-full bg-[#EBF3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0052FF]">
                            {item.intent}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono text-[#243B6B]">
                        {item.contact}
                        {item.budget ? ` · Budget: ${item.budget}` : ""}
                      </p>
                      {item.message && <p className="text-xs text-[#4D6699]">{item.message}</p>}
                    </div>
                  ))}
                </div>
              )}
            </SignalPanel>

            {/* Save Profile Bar (at the very end) */}
            <SignalPanel className="p-5 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#243B6B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D4E3FA] accent-[#0052FF]"
                />
                <span>Publish public profile</span>
              </label>
              <Button type="submit" form="bio-profile-form" disabled={savingProfile} className="gap-2">
                {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save profile</span>
              </Button>
            </SignalPanel>
          </div>

          {/* RIGHT: Live Preview & QR Code */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
            <SignalPanel className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4D6699]">
                  Live Mobile Preview
                </span>
                {publicUrl && (
                  <span className="text-[11px] font-mono text-[#0052FF] truncate max-w-[200px]">
                    /{profile?.username}
                  </span>
                )}
              </div>

              <div
                style={{
                  backgroundColor: resolvedPreviewColors.bg,
                  color: resolvedPreviewColors.text,
                }}
                className="rounded-[2.25rem] border-[6px] border-[#0B152B]/10 p-5 min-h-[440px] flex flex-col justify-between transition-colors duration-200 shadow-lg"
              >
                <div className="space-y-5">
                  <div className="mx-auto h-1.5 w-14 rounded-full bg-current opacity-15" aria-hidden="true" />
                  <div className="text-center space-y-1.5">
                    {avatarUrl ? (
                      <div className="mx-auto h-16 w-16 rounded-full overflow-hidden border-2 border-white/80 bg-white shadow-sm">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={avatarUrl}
                          alt={displayName || "Profile"}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        style={{ backgroundColor: resolvedPreviewColors.accent }}
                        className="mx-auto h-16 w-16 rounded-full text-white flex items-center justify-center text-lg font-black shadow-sm"
                      >
                        {(displayName || "N")[0].toUpperCase()}
                      </div>
                    )}
                    <h3 className="text-lg font-bold tracking-tight">
                      {displayName || "Your Name"}
                    </h3>
                    {headline && (
                      <p className="text-xs opacity-75">
                        {headline}
                      </p>
                    )}
                    {bio && (
                      <p className="text-xs leading-relaxed opacity-85">
                        {bio}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {activeBlocks.map((block) => {
                      const isFunnel = block.type === "intent_funnel";
                      const showLogo =
                        block.type === "link" || block.type === "service" || block.type === "whatsapp";
                      return (
                        <div
                          key={block.id}
                          style={
                            isFunnel
                              ? {
                                  backgroundColor: resolvedPreviewColors.accent,
                                  borderColor: resolvedPreviewColors.accent,
                                  color: "#FFFFFF",
                                }
                              : {
                                  backgroundColor: resolvedPreviewColors.card,
                                  borderColor: "rgba(148, 163, 184, 0.35)",
                                  color: resolvedPreviewColors.text,
                                }
                          }
                          className="rounded-xl border px-3 py-2.5 text-left flex items-center gap-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs"
                        >
                          {showLogo && (
                            <PlatformLogoIcon type={block.type} title={block.title} url={block.url} size="sm" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold truncate">{block.title}</span>
                              {block.type === "whatsapp" && <MessageCircle className="h-3.5 w-3.5 shrink-0" />}
                            </div>
                            {block.subtitle && (
                              <p className="text-[10.5px] mt-0.5 truncate opacity-80">
                                {block.subtitle}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="pt-6 text-center text-[10px] font-semibold opacity-65">
                  Made with Neshvo
                </p>
              </div>
            </SignalPanel>

            {publicUrl && (
              <SignalPanel className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#0B152B]">
                    <QrCode className="h-4 w-4 text-[#0052FF]" />
                    <span>Profile QR Code</span>
                  </div>
                  <p className="text-xs text-[#4D6699] truncate">{publicUrl}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyUrl}
                      className="h-8 gap-1.5 px-3 text-xs"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? "Copied link" : "Copy link"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleDownloadQr}
                      className="h-8 gap-1.5 px-3 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download QR</span>
                    </Button>
                  </div>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(publicUrl)}`}
                  alt={`QR code for ${publicUrl}`}
                  className="h-20 w-20 rounded-xl border border-[#D4E3FA] bg-white p-1 shrink-0"
                />
              </SignalPanel>
            )}
          </div>
        </div>
      </SignalPage>
    </AppLayout>
  );
}
