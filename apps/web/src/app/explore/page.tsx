import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";
import { prisma } from "@neshvo/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore Creators — Neshvo",
  description: "Discover creators, freelancers, and businesses built on Neshvo.",
};

interface ExploreProfileRow {
  username: string;
  displayName: string;
  headline: string | null;
  avatarUrl: string | null;
  accentColor: string | null;
}

export default async function ExplorePage() {
  const profiles = await prisma.$queryRaw<ExploreProfileRow[]>`
    SELECT "username", "displayName", "headline", "avatarUrl", "accentColor"
    FROM "public"."BioProfile"
    WHERE "isPublished" = true
    ORDER BY "views" DESC, "updatedAt" DESC
    LIMIT 48
  `.catch(() => []);

  return (
    <div className="min-h-screen bg-[#F4F8FF] text-[#0B152B] px-4 py-12 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF3FF] px-3 py-1 text-xs font-semibold text-[#0052FF]">
              <Compass className="h-3.5 w-3.5" />
              <span>Explore Neshvo</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Discover Creators &amp; Businesses
            </h1>
            <p className="text-xs sm:text-sm text-[#4D6699]">
              Browse public link-in-bio pages built on Neshvo.
            </p>
          </div>
          <Link
            href="/pages"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0052FF] px-4 text-xs sm:text-sm font-bold text-white hover:bg-[#0040D1] transition-colors"
          >
            <span>Create your page</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {profiles.length === 0 ? (
          <div className="rounded-2xl border border-[#D4E3FA] bg-white p-10 text-center space-y-2">
            <p className="text-sm font-bold">No public profiles yet</p>
            <p className="text-xs text-[#4D6699]">
              Be the first to publish your Neshvo link-in-bio page.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((item) => (
              <Link
                key={item.username}
                href={`/${item.username}`}
                className="group rounded-2xl border border-[#D4E3FA] bg-white p-5 hover:border-[#0052FF]/60 transition-all shadow-2xs flex items-start gap-3.5"
              >
                {item.avatarUrl ? (
                  <div className="h-12 w-12 rounded-full overflow-hidden border border-[#D4E3FA] bg-white shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.avatarUrl}
                      alt={item.displayName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div
                    style={{ backgroundColor: item.accentColor || "#0052FF" }}
                    className="h-12 w-12 rounded-full text-white flex items-center justify-center text-base font-black shrink-0"
                  >
                    {item.displayName[0]?.toUpperCase() || "N"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold truncate group-hover:text-[#0052FF] transition-colors">
                      {item.displayName}
                    </p>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#4D6699] shrink-0" />
                  </div>
                  <p className="text-[11px] font-mono text-[#4D6699] truncate">/{item.username}</p>
                  {item.headline && (
                    <p className="text-xs text-[#243B6B] mt-1.5 line-clamp-2">{item.headline}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
