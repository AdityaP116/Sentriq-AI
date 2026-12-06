"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail, Send } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Banner, type BannerVariant } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { SupportedLanguage } from "@/lib/i18n";

interface ContactApiError {
  ok: false;
  code?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export default function ContactClient() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("support");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    variant: BannerVariant;
    text: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message, website }),
      });

      const data = (await res.json()) as
        | { ok: true; message?: string }
        | ContactApiError;

      if (res.ok && data.ok) {
        setStatusMessage({
          variant: "safe",
          text: data.message || "Your message has been delivered.",
        });
        setName("");
        setEmail("");
        setTopic("support");
        setMessage("");
        return;
      }

      const errData = data as ContactApiError;
      if (errData.fieldErrors) {
        setFieldErrors(errData.fieldErrors);
      }
      setStatusMessage({
        variant: res.status === 503 ? "warn" : "danger",
        text:
          errData.error ||
          "Unable to send your message right now. Please try again later.",
      });
    } catch {
      setStatusMessage({
        variant: "danger",
        text: "Network error while submitting the contact form.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell language={language} onLanguageChange={setLanguage}>
      <div className="mx-auto max-w-3xl space-y-6 py-4">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        />

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
            Contact AI Scam Shield
          </h1>
          <p className="text-sm text-fg-muted">
            Report a bug, flag a false positive, or ask a question about the
            platform.
          </p>
        </div>

        <Banner
          variant="danger"
          title="Lost money or shared an OTP?"
        >
          Do not wait for a contact form reply. Call{" "}
          <strong>1930</strong> (India National Cybercrime Helpline) immediately
          or visit the{" "}
          <Link href="/safety-center" className="font-semibold underline">
            Safety Center
          </Link>{" "}
          for emergency steps.
        </Banner>

        {statusMessage ? (
          <Banner variant={statusMessage.variant} title="Submission Status">
            {statusMessage.text}
          </Banner>
        ) : null}

        <Card>
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
            {/* Honeypot field hidden from human users */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-1.5 block text-sm font-semibold text-primary"
                >
                  Full Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                />
                {fieldErrors.name ? (
                  <p className="mt-1 text-xs font-medium text-danger">
                    {fieldErrors.name}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-1.5 block text-sm font-semibold text-primary"
                >
                  Email Address
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                />
                {fieldErrors.email ? (
                  <p className="mt-1 text-xs font-medium text-danger">
                    {fieldErrors.email}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-topic"
                className="mb-1.5 block text-sm font-semibold text-primary"
              >
                Topic
              </label>
              <select
                id="contact-topic"
                name="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <option value="support">General Support</option>
                <option value="false_positive">False Positive / Feedback</option>
                <option value="bug">Bug Report</option>
                <option value="privacy">Privacy Question</option>
                <option value="other">Other</option>
              </select>
              {fieldErrors.topic ? (
                <p className="mt-1 text-xs font-medium text-danger">
                  {fieldErrors.topic}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-1.5 block text-sm font-semibold text-primary"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question or issue (10–2000 characters). Do not include OTPs, PINs, or passwords."
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              />
              <div className="mt-1 flex items-center justify-between text-xs text-fg-muted">
                <span>
                  {fieldErrors.message ? (
                    <span className="font-medium text-danger">
                      {fieldErrors.message}
                    </span>
                  ) : (
                    "Never share OTPs, banking passwords, or UPI PINs."
                  )}
                </span>
                <span>{message.length}/2000</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  See our{" "}
                  <Link
                    href="/privacy"
                    className="font-semibold text-secondary underline"
                  >
                    Privacy Policy
                  </Link>{" "}
                  for data handling details.
                </span>
              </div>
              <Button type="submit" disabled={submitting}>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? "Sending..." : "Send Message"}</span>
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
