import type { Metadata } from "next";
import { LegalLayout } from "@/components/ui/legal-layout";

export const metadata: Metadata = {
  title: "Privacy Policy — Neshvo",
  description: "How Neshvo collects, uses, and protects your account and Instagram automation data.",
};

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle="This Privacy Policy explains how Neshvo (operated by Dhineshbuilds) collects, uses, stores, and protects information when you use our website and Instagram automation platform."
      lastUpdated="December 4, 2026"
      activeTab="privacy"
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">1. Information We Collect</h2>
        <p>When you create an account or use Neshvo, we collect only the information needed to run the service:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Account information:</strong> Your email address, display name, and authentication credentials (or Google OAuth profile details if you sign in with Google).
          </li>
          <li>
            <strong>Instagram Professional account data:</strong> When you connect Instagram through Meta&apos;s official OAuth flow, we receive your Instagram user ID, username, profile picture, media list, and OAuth access tokens. <strong>We never ask for or store your Instagram password.</strong>
          </li>
          <li>
            <strong>Automation &amp; event data:</strong> Trigger rules you configure, comment/DM webhook payloads needed to dispatch replies, link click counts, and lead capture entries you choose to collect.
          </li>
          <li>
            <strong>Technical &amp; session data:</strong> IP address, browser type, and essential session cookies used to keep you authenticated and protect against abuse.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">2. How We Use Your Information</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Authenticate your account, send one-time verification or password-reset codes, and maintain active sessions.</li>
          <li>Execute your configured Instagram comment-to-DM, story mention, and direct message automations via the official Meta Graph API.</li>
          <li>Display analytics, delivery logs, and captured leads inside your Neshvo dashboard.</li>
          <li>Detect rate-limit issues, prevent spam or unauthorized access, and comply with Meta Platform Terms.</li>
        </ul>
        <p>We do not sell your personal data, Instagram follower data, or captured leads to third parties.</p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">3. Security &amp; Token Encryption</h2>
        <p>
          Meta OAuth access tokens are encrypted at rest using AES-256 encryption before being stored in our PostgreSQL database. All traffic between your browser, Neshvo servers, and Meta Graph API endpoints is encrypted in transit over HTTPS/TLS.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">4. Third-Party Services</h2>
        <p>Neshvo relies on trusted infrastructure providers to operate:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Meta Platforms (Instagram Graph API):</strong> Used to read authorized media/comments and send automated DMs on your behalf.
          </li>
          <li>
            <strong>Neon PostgreSQL &amp; Neon Auth:</strong> Used for database storage, user authentication, and email OTP delivery.
          </li>
          <li>
            <strong>Google OAuth (optional):</strong> Used only if you choose to sign in with Google.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">5. Data Retention &amp; Deletion</h2>
        <p>
          We retain your account and automation data for as long as your account is active. You can disconnect your Instagram account at any time from your Neshvo dashboard or revoke Neshvo&apos;s access from your Instagram / Meta Business Settings.
        </p>
        <p>
          To request full deletion of your account and all associated data, email{" "}
          <a href="mailto:neshvo@gmail.com" className="font-semibold text-[#0052FF] hover:underline">
            neshvo@gmail.com
          </a>{" "}
          from your registered email address. We process deletion requests within 7 business days.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">6. Contact Us</h2>
        <p>
          If you have questions about this Privacy Policy or how your data is handled, contact us at{" "}
          <a href="mailto:neshvo@gmail.com" className="font-semibold text-[#0052FF] hover:underline">
            neshvo@gmail.com
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
}
