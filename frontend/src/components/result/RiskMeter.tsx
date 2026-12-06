import { Card } from "@/components/ui/Card";
import { UI_STRINGS, VERDICT_LABELS, type VerdictKey } from "@/lib/i18n";
import { getScamTypeLabel } from "@/lib/taxonomy";

export interface RiskMeterProps {
  riskScore: number;
  verdict: VerdictKey;
  scamType: string;
  summary: string;
  confidence: number;
}

const VERDICT_STYLES: Record<
  VerdictKey,
  { badge: string; bar: string; icon: string }
> = {
  likely_safe: {
    badge: "bg-safe-bg text-safe border-safe/30",
    bar: "bg-safe",
    icon: "✓",
  },
  suspicious: {
    badge: "bg-warn-bg text-warn border-warn/30",
    bar: "bg-warn",
    icon: "⚠",
  },
  high_risk: {
    badge: "bg-danger-bg text-danger border-danger/30",
    bar: "bg-danger",
    icon: "⛔",
  },
};

export function RiskMeter({
  riskScore,
  verdict,
  scamType,
  summary,
  confidence,
}: RiskMeterProps) {
  const style = VERDICT_STYLES[verdict] ?? VERDICT_STYLES.suspicious;
  const label = VERDICT_LABELS[verdict] ?? verdict;
  const confidencePct = Math.round(confidence * 100);

  return (
    <Card aria-label="Risk assessment">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-bold ${style.badge}`}
        >
          <span aria-hidden="true">{style.icon}</span>
          <span>{label}</span>
        </div>

        <div className="text-right">
          <span className="text-2xl font-extrabold text-fg">{riskScore}</span>
          <span className="text-sm text-fg-muted"> / 100</span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Risk score"
        aria-valuenow={riskScore}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-3 w-full overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className={`h-full rounded-full transition-all ${style.bar}`}
          style={{ width: `${Math.max(0, Math.min(100, riskScore))}%` }}
        />
      </div>

      <p className="mt-3 text-sm leading-relaxed text-fg">{summary}</p>

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-fg-muted">
        <span>
          <strong className="font-semibold text-fg">
            {UI_STRINGS.result.scamTypeLabel}:
          </strong>{" "}
          {getScamTypeLabel(scamType)}
        </span>
        <span>
          <strong className="font-semibold text-fg">
            {UI_STRINGS.result.confidenceLabel}:
          </strong>{" "}
          {confidencePct}%
        </span>
      </div>
    </Card>
  );
}
