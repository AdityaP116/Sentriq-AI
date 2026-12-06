"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, X } from "lucide-react";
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

const NAV_LINKS = [
  { href: "/", label: UI_STRINGS.nav.home },
  { href: "/scanner", label: UI_STRINGS.nav.scanner },
  { href: "/safety-center", label: UI_STRINGS.nav.safetyCenter },
];

export function AppShell({ language, onLanguageChange, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-secondary bg-primary text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-white sm:text-lg">
                {UI_STRINGS.brandName}
              </span>
              <span className="hidden text-[11px] font-medium text-slate-200 sm:block">
                {UI_STRINGS.brandTagline}
              </span>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-[44px] items-center rounded-md px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active
                      ? "bg-secondary text-white"
                      : "text-slate-200 hover:bg-secondary/70 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <label htmlFor="output-language-select" className="sr-only">
              {UI_STRINGS.languageLabel}
            </label>
            <select
              id="output-language-select"
              aria-label={UI_STRINGS.languageLabel}
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as SupportedLanguage)}
              className="min-h-[44px] rounded-md border border-white/25 bg-secondary px-3 py-2 text-sm font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-primary text-white">
                  {lang.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-white/25 bg-secondary text-white md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-secondary bg-primary px-4 py-2 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`inline-flex min-h-[44px] items-center rounded-md px-3 py-2 text-sm font-semibold ${
                      active
                        ? "bg-secondary text-white"
                        : "text-slate-200 hover:bg-secondary/70 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>

      <footer className="border-t border-secondary bg-primary text-slate-200">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-5 text-xs md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p className="font-semibold text-white">{UI_STRINGS.footerNotice}</p>
            <p>
              {UI_STRINGS.roadmapLanguagesLabel}: {ROADMAP_LANGUAGES.join(", ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 font-medium">
            <Link href="/" className="hover:text-white hover:underline">
              {UI_STRINGS.nav.home}
            </Link>
            <Link href="/scanner" className="hover:text-white hover:underline">
              {UI_STRINGS.nav.scanner}
            </Link>
            <Link href="/safety-center" className="hover:text-white hover:underline">
              {UI_STRINGS.nav.safetyCenter}
            </Link>
            <Link href="/privacy" className="hover:text-white hover:underline">
              Privacy Policy
            </Link>
            <Link href="/contact" className="hover:text-white hover:underline">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
