"use client";

import { useCallback, useEffect, useState } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Skeleton } from "@/components/ui/Skeleton";
import { getSamples, type RequestOptions } from "@/lib/api/client";
import { UI_STRINGS } from "@/lib/i18n";

export interface DemoSample {
  id: string;
  label: string;
  text: string;
}

export interface SampleListProps {
  onSelectSample: (sample: DemoSample) => void;
  disabled?: boolean;
  requestOptions?: RequestOptions;
}

export function SampleList({
  onSelectSample,
  disabled = false,
  requestOptions,
}: SampleListProps) {
  const [samples, setSamples] = useState<DemoSample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const raw = await getSamples(requestOptions);
      const parsed = raw
        .filter(
          (item): item is { id: string; label: string; text: string } =>
            typeof item.id === "string" &&
            typeof item.label === "string" &&
            typeof item.text === "string"
        )
        .map((item) => ({ id: item.id, label: item.label, text: item.text }));
      setSamples(parsed);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [requestOptions]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card aria-label={UI_STRINGS.home.samplesHeading}>
      <h2 className="text-base font-semibold text-fg">{UI_STRINGS.home.samplesHeading}</h2>

      {loading ? (
        <div className="mt-3 space-y-2" aria-label={UI_STRINGS.home.samplesLoading}>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-3/4" />
        </div>
      ) : null}

      {!loading && error ? (
        <div className="mt-3">
          <Banner
            variant="warn"
            action={
              <Button variant="secondary" onClick={() => void load()}>
                {UI_STRINGS.home.samplesRetry}
              </Button>
            }
          >
            {UI_STRINGS.home.samplesError}
          </Banner>
        </div>
      ) : null}

      {!loading && !error ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2 lg:hidden">
            {samples.map((s) => (
              <Chip
                key={s.id}
                disabled={disabled}
                onClick={() => onSelectSample(s)}
              >
                {s.label}
              </Chip>
            ))}
          </div>

          <div className="mt-3 hidden space-y-2 lg:block">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectSample(s)}
                className="w-full min-h-[44px] rounded-xl border border-border bg-bg p-3 text-left transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
              >
                <p className="text-sm font-semibold text-fg">{s.label}</p>
                <p className="mt-0.5 truncate text-xs text-fg-muted">{s.text}</p>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </Card>
  );
}
