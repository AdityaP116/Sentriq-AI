"use client";

import { useState, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import type { SupportedLanguage } from "@/lib/i18n";

export default function PrivacyShell({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  return (
    <AppShell language={language} onLanguageChange={setLanguage}>
      {children}
    </AppShell>
  );
}
