import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout } from "@/components/ui/legal-layout";

export const metadata: Metadata = {
  title: "Terms & Conditions — Neshvo",
  description: "Terms and conditions governing the use of Neshvo Instagram DM automation.",
};

export default function TermsPage() {
  return (
    <LegalLayout
      title="Terms & Conditions"
      subtitle="By creating an account or signing in to Neshvo, you agree to these Terms & Conditions and our Safe Usage Guidelines."
      lastUpdated="December 4, 2026"
      activeTab="terms"
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">1. Eligibility &amp; Account</h2>
        <p>
          You must be at least 18 years old (or the age of majority in your jurisdiction) and authorized to manage the Instagram Professional (Creator or Business) account you connect to Neshvo. You are responsible for keeping your login credentials secure and for all activity under your workspace.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">2. Safe Usage &amp; Meta Compliance</h2>
        <p>Neshvo operates exclusively via Meta&apos;s official Graph API. To protect your Instagram account and other users, you agree that you will not:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Send unsolicited bulk spam, phishing links, malware, or deceptive promotions.</li>
          <li>Violate Meta&apos;s Platform Terms, Instagram Community Guidelines, or applicable anti-spam laws.</li>
          <li>Attempt to bypass rate limits, scrape private user data, or impersonate another person or brand.</li>
          <li>Use automated replies to distribute prohibited, unlawful, or abusive content.</li>
        </ul>
        <p>
          We may pause automations or suspend accounts that trigger repeated spam complaints or violate Meta&apos;s policies.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">3. Your Content &amp; Data</h2>
        <p>
          You retain full ownership of your reply templates, links, and captured leads. You grant Neshvo a limited license to process and transmit those messages solely to deliver the automation services you configure.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">4. Subscriptions &amp; Cancellation</h2>
        <p>
          Paid plans renew automatically at your selected monthly or yearly billing cycle until canceled. You can cancel or change your plan at any time from your workspace settings; cancellation takes effect at the end of the current billing period.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">5. Service Availability &amp; Liability</h2>
        <p>
          Neshvo depends on Meta&apos;s Instagram Graph API and webhook delivery. While we aim for continuous uptime, we cannot guarantee uninterrupted service if Meta experiences outages or changes API permissions. To the maximum extent permitted by law, Neshvo is provided &ldquo;as is&rdquo; without warranties of any kind, and our total liability is limited to the fees you paid in the preceding 3 months.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-bold text-[#0B152B]">6. Related Policies &amp; Contact</h2>
        <p>
          Your use of Neshvo is also governed by our{" "}
          <Link href="/privacy" className="font-semibold text-[#0052FF] hover:underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/cookies" className="font-semibold text-[#0052FF] hover:underline">
            Cookie Policy
          </Link>
          . For legal or support inquiries, contact{" "}
          <a href="mailto:neshvo@gmail.com" className="font-semibold text-[#0052FF] hover:underline">
            neshvo@gmail.com
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
}
