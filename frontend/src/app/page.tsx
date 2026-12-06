"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { HealthGate } from "@/components/layout/HealthGate";
import { Card } from "@/components/ui/Card";
import type { SupportedLanguage } from "@/lib/i18n";

export default function HomePage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [demoNotice, setDemoNotice] = useState(false);

  return (
    <AppShell language={language} onLanguageChange={setLanguage}>
      <div className="space-y-4">
        <HealthGate onEnterDemoMode={() => setDemoNotice(true)} />
        <Card>
          <h1 className="text-xl font-bold text-fg">AI Scam Shield</h1>
          <p className="mt-1 text-sm text-fg-muted">
            {demoNotice
              ? "Recorded demo mode selected."
              : "Foundation ready. Message and Link check interface coming in Part B."}
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
