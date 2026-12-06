"use client";

import { useCallback, useEffect, useState } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { checkHealth, type RequestOptions } from "@/lib/api/client";
import { UI_STRINGS } from "@/lib/i18n";

export type HealthState = "checking" | "waking" | "ready" | "offline";

export interface HealthGateProps {
  slowThresholdMs?: number;
  requestOptions?: RequestOptions;
  onEnterDemoMode?: () => void;
}

export function HealthGate({
  slowThresholdMs = 1500,
  requestOptions,
  onEnterDemoMode,
}: HealthGateProps) {
  const [state, setState] = useState<HealthState>("checking");

  const runCheck = useCallback(async () => {
    setState("checking");
    const slowTimer = setTimeout(() => {
      setState((prev) => (prev === "checking" ? "waking" : prev));
    }, slowThresholdMs);

    try {
      await checkHealth(requestOptions);
      setState("ready");
    } catch {
      setState("offline");
    } finally {
      clearTimeout(slowTimer);
    }
  }, [slowThresholdMs, requestOptions]);

  useEffect(() => {
    void runCheck();
  }, [runCheck]);

  if (state === "ready" || state === "checking") {
    return null;
  }

  if (state === "waking") {
    return (
      <Banner
        variant="warn"
        title={UI_STRINGS.healthWakingUp}
        action={
          <Button variant="secondary" onClick={() => void runCheck()}>
            {UI_STRINGS.healthRetry}
          </Button>
        }
      >
        Connecting to the analysis engine...
      </Banner>
    );
  }

  return (
    <Banner
      variant="danger"
      title={UI_STRINGS.healthOfflineTitle}
      action={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void runCheck()}>
            {UI_STRINGS.healthRetry}
          </Button>
          {onEnterDemoMode ? (
            <Button variant="primary" onClick={onEnterDemoMode}>
              {UI_STRINGS.healthRecordedDemo}
            </Button>
          ) : null}
        </div>
      }
    >
      {UI_STRINGS.healthOfflineBody}
    </Banner>
  );
}
