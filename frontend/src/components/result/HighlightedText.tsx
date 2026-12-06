"use client";

import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Card } from "@/components/ui/Card";
import { Popover } from "@/components/ui/Popover";
import type { RedFlag } from "@/lib/api/client";
import { UI_STRINGS } from "@/lib/i18n";
import { buildHighlightedSegments } from "@/lib/spans";
import { getTacticLabel } from "@/lib/taxonomy";

export interface HighlightedTextProps {
  originalText: string;
  redFlags: readonly RedFlag[];
}

export function HighlightedText({
  originalText,
  redFlags,
}: HighlightedTextProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 600);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!redFlags.length) {
    return null;
  }

  const segments = buildHighlightedSegments(originalText, redFlags);
  const activeFlag =
    selectedIndex !== null ? redFlags[selectedIndex] ?? null : null;

  return (
    <Card aria-labelledby="why-risky-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="why-risky-heading" className="text-base font-semibold text-fg">
          {UI_STRINGS.result.whyRiskyHeading}
        </h2>
        <span className="text-xs text-fg-muted">{UI_STRINGS.result.tapHint}</span>
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-border bg-bg p-3.5 text-sm leading-relaxed text-fg">
        {segments.map((seg, idx) => {
          if (!seg.flag || seg.warningNumber === null) {
            return <span key={idx}>{seg.text}</span>;
          }
          const tacticLabel = seg.flag.tactic
            ? getTacticLabel(seg.flag.tactic)
            : "Warning";
          const flagIdx = seg.warningNumber - 1;
          return (
            <button
              key={idx}
              type="button"
              onClick={() =>
                setSelectedIndex(selectedIndex === flagIdx ? null : flagIdx)
              }
              aria-label={`Warning ${seg.warningNumber}: ${tacticLabel}`}
              aria-expanded={selectedIndex === flagIdx}
              className="mx-0.5 inline min-h-[44px] rounded bg-danger-bg px-1.5 py-0.5 font-semibold text-danger underline decoration-danger/60 decoration-2 underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span>{seg.text}</span>
              <span
                aria-hidden="true"
                className="ml-1 inline-block rounded bg-danger px-1 text-[11px] font-bold text-white"
              >
                {seg.warningNumber}
              </span>
            </button>
          );
        })}
      </p>

      {activeFlag && !isMobile ? (
        <Popover
          open={true}
          onClose={() => setSelectedIndex(null)}
          title={`Warning ${(selectedIndex ?? 0) + 1}: ${
            activeFlag.tactic ? getTacticLabel(activeFlag.tactic) : "Red flag"
          }`}
        >
          <p className="font-medium text-fg">{activeFlag.reason}</p>
          <p className="mt-1 text-xs text-fg-muted">
            Matched: &ldquo;{activeFlag.text}&rdquo;
          </p>
        </Popover>
      ) : null}

      {activeFlag && isMobile ? (
        <BottomSheet
          open={true}
          onClose={() => setSelectedIndex(null)}
          title={`Warning ${(selectedIndex ?? 0) + 1}: ${
            activeFlag.tactic ? getTacticLabel(activeFlag.tactic) : "Red flag"
          }`}
        >
          <p className="font-medium text-fg">{activeFlag.reason}</p>
          <p className="mt-1 text-xs text-fg-muted">
            Matched: &ldquo;{activeFlag.text}&rdquo;
          </p>
        </BottomSheet>
      ) : null}

      <ol className="mt-4 space-y-1.5 text-xs text-fg-muted">
        {redFlags.map((flag, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-danger text-[11px] font-bold text-white">
              {idx + 1}
            </span>
            <span>
              <strong className="font-semibold text-fg">
                {flag.tactic ? getTacticLabel(flag.tactic) : "Warning"}:
              </strong>{" "}
              {flag.reason}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
