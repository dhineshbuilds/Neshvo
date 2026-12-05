import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Anton } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "@/components/SessionProvider";
import { NeonAuthSync } from "@/components/NeonAuthSync";
import { GlobalAuthSync } from "@/components/GlobalAuthSync";
import { Toaster } from "@/components/ui/sonner";
import { CookieBanner } from "@/components/ui/cookie-banner";
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Neshvo — Reply to Instagram Followers Automatically",
  description:
    "Neshvo by Dhineshbuilds automatically replies to Instagram comments and DMs with human speed, converting followers into conversations when you're away.",
  icons: {
    icon: "/logo/neshvo-icon.png",
    shortcut: "/logo/neshvo-icon.png",
    apple: "/logo/neshvo-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${inter.variable} ${jetbrainsMono.variable} ${anton.variable} font-sans bg-[#F4F8FF] text-[#0B152B]`}
      data-theme="light"
      style={{ letterSpacing: "0em" }}
    >
      <head>
        <noscript>
          <style>{`[data-intro]{visibility:visible!important}`}</style>
        </noscript>
      </head>
      <body className="min-h-full flex flex-col bg-background text-content font-sans antialiased">
        <SessionProvider>
          <GlobalAuthSync />
          <NeonAuthSync />
          {children}
          <CookieBanner />
          <Toaster />
        </SessionProvider>
      </body>
    </html>
  );
}
