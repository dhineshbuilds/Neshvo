import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, CheckCircle2, Link2 } from "lucide-react";
import { prisma } from "@neshvo/db";

export const dynamic = "force-dynamic";

interface AboutProfileRow {
  id: string;
  username: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  accentColor: string | null;
  createdAt: Date;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `About @${username} — Neshvo`,
    description: `Account information for /${username} on Neshvo.`,
  };
}

export default async function AboutAccountPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const normalized = username.trim().toLowerCase();

  const rows = await prisma.$queryRaw<AboutProfileRow[]>`
    SELECT "id", "username", "displayName", "headline", "bio", "avatarUrl", "accentColor", "createdAt"
    FROM "public"."BioProfile"
    WHERE "username" = ${normalized} AND "isPublished" = true
    LIMIT 1
  `.catch(() => []);

  const profile = rows[0];
  if (!profile) notFound();

  const countRows = await prisma.$queryRaw<Array<{ count: number }>>`
    SELECT COUNT(*)::int AS "count"
    FROM "public"."BioBlock"
    WHERE "profileId" = ${profile.id} AND "isActive" = true
  `.catch(() => [{ count: 0 }]);

  const activeBlocks = countRows[0]?.count ?? 0;
  const joinedDate = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#F4F8FF] text-[#0B152B] px-4 py-12 font-sans">
      <div className="max-w-lg mx-auto space-y-6">
        <Link
          href={`/${profile.username}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4D6699] hover:text-[#0052FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to /{profile.username}</span>
        </Link>

        <div className="rounded-2xl border border-[#D4E3FA] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              <div className="h-16 w-16 rounded-full overflow-hidden border border-[#D4E3FA] bg-white shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div
                style={{ backgroundColor: profile.accentColor || "#0052FF" }}
                className="h-16 w-16 rounded-full text-white flex items-center justify-center text-xl font-black shrink-0"
              >
                {profile.displayName[0]?.toUpperCase() || "N"}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl font-extrabold tracking-tight truncate">
                  {profile.displayName}
                </h1>
                <CheckCircle2 className="h-4 w-4 text-[#0052FF] shrink-0" />
              </div>
              <p className="text-xs font-mono text-[#4D6699]">@{profile.username}</p>
            </div>
          </div>

          {(profile.headline || profile.bio) && (
            <div className="rounded-xl border border-[#E2ECFC] bg-[#F8FBFF] p-4 space-y-1.5">
              {profile.headline && (
                <p className="text-xs font-semibold text-[#0B152B]">{profile.headline}</p>
              )}
              {profile.bio && (
                <p className="text-xs text-[#243B6B] leading-relaxed">{profile.bio}</p>
              )}
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-[#E2ECFC]">
              <span className="inline-flex items-center gap-2 text-[#4D6699] font-medium">
                <Calendar className="h-4 w-4" />
                <span>Joined Neshvo</span>
              </span>
              <span className="font-semibold text-[#0B152B]">{joinedDate}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[#E2ECFC]">
              <span className="inline-flex items-center gap-2 text-[#4D6699] font-medium">
                <Link2 className="h-4 w-4" />
                <span>Published blocks</span>
              </span>
              <span className="font-semibold text-[#0B152B]">{activeBlocks}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Link
              href={`/report?username=${encodeURIComponent(profile.username)}`}
              className="text-xs font-semibold text-[#4D6699] hover:text-rose-600"
            >
              Report this account
            </Link>
            <Link
              href={`/${profile.username}`}
              className="inline-flex h-9 items-center rounded-xl bg-[#0052FF] px-4 text-xs font-bold text-white hover:bg-[#0040D1] transition-colors"
            >
              View public page
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
