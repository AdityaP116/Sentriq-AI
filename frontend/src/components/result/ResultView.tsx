import { Banner } from "@/components/ui/Banner";
import { Card } from "@/components/ui/Card";
import type { AnalyzeResponse } from "@/lib/api/client";
import { UI_STRINGS, type VerdictKey } from "@/lib/i18n";
import { getTacticLabel } from "@/lib/taxonomy";
import { ActionCards } from "./ActionCards";
import { HighlightedText } from "./HighlightedText";
import { RiskMeter } from "./RiskMeter";
import { ScoreBreakdownCard } from "./ScoreBreakdownCard";
import { UrlCard } from "./UrlCard";

export interface ResultViewProps {
  originalText: string;
  result: AnalyzeResponse;
  familyMode?: boolean;
}

export function ResultView({
  originalText,
  result,
  familyMode = false,
}: ResultViewProps) {
  const redFlags = result.red_flags ?? [];
  const tactics = result.tactics ?? [];
  const urls = result.urls ?? [];

  return (
    <section
      aria-label="Analysis result"
      className={`space-y-4 ${familyMode ? "text-base" : ""}`}
    >
      {result.degraded ? (
        <Banner variant="warn">{UI_STRINGS.result.degradedBanner}</Banner>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-7">
          <RiskMeter
            riskScore={result.risk_score}
            verdict={result.verdict as VerdictKey}
            scamType={result.scam_type}
            summary={result.summary}
            confidence={result.confidence}
          />

          <HighlightedText originalText={originalText} redFlags={redFlags} />

          {/* Mobile: actions right after highlighted message */}
          <div className="lg:hidden">
            <ActionCards
              recommendedActions={result.recommended_actions ?? []}
              legitVersion={result.legit_version ?? ""}
              tip={result.tip ?? ""}
            />
          </div>

          {tactics.length > 0 ? (
            <Card aria-labelledby="tactics-heading">
              <h2 id="tactics-heading" className="text-sm font-semibold text-fg">
                {UI_STRINGS.result.tacticsHeading}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {tactics.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-fg"
                  >
                    {getTacticLabel(t)}
                  </span>
                ))}
              </div>
            </Card>
          ) : null}

          {urls.length > 0 ? (
            <div className="space-y-3" aria-label={UI_STRINGS.result.urlsHeading}>
              <h2 className="text-base font-semibold text-fg">
                {UI_STRINGS.result.urlsHeading}
              </h2>
              {urls.map((u, idx) => (
                <UrlCard key={idx} urlAnalysis={u} />
              ))}
            </div>
          ) : null}

          {result.score_breakdown ? (
            <ScoreBreakdownCard breakdown={result.score_breakdown} />
          ) : null}
        </div>

        {/* Desktop: sticky right rail */}
        <div className="hidden lg:sticky lg:top-20 lg:col-span-5 lg:block">
          <ActionCards
            recommendedActions={result.recommended_actions ?? []}
            legitVersion={result.legit_version ?? ""}
            tip={result.tip ?? ""}
          />
        </div>
      </div>

      {result.disclaimer ? (
        <p className="text-xs text-fg-muted">{result.disclaimer}</p>
      ) : null}
    </section>
  );
}
