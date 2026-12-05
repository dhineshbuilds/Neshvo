"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-[#0B152B] group-[.toaster]:border group-[.toaster]:border-[#D4E3FA] group-[.toaster]:shadow-xl group-[.toaster]:rounded-2xl group-[.toaster]:p-4",
          description: "group-[.toast]:text-[#4D6699] text-xs mt-1",
          actionButton:
            "group-[.toast]:bg-[#0052FF] group-[.toast]:hover:bg-[#0040D1] group-[.toast]:text-white font-semibold rounded-xl text-xs px-3.5 py-1.5 shadow-md shadow-[#0052FF]/20",
          cancelButton:
            "group-[.toast]:bg-white/[0.06] group-[.toast]:text-[#8C8890] hover:group-[.toast]:text-white font-medium rounded-xl text-xs px-3.5 py-1.5",
        },
      }}
    />
  );
}
