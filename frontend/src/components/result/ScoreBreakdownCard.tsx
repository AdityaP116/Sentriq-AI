import { Card } from "@/components/ui/Card";
import type { ScoreBreakdown } from "@/lib/api/client";
import { UI_STRINGS } from "@/lib/i18n";

export interface ScoreBreakdownCardProps {
  breakdown: ScoreBreakdown;
}

export function ScoreBreakdownCard({ breakdown }: ScoreBreakdownCardProps) {
  const rows: Array<{ label: string; value: number | null | undefined }> = [
    { label: "Rules Engine", value: breakdown.rules },
    { label: "URL Intelligence", value: breakdown.url },
    { label: "AI Reasoner (LLM)", value: breakdown.llm },
    { label: "ML Classifier", value: breakdown.ml },
  ];
  const overrides = breakdown.overrides ?? [];

  return (
    <Card aria-labelledby="score-breakdown-heading">
      <h2 id="score-breakdown-heading" className="text-sm font-semibold text-fg">
        {UI_STRINGS.result.scoreBreakdownHeading}
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between rounded-lg border border-border bg-bg/70 px-3 py-2"
          >
            <span className="text-fg-muted">{row.label}</span>
            <span className="font-semibold text-fg">
              {row.value !== null && row.value !== undefined
                ? `${Math.round(row.value)}/100`
                : "N/A"}
            </span>
          </div>
        ))}
      </div>
      {overrides.length > 0 ? (
        <p className="mt-2.5 text-xs text-warn">
          Hard overrides applied: {overrides.join(", ")}
        </p>
      ) : null}
    </Card>
  );
}
