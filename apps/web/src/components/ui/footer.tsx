"use client";

import React from "react";
import Link from "next/link";
import { Mail, Instagram, ArrowUpRight } from "lucide-react";

const PRODUCT_LINKS = [
  { label: "How to Connect", href: "/#how-to-connect" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Common FAQs", href: "/#faq" },
  { label: "Features", href: "/features" },
];

const ACCOUNT_LINKS = [
  { label: "Sign In", href: "/login" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Auto-replies", href: "/instagram" },
  { label: "Leads", href: "/leads" },
];

export function Footer() {
  return (
    <footer className="relative bg-[#040B24] text-white font-sans overflow-hidden select-none border-t border-white/10">
      <div className="relative z-10 max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12 pt-12 pb-8">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src="/logo/neshvo-icon.png"
                alt="Neshvo"
                className="h-8 w-8 rounded-lg object-contain shrink-0"
              />
              <div className="flex items-baseline font-sans font-black tracking-tight text-[24px] leading-none">
                <span className="text-white">Nesh</span>
                <span className="text-[#00B8FF]">vo</span>
              </div>
              <span className="rounded-md bg-[#0052FF]/20 border border-[#00B8FF]/30 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-[#38BDF8]">
                by Dhineshbuilds
              </span>
            </Link>

            <p className="text-xs sm:text-[13px] text-[#94A3B8] max-w-sm leading-relaxed">
              Automated Instagram comment-to-DM replies, story mention triggers, and lead capture powered by Meta&apos;s official Graph API.
            </p>
          </div>

          {/* Product Column */}
          <div className="md:col-span-2 space-y-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#38BDF8]">
              Product
            </p>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#94A3B8]">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Workspace Column */}
          <div className="md:col-span-2 space-y-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#38BDF8]">
              Workspace
            </p>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-[#94A3B8]">
              {ACCOUNT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect Column */}
          <div className="md:col-span-3 space-y-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#38BDF8]">
              Connect
            </p>
            <div className="space-y-2.5">
              <Link
                href="mailto:neshvo@gmail.com"
                className="flex items-center gap-2 rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-xs font-medium text-[#E2E8F0] hover:border-[#00B8FF]/50 hover:text-white transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                <span className="truncate">neshvo@gmail.com</span>
              </Link>

              <a
                href="https://instagram.com/dhineshbuilds"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-xs font-medium text-[#E2E8F0] hover:border-[#00B8FF]/50 hover:text-white transition-colors group"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Instagram className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                  <span>@dhineshbuilds</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#94A3B8] group-hover:text-white transition-colors shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} Neshvo. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#94A3B8]">
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href="/cookies"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Cookie Policy
            </Link>
          </div>

          <p className="text-[12px] text-[#94A3B8]">
            Built by{" "}
            <a
              href="https://instagram.com/dhineshbuilds"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-white hover:text-[#38BDF8] transition-colors"
            >
              Dhineshbuilds
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
