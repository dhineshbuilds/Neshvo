"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Lock, ShieldCheck, ArrowRight } from "lucide-react";

const CARDS = [
  {
    number: "01",
    tag: "ACCOUNT",
    title: "Switch to Professional",
    description:
      "Open Instagram Settings and switch to Creator or Business in 10 seconds.",
  },
  {
    number: "02",
    tag: "OAUTH 2.0",
    title: "Authorize with Meta",
    description:
      "Connect @dhineshbuilds via Meta's official dialog. Zero passwords stored.",
  },
  {
    number: "03",
    tag: "PERMISSIONS",
    title: "Grant DM Scopes",
    description:
      "Enable comment reading and direct message delivery permissions.",
  },
  {
    number: "04",
    tag: "GO LIVE",
    title: "Set Rules & Launch",
    description:
      "Pick any post, add your trigger keyword, and Neshvo replies 24/7.",
  },
];

const STEP_DURATION_MS = 2400;

function MiniVisual({
  index,
  isActive,
  reducedMotion,
}: {
  index: number;
  isActive: boolean;
  reducedMotion: boolean | null;
}) {
  if (index === 0) {
    return (
      <div className="rounded-lg bg-[#F4F8FF] border border-[#D4E3FA] p-3 space-y-1.5 text-left">
        <div className="flex items-center justify-between text-[10px] font-mono text-[#4D6699]">
          <span>ACCOUNT TYPE</span>
          <span className="font-bold text-[#0052FF]">10 SEC</span>
        </div>
        <div className="flex items-center justify-between rounded-md bg-white/60 border border-[#E2ECFC] px-2.5 py-1 opacity-60">
          <span className="text-[11px] font-medium text-[#4D6699]">Personal</span>
          <span className="h-3.5 w-3.5 rounded-full border border-[#B6CEF7]" />
        </div>
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  borderColor: isActive ? "rgba(0, 82, 255, 0.55)" : "rgba(212, 227, 250, 1)",
                  scale: isActive ? 1.01 : 1,
                }
          }
          transition={{ duration: 0.3 }}
          className="flex items-center justify-between rounded-md bg-white border border-[#0052FF]/35 px-2.5 py-1.5 shadow-xs"
        >
          <span className="text-[11px] font-bold text-[#0B152B]">Creator / Business</span>
          <motion.span
            animate={reducedMotion ? undefined : { scale: isActive ? [1, 1.15, 1] : 1 }}
            transition={{ duration: 0.45 }}
            className="h-4 w-4 rounded bg-gradient-to-br from-[#0052FF] to-[#00B8FF] flex items-center justify-center text-white"
          >
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </motion.span>
        </motion.div>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="rounded-lg bg-[#F4F8FF] border border-[#D4E3FA] p-3 space-y-1.5 text-left">
        <div className="flex items-center justify-between text-[10px] font-mono text-[#4D6699]">
          <span className="inline-flex items-center gap-1">
            <Lock className="h-2.5 w-2.5 text-[#0052FF]" />
            OAUTH 2.0
          </span>
          <span className="font-bold text-[#0052FF]">AES-256</span>
        </div>
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  borderColor: isActive ? "rgba(0, 82, 255, 0.55)" : "rgba(212, 227, 250, 1)",
                  scale: isActive ? 1.01 : 1,
                }
          }
          transition={{ duration: 0.3 }}
          className="flex items-center gap-1.5 rounded-md bg-white border border-[#D4E3FA] px-2 py-1.5"
        >
          <img
            src="/avatars/owner.png"
            alt="dhineshbuilds"
            className="h-5 w-5 rounded-full object-cover ring-1 ring-[#0052FF] shrink-0"
          />
          <span className="text-[10.5px] font-bold text-[#0B152B] truncate flex-1">@dhineshbuilds</span>
          <span className="text-[9.5px] font-semibold text-[#0052FF] shrink-0">
            Connected
          </span>
        </motion.div>
        <div className="flex items-center justify-between rounded-md bg-white/80 border border-[#E2ECFC] px-2.5 py-1 text-[10px] text-[#4D6699]">
          <span>Password Shared</span>
          <span className="font-mono font-bold text-[#0B152B]">Never</span>
        </div>
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className="rounded-lg bg-[#F4F8FF] border border-[#D4E3FA] p-3 space-y-1.5 text-left">
        <div className="flex items-center justify-between text-[10px] font-mono text-[#4D6699]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-2.5 w-2.5 text-[#0052FF]" />
            SCOPES
          </span>
          <span className="font-bold text-[#0052FF]">3 / 3 ON</span>
        </div>
        {["Manage Comments", "Send Messages"].map((item, i) => (
          <div
            key={item}
            className="flex items-center justify-between rounded-md bg-white border border-[#E2ECFC] px-2.5 py-1"
          >
            <span className="text-[11px] font-medium text-[#0B152B]">{item}</span>
            <div className="h-3.5 w-6 rounded-full bg-gradient-to-r from-[#0052FF] to-[#00B8FF] p-0.5 flex justify-end">
              <motion.div
                animate={reducedMotion ? undefined : { scale: isActive ? [1, 1.15, 1] : 1 }}
                transition={{ duration: 0.35, delay: i * 0.12 }}
                className="h-2.5 w-2.5 rounded-full bg-white"
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-[#F4F8FF] border border-[#D4E3FA] p-3 space-y-1.5 text-left">
      <div className="flex items-center justify-between text-[10px] font-mono text-[#4D6699]">
        <span>PIPELINE</span>
        <span className="inline-flex items-center gap-1 font-bold text-[#0052FF]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00B8FF] animate-pulse" />
          LIVE
        </span>
      </div>
      <div className="flex items-center justify-between gap-1.5">
        <span className="rounded-md bg-white border border-[#D4E3FA] px-2 py-1 font-mono text-[11px] font-bold text-[#0052FF]">
          “LINK”
        </span>
        <motion.div
          animate={reducedMotion ? undefined : { x: isActive ? [0, 4, 0] : 0 }}
          transition={{ duration: 0.9, repeat: isActive ? Infinity : 0, ease: "easeInOut" }}
          className="text-[#0052FF] shrink-0"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </motion.div>
        <div className="rounded-md bg-[#0052FF] px-2 py-1 text-[11px] font-bold text-white truncate">
          <span>DM Sent 1.4s</span>
        </div>
      </div>
      <div className="flex items-center justify-between rounded-md bg-white/80 border border-[#E2ECFC] px-2.5 py-1 text-[10px] text-[#4D6699]">
        <span>Comment Reply</span>
        <span className="font-mono font-bold text-[#0052FF]">Auto-sent</span>
      </div>
    </div>
  );
}

export function HowToConnectSection() {
  const [activeStep, setActiveStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (isPaused || reducedMotion) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % CARDS.length);
    }, STEP_DURATION_MS);
    return () => clearInterval(timer);
  }, [isPaused, reducedMotion]);

  return (
    <section
      id="how-to-connect"
      className="relative w-full bg-[#F4F8FF] py-10 sm:py-12 border-t border-[#D4E3FA] font-sans text-[#0B152B] select-none"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-12">
        {/* Left-Aligned Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="text-left max-w-2xl mb-7 space-y-1.5"
        >
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0052FF]">
            How to connect
          </p>
          <h2 className="font-inter text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1] text-[#0B152B]">
            Live on Instagram in{" "}
            <span className="text-[#0052FF]">4 steps</span>
          </h2>
          <p className="text-sm sm:text-[15px] text-[#243B6B] leading-relaxed">
            Official Meta Graph API onboarding with encrypted tokens and zero password sharing.
          </p>
        </motion.div>

        {/* Left-to-Right Animated 4-Step Flow */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_22px_1fr_22px_1fr_22px_1fr] gap-4 lg:gap-2.5 items-stretch"
          onMouseLeave={() => setIsPaused(false)}
        >
          {CARDS.map((card, index) => {
            const isActive = activeStep === index;
            const isArrowActive = activeStep === index;

            return (
              <React.Fragment key={card.number}>
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.4,
                    delay: reducedMotion ? 0 : index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onMouseEnter={() => {
                    setIsPaused(true);
                    setActiveStep(index);
                  }}
                  onClick={() => {
                    setIsPaused(true);
                    setActiveStep(index);
                  }}
                  className={`group relative h-full flex flex-col justify-between rounded-xl bg-white border transition-all duration-300 overflow-hidden cursor-pointer ${
                    isActive
                      ? "border-[#0052FF] shadow-[0_18px_44px_rgba(0,82,255,0.14)] -translate-y-1"
                      : "border-[#D4E3FA] shadow-[0_8px_24px_rgba(0,82,255,0.04)] hover:border-[#93C5FD]"
                  }`}
                >
                  {/* Top Progress Accent Line */}
                  <div className="relative h-[3px] w-full bg-[#EBF3FF] shrink-0 overflow-hidden">
                    <motion.div
                      key={`progress-${index}-${isActive}-${isPaused}`}
                      initial={{ scaleX: isActive ? 0 : 0 }}
                      animate={{
                        scaleX: isActive ? (isPaused || reducedMotion ? 1 : 1) : 0,
                      }}
                      transition={{
                        duration:
                          isActive && !isPaused && !reducedMotion
                            ? STEP_DURATION_MS / 1000
                            : 0.25,
                        ease: "linear",
                      }}
                      style={{ transformOrigin: "left" }}
                      className="h-full w-full bg-gradient-to-r from-[#0052FF] via-[#00B8FF] to-[#38BDF8]"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-between p-5 text-left gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-md font-mono text-xs font-bold transition-all duration-300 ${
                            isActive
                              ? "bg-gradient-to-br from-[#0052FF] to-[#00B8FF] text-white shadow-sm scale-105"
                              : "bg-[#EBF3FF] text-[#0052FF]"
                          }`}
                        >
                          {card.number}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                            isActive ? "text-[#0052FF]" : "text-[#4D6699]"
                          }`}
                        >
                          {card.tag}
                        </span>
                      </div>

                      <h3 className="font-inter text-[16px] font-bold text-[#0B152B] tracking-tight">
                        {card.title}
                      </h3>

                      <p className="text-xs text-[#4D6699] leading-relaxed">
                        {card.description}
                      </p>
                    </div>

                    {/* Bottom Mini UI Preview */}
                    <MiniVisual
                      index={index}
                      isActive={isActive}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                </motion.div>

                {index < CARDS.length - 1 && (
                  <motion.div
                    aria-hidden="true"
                    animate={
                      reducedMotion
                        ? undefined
                        : {
                            x: isArrowActive ? [0, 4, 0] : 0,
                            opacity: isArrowActive ? 1 : 0.45,
                            scale: isArrowActive ? 1.15 : 1,
                          }
                    }
                    transition={{
                      x: { duration: 0.8, repeat: isArrowActive ? Infinity : 0, ease: "easeInOut" },
                      opacity: { duration: 0.25 },
                      scale: { duration: 0.25 },
                    }}
                    className="hidden lg:flex self-center items-center justify-center text-[#0052FF]"
                  >
                    <ArrowRight className="h-4 w-4 stroke-[2.2]" />
                  </motion.div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default HowToConnectSection;
