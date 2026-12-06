"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  GlobeLock,
  Layers,
  Lock,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import type { SupportedLanguage } from "@/lib/i18n";

const SCAM_CATEGORIES = [
  {
    title: "Bank & KYC Impersonation",
    desc: "Detects fake account-block threats and lookalike banking domains.",
  },
  {
    title: "UPI & Payment Fraud",
    desc: "Flags 'enter PIN to receive money' and deceptive collect requests.",
  },
  {
    title: "Digital Arrest Scams",
    desc: "Identifies fake Police, CBI, Customs, and isolation intimidation scripts.",
  },
  {
    title: "Utility Disconnection",
    desc: "Catches same-night electricity/gas cut-off threats and personal numbers.",
  },
  {
    title: "Fake Jobs & Internships",
    desc: "Spots upfront registration, training, and refundable deposit demands.",
  },
  {
    title: "Courier & Parcel Scams",
    desc: "Flags held-parcel customs fee lures and suspicious tracking links.",
  },
];

const PIPELINE_STEPS = [
  {
    icon: Layers,
    title: "1. Normalize & Extract",
    desc: "Strips zero-width obfuscation and extracts URLs (including hxxp/[.]), phones, UPI IDs, and 40+ Indian brands.",
  },
  {
    icon: GlobeLock,
    title: "2. Rules & SSRF URL Intel",
    desc: "Runs English & Hinglish tactic lexicons alongside IP-pinned RDAP domain age, typosquatting, and Safe Browsing checks.",
  },
  {
    icon: Sparkles,
    title: "3. Explainable Fusion",
    desc: "Combines rule, URL, and Gemini signals into a 0–100 score with verbatim red-flag highlights and clear next steps.",
  },
];

export default function LandingPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");

  return (
    <AppShell language={language} onLanguageChange={setLanguage}>
      <div className="space-y-14 py-4">
        {/* Hero Section */}
        <section className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-surface-muted/80 px-3.5 py-1.5 text-xs font-semibold text-accent">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Explainable Scam Detection for India</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-5xl">
              Detect Scams Before They Cost You.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-fg-muted sm:text-lg">
              AI-powered protection against phishing, fraudulent websites, suspicious
              messages, and digital scams. Understand the risks. Verify the evidence.
              Make safer decisions.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/scanner"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-md shadow-cyan-500/20 transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ScanSearch className="h-4 w-4" aria-hidden="true" />
                <span>Analyze Suspicious Content</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <a
                href="#how-it-works"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-fg transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>Explore Protection</span>
              </a>
            </div>
          </div>

          {/* Cybersecurity Threat Inspection Visual */}
          <div className="lg:col-span-5">
            <Card className="border-accent/30 bg-gradient-to-b from-surface to-surface-muted/70">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Example Risk Report
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger-bg px-2.5 py-0.5 text-xs font-bold text-danger">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  High Risk · 92/100
                </span>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <p className="rounded-lg border border-border bg-bg/80 p-3 leading-relaxed text-fg-muted">
                  Dear HDFC Bank customer, your{" "}
                  <span className="rounded bg-danger-bg px-1 font-semibold text-danger">
                    account will be blocked
                  </span>{" "}
                  <span className="rounded bg-danger-bg px-1 font-semibold text-danger">
                    within 24 hours
                  </span>
                  . Update at <code className="text-xs text-accent">hdfc-kyc[.]xyz</code>{" "}
                  and{" "}
                  <span className="rounded bg-danger-bg px-1 font-semibold text-danger">
                    share OTP
                  </span>
                  .
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-border bg-bg/60 p-2.5">
                    <span className="block text-fg-muted">Tactics</span>
                    <span className="font-semibold text-fg">Urgency · Fear</span>
                  </div>
                  <div className="rounded-lg border border-border bg-bg/60 p-2.5">
                    <span className="block text-fg-muted">Link Check</span>
                    <span className="font-semibold text-danger">Brand Imitation</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-fg-muted">
                  <span className="inline-flex items-center gap-1 text-safe">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Links never opened on device
                  </span>
                  <Link href="/scanner" className="font-semibold text-accent hover:underline">
                    Try in Scanner →
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-fg">How AI Scam Shield Works</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Multi-layer detection designed to stay resilient even if external APIs fail.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {PIPELINE_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.title}>
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-surface-muted text-accent">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-fg">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{step.desc}</p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Supported Scam Categories */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-fg">Supported Scam Categories</h2>
            <p className="mt-1 text-sm text-fg-muted">
              Built for real-world Indian digital fraud patterns in English and Hinglish.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SCAM_CATEGORIES.map((cat) => (
              <Card key={cat.title}>
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-warn"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-fg">{cat.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                      {cat.desc}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Core Capabilities & India Fraud Awareness */}
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center gap-2 text-accent">
              <Eye className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-lg font-bold text-fg">Explainable AI, Not a Black Box</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-fg-muted">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-safe" aria-hidden="true" />
                <span>Every AI red flag is validated verbatim against your original message.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-safe" aria-hidden="true" />
                <span>SSRF-guarded URL checks use IP pinning and never render untrusted pages.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-safe" aria-hidden="true" />
                <span>Zero message storage in browser storage, cookies, or URLs.</span>
              </li>
            </ul>
          </Card>

          <Card className="border-warn/30">
            <h2 className="text-lg font-bold text-fg">India Digital Fraud Awareness</h2>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">
              If you have already lost money or shared an OTP/PIN, act immediately: call{" "}
              <strong className="text-fg">1930</strong> (National Cybercrime Helpline) and
              report at{" "}
              <strong className="text-fg">cybercrime.gov.in</strong>.
            </p>
            <div className="mt-4">
              <Link
                href="/safety-center"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border bg-surface-muted px-4 py-2 text-sm font-semibold text-accent hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>Open Safety Center & Emergency Guide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </section>

        {/* Final CTA */}
        <Card className="border-accent/40 bg-gradient-to-r from-surface to-surface-muted text-center">
          <h2 className="text-xl font-bold text-fg sm:text-2xl">
            Got a suspicious message or link right now?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-fg-muted">
            Paste it into the scanner for an instant risk score, highlighted red flags,
            and clear next steps.
          </p>
          <div className="mt-5">
            <Link
              href="/scanner"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-md shadow-cyan-500/20 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span>Go to Scam Scanner</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
