"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Check, ArrowRight, ShieldCheck, RefreshCw, CreditCard } from "lucide-react";

const PLANS = [
  {
    id: "essential",
    name: "Essential",
    description: "For solo creators automating their first posts.",
    monthlyINR: 29,
    yearlyINR: 24,
    monthlyUSD: 19,
    yearlyUSD: 15,
    cta: "Start Essential",
    featured: false,
    bullets: [
      "1 Instagram account",
      "500 automated DMs per day",
      "Comment & keyword triggers",
      "3 reply variations",
      "CSV lead export",
    ],
  },
  {
    id: "advanced",
    name: "Advanced",
    badge: "Popular",
    description: "For growing creators capturing leads and clicks.",
    monthlyINR: 59,
    yearlyINR: 49,
    monthlyUSD: 29,
    yearlyUSD: 23,
    cta: "Start Advanced",
    featured: true,
    bullets: [
      "Up to 3 Instagram accounts",
      "2,500 automated DMs per day",
      "Story mention auto-replies",
      "Public comment auto-replies",
      "Real-time click & lead analytics",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    description: "For teams and agencies scaling multiple profiles.",
    monthlyINR: 100,
    yearlyINR: 80,
    monthlyUSD: 49,
    yearlyUSD: 39,
    cta: "Start Pro",
    featured: false,
    bullets: [
      "10+ Instagram accounts",
      "Unlimited automated DMs",
      "Unlimited reply variations",
      "Multi-step follow-up sequences",
      "Priority 24/7 support",
    ],
  },
];

const TRUST_POINTS = [
  { label: "Official Meta Graph API", icon: ShieldCheck },
  { label: "Cancel anytime", icon: RefreshCw },
  { label: "No credit card required to start", icon: CreditCard },
];

export function PricingSection() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [currency, setCurrency] = useState<"INR" | "USD">("USD");

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const lang = navigator.language || "";
      if (
        tz.includes("Kolkata") ||
        tz.includes("Calcutta") ||
        tz.includes("India") ||
        lang.includes("IN")
      ) {
        setCurrency("INR");
      }
    } catch {}

    fetch("/api/geo")
      .then((res) => res.json())
      .then((data) => {
        if (data?.isIndia) {
          setCurrency("INR");
        } else if (data?.country && data.country !== "IN") {
          setCurrency("USD");
        }
      })
      .catch(() => {});
  }, []);

  const isYearly = billingCycle === "yearly";
  const isINR = currency === "INR";
  const symbol = isINR ? "₹" : "$";

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="relative w-full scroll-mt-24 border-t border-[#D4E3FA] bg-[#F4F8FF] py-10 sm:py-12 font-sans text-[#0B152B] select-none"
    >
      <div className="mx-auto max-w-[1240px] px-6 sm:px-10 lg:px-12">
        {/* Header + Controls */}
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl text-left space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0052FF]">
              Pricing
            </p>
            <h2
              id="pricing-heading"
              className="font-inter text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1] text-[#0B152B]"
            >
              Simple, transparent{" "}
              <span className="text-[#0052FF]">pricing</span>
            </h2>
            <p className="text-sm sm:text-[15px] text-[#243B6B] leading-relaxed">
              Pick the plan that fits your audience and start automating DMs in 60 seconds.
            </p>
          </div>

          {/* Billing & Currency Toggle */}
          <div className="flex flex-col gap-1.5 lg:items-end">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#D4E3FA] bg-white p-1 shadow-xs">
              <div role="group" aria-label="Billing cycle" className="flex items-center">
                <button
                  type="button"
                  aria-pressed={!isYearly}
                  onClick={() => setBillingCycle("monthly")}
                  className={`h-8 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    !isYearly
                      ? "bg-[#0052FF] text-white"
                      : "text-[#4D6699] hover:bg-[#EBF3FF] hover:text-[#0052FF]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  aria-pressed={isYearly}
                  onClick={() => setBillingCycle("yearly")}
                  className={`flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isYearly
                      ? "bg-[#0052FF] text-white"
                      : "text-[#4D6699] hover:bg-[#EBF3FF] hover:text-[#0052FF]"
                  }`}
                >
                  <span>Yearly</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      isYearly
                        ? "bg-white/20 text-white"
                        : "bg-[#EBF3FF] text-[#0052FF]"
                    }`}
                  >
                    -20%
                  </span>
                </button>
              </div>

              <span aria-hidden="true" className="mx-1 h-4 w-px bg-[#D4E3FA]" />

              <div role="group" aria-label="Currency" className="flex items-center">
                <button
                  type="button"
                  aria-pressed={isINR}
                  onClick={() => setCurrency("INR")}
                  className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isINR
                      ? "bg-[#0052FF] text-white"
                      : "text-[#4D6699] hover:bg-[#EBF3FF] hover:text-[#0052FF]"
                  }`}
                >
                  ₹ INR
                </button>
                <button
                  type="button"
                  aria-pressed={!isINR}
                  onClick={() => setCurrency("USD")}
                  className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    !isINR
                      ? "bg-[#0052FF] text-white"
                      : "text-[#4D6699] hover:bg-[#EBF3FF] hover:text-[#0052FF]"
                  }`}
                >
                  $ USD
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLANS.map((plan) => {
            const price = isINR
              ? isYearly
                ? plan.yearlyINR
                : plan.monthlyINR
              : isYearly
              ? plan.yearlyUSD
              : plan.monthlyUSD;

            return (
              <article
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-xl border bg-white p-7 sm:p-8 min-h-[430px] transition-all duration-200 text-left ${
                  plan.featured
                    ? "border-[#0052FF] ring-1 ring-[#0052FF]/20 shadow-[0_14px_40px_rgba(0,82,255,0.12)]"
                    : "border-[#D4E3FA] shadow-xs hover:border-[#0052FF]/45"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#0B152B]">{plan.name}</h3>
                    {plan.badge && (
                      <span className="rounded-full bg-[#EBF3FF] border border-[#0052FF]/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0052FF]">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-[#4D6699]">{plan.description}</p>

                  {/* Static Instant Price (No Counting Animation) */}
                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="text-xl font-semibold text-[#4D6699]">{symbol}</span>
                    <span className="text-4xl sm:text-[46px] font-bold tracking-tight tabular-nums text-[#0B152B] leading-none">
                      {price}
                    </span>
                    <span className="text-xs font-medium text-[#4D6699]">/ month</span>
                  </div>
                  <p className="mt-2 text-[11px] font-medium text-[#4D6699]">
                    {isYearly ? "Billed yearly · save 20%" : "Billed monthly"}
                  </p>

                  <div className="mt-6 border-t border-[#E2ECFC] pt-6">
                    <ul className="space-y-3">
                      {plan.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-center gap-2.5 text-[13px] text-[#243B6B]"
                        >
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#0052FF]" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <Link
                  href="/login"
                  className={`mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
                    plan.featured
                      ? "bg-[#0052FF] text-white hover:bg-[#0040D1]"
                      : "border border-[#D4E3FA] bg-[#F4F8FF] text-[#0B152B] hover:border-[#0052FF] hover:bg-white"
                  }`}
                >
                  <span>{plan.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            );
          })}
        </div>

        {/* Clean Trust Strip */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-2.5 text-xs font-medium text-[#4D6699]">
          {TRUST_POINTS.map((point) => {
            const Icon = point.icon;
            return (
              <span key={point.label} className="inline-flex items-center gap-2">
                <Icon className="h-3.5 w-3.5 text-[#0052FF]" />
                <span>{point.label}</span>
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default PricingSection;
