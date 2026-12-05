"use client";

import React from "react";

export function NeshvoLogo({
  className = "",
  variant = "light",
}: {
  className?: string;
  variant?: "light" | "dark";
}) {
  const isDark = variant === "dark";
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/logo/neshvo-icon.png"
        alt="Neshvo"
        className="h-8 w-8 rounded-lg object-contain shrink-0"
      />
      <div className="flex flex-col leading-none">
        <div className="flex items-baseline font-sans font-black tracking-tight text-[22px] leading-none">
          <span className={isDark ? "text-white" : "text-[#0B152B]"}>Nesh</span>
          <span className={isDark ? "text-[#00D4FF]" : "text-[#0052FF]"}>vo</span>
        </div>
        <span
          className={`mt-1 text-[10px] font-semibold tracking-wide whitespace-nowrap ${
            isDark ? "text-[#94A3B8]" : "text-[#4D6699]"
          }`}
        >
          by Dhineshbuilds
        </span>
      </div>
    </div>
  );
}

export const FreshDMLogo = NeshvoLogo;
export default NeshvoLogo;
