"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { MetaAppSetupCard } from "@/components/MetaAppSetupCard";
import { Button } from "@/components/ui/button";
import { SignalHeader, SignalPage } from "@/components/workspace/signal-ui";

export default function InstagramSetupPage() {
  return (
    <AppLayout>
      <SignalPage>
        <SignalHeader
          title="Meta API Setup"
          description="Configure your Meta Developer App ID, Configuration ID, App Secret, and Webhooks."
          actions={
            <>
              <Link href="/instagram">
                <Button variant="secondary" size="sm" className="h-9 gap-2 px-3.5">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Auto-replies</span>
                </Button>
              </Link>
              <Link href="/instagram">
                <Button size="sm" className="h-9 gap-2 px-3.5">
                  <span>Connect Instagram</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </>
          }
        />

        <MetaAppSetupCard />
      </SignalPage>
    </AppLayout>
  );
}
