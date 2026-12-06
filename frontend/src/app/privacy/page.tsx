import Link from "next/link";
import PrivacyShell from "./PrivacyShell";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Card } from "@/components/ui/Card";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "How AI Scam Shield handles submitted messages, URLs, browser storage, PII redaction, and external API calls.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <PrivacyShell>
      <div className="mx-auto max-w-4xl space-y-6 py-4">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
        />

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-fg-muted">
            This policy describes only the data-handling behaviors implemented in
            the AI Scam Shield codebase.
          </p>
        </div>

        <Card>
          <h2 className="text-lg font-bold text-primary">
            1. Browser Storage &amp; Session History
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            The web frontend stores recent scan results only in temporary
            in-memory React state for your active browser tab. Submitted message
            text and URLs are not written to{" "}
            <code className="rounded bg-surface-muted px-1 py-0.5 text-xs text-primary">
              localStorage
            </code>
            ,{" "}
            <code className="rounded bg-surface-muted px-1 py-0.5 text-xs text-primary">
              sessionStorage
            </code>
            , or{" "}
            <code className="rounded bg-surface-muted px-1 py-0.5 text-xs text-primary">
              IndexedDB
            </code>
            , and they are cleared when you refresh or close the tab.
          </p>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-primary">
            2. Input Processing &amp; API Requests
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            When you click Analyze, your submitted text or URL, selected
            language, and Family Mode preference are sent via{" "}
            <code className="rounded bg-surface-muted px-1 py-0.5 text-xs text-primary">
              POST /api/v1/analyze
            </code>{" "}
            to the backend API. User-submitted URLs are not directly fetched or
            rendered as active links by the frontend.
          </p>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-primary">
            3. External Provider Transmission
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Depending on backend configuration, submitted content may be
            transmitted to external services during analysis:
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-fg-muted">
            <li>
              <strong>Google Gemini API:</strong> When a Gemini API key is
              configured on the backend, prompts containing the submitted text
              are sent to Gemini to generate explanations and red-flag quotes.
            </li>
            <li>
              <strong>RDAP Domain Lookup:</strong> When analyzing a URL, the
              backend queries RDAP for the registered domain&apos;s creation age.
            </li>
          </ul>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-primary">
            4. Logging, PII Redaction &amp; Retention
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            Backend application logs pass through a PII-redacting filter (
            <code className="rounded bg-surface-muted px-1 py-0.5 text-xs text-primary">
              PIIRedactingFilter
            </code>
            ) that masks email addresses, UPI IDs, phone numbers, and 4–8 digit
            OTP-like numbers, as well as configured API keys. The analysis route
            does not persist submitted scan inputs to a database. However,
            standard web server/hosting access logs and external providers
            (such as Gemini or RDAP) remain subject to their own operational
            policies.
          </p>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-primary">
            5. Third-Party Scripts &amp; Analytics
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            AI Scam Shield does not load Google Analytics, ad trackers, or
            third-party JavaScript libraries, and enforces a nonce-based Content
            Security Policy.
          </p>
        </Card>

        <div className="flex flex-wrap gap-3 pt-2 text-sm">
          <Link
            href="/scanner"
            className="font-semibold text-secondary hover:underline"
          >
            Open Scam Scanner
          </Link>
          <span className="text-fg-muted" aria-hidden="true">
            •
          </span>
          <Link
            href="/contact"
            className="font-semibold text-secondary hover:underline"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </PrivacyShell>
  );
}
