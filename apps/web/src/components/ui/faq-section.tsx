"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

// Inline SVGs (No icon libraries)
function HelpCircleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="2.5" />
    </svg>
  );
}

function ArrowUpRightIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="7" y1="17" x2="17" y2="7" />
      <polyline points="7 7 17 7 17 17" />
    </svg>
  );
}

function ChevronDownIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    id: "faq-safe",
    question: "Is Neshvo safe for my Instagram account? Could I get banned or shadowbanned?",
    answer:
      "Yes, 100% safe. Neshvo connects exclusively through official Meta Graph API endpoints with automated human pacing jitter (1.2s–2.8s) and strict rate limit compliance. We never use unofficial browser bots, phone scrapers, or password sharing, ensuring zero risk of bans or spam strikes.",
  },
  {
    id: "faq-password",
    question: "Do I need to share my Instagram password?",
    answer:
      "Never. You authorize access through Meta's secure Login for Business dialog. Neshvo never sees, asks for, or stores your Instagram account password.",
  },
  {
    id: "faq-account-type",
    question: "What type of Instagram account do I need?",
    answer:
      "You need a free Instagram Professional account (either Creator or Business). You can switch any personal profile to a Professional account in Instagram settings in 10 seconds at no cost.",
  },
  {
    id: "faq-delivery-speed",
    question: "How fast are automated DMs delivered to followers?",
    answer:
      "Messages arrive in under 0.4 to 2 seconds. When someone comments on your Reel or post with your trigger keyword, our cloud webhook engine dispatches the DM instantly while their intent is highest.",
  },
  {
    id: "faq-offline",
    question: "Does it work when my phone or computer is offline?",
    answer:
      "Yes. Neshvo operates 24/7 on dedicated cloud infrastructure. Your automations continuously reply to comments and send DMs even when your personal devices are powered off or you are asleep.",
  },
  {
    id: "faq-media-types",
    question: "Can I auto-reply to Instagram Reels, Posts, and Stories?",
    answer:
      "Yes. You can trigger automations across any Reel, Feed post, Carousel, or Story tag. You can monitor specific media items or enable global keyword triggers for all future content.",
  },
  {
    id: "faq-cancel",
    question: "Can I cancel or change my plan anytime?",
    answer:
      "Yes, anytime with zero penalty. There are no contracts or hidden cancellation fees. You can upgrade, downgrade, or cancel your subscription with one click directly inside your dashboard.",
  },
  {
    id: "faq-safety-guarantee",
    question: "How do you protect creators against Instagram spam flags and action blocks?",
    answer:
      "We implement randomized human timing delays, multi-variant comment rotation (spintax), and strict single-reply deduplication according to Meta's Developer Policies to ensure maximum safety.",
  },
];

export function FAQSection() {
  const [openId, setOpenId] = useState<string | null>("faq-safe");

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      className="relative w-full bg-[#F4F8FF] py-10 sm:py-12 font-sans border-t border-[#D4E3FA] select-none text-[#0B152B]"
    >
      <div className="mx-auto max-w-[1040px] px-6 sm:px-10">
        {/* Clean Centered Header */}
        <div className="text-center mb-7 space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0052FF]">
            FAQ
          </p>
          <h2 className="font-inter text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1] text-[#0B152B]">
            Frequently asked questions
          </h2>
          <p className="text-sm sm:text-[15px] text-[#4D6699]">
            Everything you need to know about Neshvo and official Instagram automation.
          </p>
        </div>

        {/* Clean Spaced Accordion List */}
        <div className="space-y-3 text-left">
          {FAQS.map((faq) => {
            const isOpen = openId === faq.id;

            return (
              <div
                key={faq.id}
                className={`rounded-xl bg-white border transition-colors overflow-hidden ${
                  isOpen
                    ? "border-[#0052FF]/50 shadow-sm"
                    : "border-[#D4E3FA] hover:border-[#93C5FD]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleItem(faq.id)}
                  className="w-full px-6 py-4.5 sm:px-7 sm:py-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#F8FBFF] transition-colors focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm sm:text-[15px] font-semibold text-[#0B152B] leading-snug">
                    {faq.question}
                  </span>

                  <ChevronDownIcon
                    className={`h-4 w-4 shrink-0 text-[#4D6699] transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#0052FF]" : ""
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-5 sm:px-7 sm:pb-5 pt-1 text-[13px] sm:text-sm text-[#4D6699] leading-relaxed border-t border-[#EBF3FF]">
                        <span className="block pt-3">{faq.answer}</span>
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Simple Support Line */}
        <p className="mt-6 text-center text-xs sm:text-[13px] text-[#4D6699]">
          Still have questions?{" "}
          <Link
            href="mailto:neshvo@gmail.com"
            className="font-semibold text-[#0052FF] hover:underline"
          >
            neshvo@gmail.com
          </Link>
        </p>
      </div>
    </section>
  );
}

export default FAQSection;
