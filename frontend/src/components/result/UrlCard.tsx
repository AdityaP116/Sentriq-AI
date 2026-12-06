import { Card } from "@/components/ui/Card";
import type { UrlAnalysis } from "@/lib/api/client";
import { UI_STRINGS } from "@/lib/i18n";

export interface UrlCardProps {
  urlAnalysis: UrlAnalysis;
}

export function UrlCard({ urlAnalysis }: UrlCardProps) {
  const findings = urlAnalysis.findings ?? [];
  const ageFinding = findings.find(
    (f) => f.signal_id === "domain_age_lt_30d" || f.signal_id === "domain_age_lt_180d"
  );
  const safeBrowsing = urlAnalysis.reputation?.safe_browsing ?? null;
  const isSbUnknown = !safeBrowsing || safeBrowsing === "unknown";

  return (
    <Card aria-label={`Link check for ${urlAnalysis.normalized}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" title={UI_STRINGS.result.doNotOpenLabel}>
            🚫
          </span>
          <code className="break-all rounded bg-surface-muted px-2 py-1 text-xs font-semibold text-fg">
            {urlAnalysis.normalized}
          </code>
        </div>
        <span className="text-xs text-fg-muted">
          {UI_STRINGS.result.doNotOpenLabel}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span
          className={`rounded-full px-2.5 py-1 font-medium ${
            ageFinding
              ? "bg-danger-bg text-danger"
              : "bg-neutral-bg text-neutral"
          }`}
        >
          {UI_STRINGS.result.domainAgeLabel}:{" "}
          {ageFinding ? ageFinding.value : UI_STRINGS.result.unknownValue}
        </span>

        <span
          className={`rounded-full px-2.5 py-1 font-medium ${
            isSbUnknown
              ? "bg-neutral-bg text-neutral"
              : "bg-danger-bg text-danger"
          }`}
        >
          {UI_STRINGS.result.reputationLabel}:{" "}
          {isSbUnknown ? UI_STRINGS.result.unknownValue : safeBrowsing}
        </span>
      </div>

      {findings.length > 0 ? (
        <ul className="mt-3 space-y-1.5 text-xs text-fg-muted">
          {findings.map((f, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className={
                  f.severity === "high"
                    ? "text-danger"
                    : f.severity === "medium"
                      ? "text-warn"
                      : "text-neutral"
                }
              >
                •
              </span>
              <span>
                <strong className="font-semibold text-fg">{f.part}:</strong>{" "}
                {f.reason}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
