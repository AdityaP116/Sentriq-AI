"use client";

import { useState } from "react";
import { ResultView } from "@/components/result/ResultView";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { RECORDED_DEMO_ITEMS } from "@/lib/demo-fixtures";

export interface DemoPlayerProps {
  onExit: () => void;
}

export function DemoPlayer({ onExit }: DemoPlayerProps) {
  const [index, setIndex] = useState(0);
  const total = RECORDED_DEMO_ITEMS.length;
  const current = RECORDED_DEMO_ITEMS[index];

  return (
    <div className="space-y-4">
      <Banner
        variant="info"
        title="Recorded demo"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              Previous
            </Button>
            <Button
              variant="primary"
              disabled={index === total - 1}
              onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
            >
              Next
            </Button>
            <Button variant="ghost" onClick={onExit}>
              Exit demo
            </Button>
          </div>
        }
      >
        Sample {index + 1} of {total}: {current.label}
      </Banner>

      <ResultView
        originalText={current.originalText}
        result={current.response}
      />
    </div>
  );
}
