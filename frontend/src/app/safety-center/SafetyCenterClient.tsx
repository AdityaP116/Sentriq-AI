"use client";

import { useState } from "react";
import { AlertOctagon, BookOpen, ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";
import type { SupportedLanguage } from "@/lib/i18n";

const EMERGENCY_SCENARIOS = [
  {
    id: "paid_scammer",
    label: "I already paid a scammer",
    steps: [
      "Call 1930 immediately (National Cybercrime Helpline) to freeze the transaction trail.",
      "Report the incident at https://cybercrime.gov.in/ with transaction ID, UPI ID, and screenshots.",
      "Contact your bank or UPI app support right away to flag the recipient account.",
    ],
  },
  {
    id: "shared_otp",
    label: "I shared an OTP or UPI PIN",
    steps: [
      "Call your bank's official helpline (from the back of your card) to block your card/UPI.",
      "Change your net-banking and UPI PIN immediately from the official app.",
      "Check recent account statements and call 1930 if any unauthorized debit occurred.",
    ],
  },
  {
    id: "entered_credentials",
    label: "I entered banking credentials on a link",
    steps: [
      "Change your banking password immediately from the official bank website or app.",
      "Enable 2-factor authentication / transaction alerts and notify your bank's fraud desk.",
      "Do not reuse that password on email or other accounts.",
    ],
  },
  {
    id: "installed_app",
    label: "I installed a suspicious APK or remote-access app",
    steps: [
      "Disconnect the phone from mobile data and Wi-Fi immediately.",
      "Uninstall the unknown or remote-access app (e.g., AnyDesk/TeamViewer installed on a stranger's request).",
      "Run a device security scan and change banking passwords from a separate clean device.",
    ],
  },
  {
    id: "shared_documents",
    label: "I shared Aadhaar, PAN, or personal documents",
    steps: [
      "Lock your Aadhaar biometrics via the official UIDAI mAadhaar app or portal.",
      "Monitor your credit report for unauthorized loan inquiries.",
      "File a complaint at https://cybercrime.gov.in/ if misuse is suspected.",
    ],
  },
] as const;

const EDUCATION_TOPICS = [
  {
    title: "Phishing Prevention",
    tip: "Never trust urgent SMS/WhatsApp links. Type your bank's official URL or open its official app directly.",
  },
  {
    title: "OTP Protection",
    tip: "OTPs authorize debits or logins—never share an OTP to 'verify KYC', 'cancel an order', or 'receive a refund'.",
  },
  {
    title: "UPI Scam Prevention",
    tip: "You only enter your UPI PIN when sending money, never when receiving money.",
  },
  {
    title: "Fake Job & Internship Offers",
    tip: "Legitimate employers never charge registration, training, or refundable security fees.",
  },
  {
    title: "Investment & Crypto Scams",
    tip: "Guaranteed daily/weekly returns and Telegram/WhatsApp 'VIP trading' groups are classic fraud patterns.",
  },
  {
    title: "Bank Impersonation",
    tip: "Banks do not threaten same-day account freezing via personal mobile numbers or non-bank domains.",
  },
  {
    title: "QR-Code Scams",
    tip: "Scanning a QR code and entering your PIN sends money out of your account—it never credits money to you.",
  },
  {
    title: "Government Impersonation",
    tip: "Tax, customs, and TRAI notices arrive through official portals, not threatening WhatsApp calls.",
  },
  {
    title: "Digital Arrest Scams",
    tip: "Police, CBI, and courts never conduct 'digital arrests' or demand bail/verification transfers over video calls.",
  },
  {
    title: "Suspicious Payment Requests",
    tip: "Always read the UPI collect prompt carefully—decline any request you did not initiate.",
  },
];

export default function SafetyCenterPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [selectedScenario, setSelectedScenario] = useState<string>(
    EMERGENCY_SCENARIOS[0].id
  );

  const activeScenario =
    EMERGENCY_SCENARIOS.find((s) => s.id === selectedScenario) ??
    EMERGENCY_SCENARIOS[0];

  return (
    <AppShell language={language} onLanguageChange={setLanguage}>
      <div className="space-y-8">
        <div>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Safety Center" }]}
          />
          <h1 className="text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
            Safety Center & Emergency Guidance
          </h1>
          <p className="mt-1.5 text-sm text-fg-muted">
            Frontend educational resources only—separate from AI-generated analysis and
            backend threat intelligence.
          </p>
        </div>

        {/* Official India Emergency Banner */}
        <Banner
          variant="danger"
          title="Lost money or shared an OTP? Act immediately."
          action={
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-bold text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span>cybercrime.gov.in</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Call <strong>1930</strong> promptly for financial cyber fraud in India, and
              file a report at <strong>https://cybercrime.gov.in/</strong>.
            </span>
          </div>
        </Banner>

        {/* Emergency Scenario Selector */}
        <Card aria-labelledby="emergency-heading">
          <div className="flex items-center gap-2 text-danger">
            <AlertOctagon className="h-5 w-5" aria-hidden="true" />
            <h2 id="emergency-heading" className="text-lg font-bold text-fg">
              What happened? Select your situation
            </h2>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {EMERGENCY_SCENARIOS.map((sc) => {
              const active = sc.id === activeScenario.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScenario(sc.id)}
                  className={`min-h-[44px] rounded-md border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-primary hover:bg-surface-muted"
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>

          <ol className="mt-4 space-y-2 text-sm text-fg">
            {activeScenario.steps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-lg border border-border bg-bg/70 p-3"
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-danger text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </Card>

        {/* 10 Scam Prevention Guides */}
        <section aria-labelledby="guides-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-secondary" aria-hidden="true" />
            <h2 id="guides-heading" className="text-xl font-bold text-primary">
              Scam Prevention Guides
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {EDUCATION_TOPICS.map((topic) => (
              <Card key={topic.title}>
                <div className="flex items-start gap-2.5">
                  <ShieldAlert
                    className="mt-0.5 h-5 w-5 shrink-0 text-secondary"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-primary">{topic.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                      {topic.tip}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
