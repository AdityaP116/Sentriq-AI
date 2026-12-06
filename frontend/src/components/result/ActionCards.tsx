"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { UI_STRINGS } from "@/lib/i18n";

export interface ActionCardsProps {
  recommendedActions: readonly string[];
  legitVersion: string;
  tip: string;
}

export function ActionCards({
  recommendedActions,
  legitVersion,
  tip,
}: ActionCardsProps) {
  const [feedbackChoice, setFeedbackChoice] = useState<"yes" | "no" | null>(null);

  return (
    <div className="space-y-4">
      {recommendedActions.length > 0 ? (
        <Card aria-labelledby="actions-heading">
          <h2 id="actions-heading" className="text-base font-semibold text-fg">
            {UI_STRINGS.result.actionsHeading}
          </h2>
          <ol className="mt-3 space-y-2 text-sm text-fg">
            {recommendedActions.map((action, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-lg bg-surface-muted p-2.5"
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-fg">
                  {idx + 1}
                </span>
                <span className="pt-0.5">{action}</span>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      {legitVersion ? (
        <Card aria-labelledby="legit-heading">
          <h2 id="legit-heading" className="text-sm font-semibold text-fg">
            {UI_STRINGS.result.legitHeading}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">
            {legitVersion}
          </p>
        </Card>
      ) : null}

      {tip ? (
        <Card aria-labelledby="tip-heading">
          <h2 id="tip-heading" className="text-sm font-semibold text-fg">
            {UI_STRINGS.result.tipHeading}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{tip}</p>
        </Card>
      ) : null}

      <Card aria-labelledby="feedback-heading">
        <h2 id="feedback-heading" className="text-sm font-semibold text-fg">
          {UI_STRINGS.result.feedbackHeading}
        </h2>
        <div className="mt-2 flex gap-2">
          <Button
            variant={feedbackChoice === "yes" ? "primary" : "secondary"}
            onClick={() => setFeedbackChoice("yes")}
          >
            Yes
          </Button>
          <Button
            variant={feedbackChoice === "no" ? "primary" : "secondary"}
            onClick={() => setFeedbackChoice("no")}
          >
            No
          </Button>
        </div>
        <p className="mt-2 text-xs text-fg-muted">
          {feedbackChoice
            ? `Recorded locally (${feedbackChoice}). ${UI_STRINGS.result.feedbackStubNote}`
            : UI_STRINGS.result.feedbackStubNote}
        </p>
      </Card>
    </div>
  );
}
