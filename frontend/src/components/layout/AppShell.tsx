"use client";

import type { ReactNode } from "react";
import {
  ROADMAP_LANGUAGES,
  SUPPORTED_LANGUAGES,
  UI_STRINGS,
  type SupportedLanguage,
} from "@/lib/i18n";

export interface AppShellProps {
  language: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  children: ReactNode;
}

export function AppShell({ language, onLanguageChange, children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-sm font-bold text-accent-fg"
            >
              🛡
            </span>
            <span className="text-base font-bold tracking-tight sm:text-lg">
              {UI_STRINGS.brandName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="output-language-select" className="sr-only">
              {UI_STRINGS.languageLabel}
            </label>
            <select
              id="output-language-select"
              aria-label={UI_STRINGS.languageLabel}
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
              className="min-h-[44px] rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-4 text-xs text-fg-muted md:flex-row md:items-center md:justify-between">
          <p>{UI_STRINGS.footerNotice}</p>
          <p>
            {UI_STRINGS.roadmapLanguagesLabel}: {ROADMAP_LANGUAGES.join(", ")}
          </p>
        </div>
      </footer>
    </div>
  );
}
