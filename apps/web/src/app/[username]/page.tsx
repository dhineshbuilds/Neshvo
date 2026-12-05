import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@neshvo/db";
import { PublicBioClient, type PublicBioBlock, type PublicBioProfile } from "./PublicBioClient";

export const dynamic = "force-dynamic";

interface BioProfileRow extends PublicBioProfile {
  id: string;
  isPublished: boolean;
}

async function fetchPublishedBio(username: string): Promise<{
  profile: PublicBioProfile;
  blocks: PublicBioBlock[];
} | null> {
  const normalized = username.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(normalized)) return null;

  const rows = await prisma.$queryRaw<BioProfileRow[]>`
    SELECT "id", "username", "displayName", "headline", "bio", "avatarUrl", "theme", "bgColor", "cardColor", "accentColor", "textColor", "whatsappNumber", "upiId", "isPublished"
    FROM "public"."BioProfile"
    WHERE "username" = ${normalized} AND "isPublished" = true
    LIMIT 1
  `;

  const row = rows[0];
  if (!row) return null;

  await prisma.$executeRaw`
    UPDATE "public"."BioProfile" SET "views" = "views" + 1 WHERE "id" = ${row.id}
  `.catch(() => {});

  const blocks = await prisma.$queryRaw<PublicBioBlock[]>`
    SELECT "id", "type", "title", "subtitle", "url", "intentTag"
    FROM "public"."BioBlock"
    WHERE "profileId" = ${row.id} AND "isActive" = true
    ORDER BY "sortOrder" ASC, "createdAt" ASC
  `;

  return {
    profile: {
      username: row.username,
      displayName: row.displayName,
      headline: row.headline,
      bio: row.bio,
      avatarUrl: row.avatarUrl,
      theme: row.theme,
      bgColor: row.bgColor,
      cardColor: row.cardColor,
      accentColor: row.accentColor,
      textColor: row.textColor,
      whatsappNumber: row.whatsappNumber,
      upiId: row.upiId,
    },
    blocks,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const rows = await prisma.$queryRaw<Array<{ displayName: string; headline: string | null }>>`
    SELECT "displayName", "headline"
    FROM "public"."BioProfile"
    WHERE "username" = ${username.trim().toLowerCase()} AND "isPublished" = true
    LIMIT 1
  `.catch(() => []);

  const profile = rows[0];
  if (!profile) {
    return { title: "Profile not found — Neshvo" };
  }

  return {
    title: `${profile.displayName} — Neshvo`,
    description: profile.headline || `Connect with ${profile.displayName} on Neshvo.`,
  };
}

export default async function PublicUsernamePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await fetchPublishedBio(username);
  if (!data) notFound();

  return <PublicBioClient profile={data.profile} blocks={data.blocks} />;
}
