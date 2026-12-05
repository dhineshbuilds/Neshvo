import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface LegalLayoutProps {
  title: string;
  subtitle: string;
  lastUpdated: string;
  activeTab?: "privacy" | "terms" | "cookies";
  children: React.ReactNode;
}

export function LegalLayout({
  title,
  subtitle,
  lastUpdated,
  children,
}: LegalLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0B152B] font-sans">
      {/* Minimal Dedicated Top Bar (No Navbar) */}
      <header className="w-full border-b border-[#E2ECFC] bg-white">
        <div className="w-full max-w-[1360px] mx-auto px-6 sm:px-12 lg:px-16 h-16 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <img
              src="/logo/neshvo-icon.png"
              alt="Neshvo"
              className="h-7 w-7 rounded-lg object-contain shrink-0"
            />
            <span className="font-inter text-lg font-black tracking-tight text-[#0B152B]">
              Nesh<span className="text-[#0052FF]">vo</span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#4D6699] hover:text-[#0052FF] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Neshvo</span>
          </Link>
        </div>
      </header>

      {/* Full-Width Clean Document */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-6 sm:px-12 lg:px-16 py-10 sm:py-14">
        <header className="pb-8 mb-10 border-b border-[#E2ECFC]">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#0052FF] mb-2.5">
            Last updated: {lastUpdated}
          </p>
          <h1 className="font-inter text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.03em] text-[#0B152B]">
            {title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#4D6699] leading-relaxed max-w-3xl">
            {subtitle}
          </p>
        </header>

        <div className="space-y-8 text-sm sm:text-[15px] leading-relaxed text-[#243B6B]">
          {children}
        </div>
      </main>
    </div>
  );
}
