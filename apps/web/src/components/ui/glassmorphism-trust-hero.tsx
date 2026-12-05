"use client";

import React from "react";
import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="relative w-full overflow-hidden bg-[#F4F8FF] text-[#0B152B] pt-24 pb-8 lg:pt-24 lg:pb-10 select-none">
      <div className="relative z-10 max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* =========================================================
              LEFT SIDE: NESHVO HERO CONTENT
          ========================================================= */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
            {/* Main Headline */}
            <h1
              className="font-inter font-bold text-[#0B152B] tracking-[-0.03em] leading-[1.04] max-w-2xl"
              style={{
                fontSize: "clamp(38px, 4.8vw, 68px)",
              }}
            >
              Reply to Followers,{" "}
              <span className="text-[#0052FF]">even when</span>{" "}
              you&apos;re offline.
            </h1>

            {/* Supporting Copy */}
            <p className="mt-6 font-inter text-base sm:text-lg leading-[1.65] text-[#243B6B] max-w-[540px]">
              Neshvo automatically turns Instagram comments, story mentions, and forwarded reels into instant private DMs with human-paced timing and built-in lead capture.
            </p>

            {/* CTA Row */}
            <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-5">
              <Link
                href="/login"
                className="boton-elegante whitespace-nowrap shrink-0"
              >
                Start automating
              </Link>
              <a
                href="#how-to-connect"
                className="inline-flex items-center gap-2 font-inter text-[15px] text-[#243B6B] hover:text-[#0052FF] transition-colors duration-150 whitespace-nowrap shrink-0 font-semibold"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <polygon points="3 2 10 6 3 10" fill="currentColor" />
                </svg>
                <span>How it connects</span>
              </a>
            </div>
          </div>

          {/* =========================================================
              RIGHT SIDE: NESHVO INSTAGRAM DEMO VIDEO
          ========================================================= */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative">
              {/* Sleek iPhone Frame — exact 540:1170 video aspect ratio so nothing crops */}
              <div className="relative w-[235px] sm:w-[250px] xl:w-[265px] rounded-[38px] bg-[#090D16] p-[8px] shadow-[0_24px_60px_rgba(7,26,75,0.26)] ring-1 ring-white/15">
                {/* Video Screen (exact 540:1170 ratio) */}
                <div className="relative w-full aspect-[540/1170] rounded-[31px] overflow-hidden bg-black">
                  {/* Dynamic Island nestled in the top 56px safe area */}
                  <div
                    aria-hidden="true"
                    className="absolute top-[7px] left-1/2 -translate-x-1/2 z-20 h-[13px] w-[62px] rounded-full bg-black ring-1 ring-white/10 flex items-center justify-end pr-1.5"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0F172A] ring-1 ring-white/10" />
                  </div>

                  <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    poster="/hero-poster.png"
                    className="w-full h-full object-contain"
                  >
                    <source src="/hero-demo.mp4" type="video/mp4" />
                  </video>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
