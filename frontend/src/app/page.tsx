"use client";

import { useRef, useState } from "react";
import { AnalyzeInput, type InputTab } from "@/components/home/AnalyzeInput";
import { SampleList, type DemoSample } from "@/components/home/SampleList";
import { WhySection } from "@/components/home/WhySection";
import { AppShell } from "@/components/layout/AppShell";
import { HealthGate } from "@/components/layout/HealthGate";
import { Banner } from "@/components/ui/Banner";
import { Card } from "@/components/ui/Card";
import {
  ApiClientError,
  analyzeContent,
  type AnalyzeResponse,
} from "@/lib/api/client";
import { UI_STRINGS, VERDICT_LABELS, type SupportedLanguage, type VerdictKey } from "@/lib/i18n";

export default function HomePage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [activeTab, setActiveTab] = useState<InputTab>("text");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [demoNotice, setDemoNotice] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const runAnalysis = async (tab: InputTab, text: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const res = await analyzeContent(
        {
          input_type: tab,
          content: text,
          output_language: language,
          family_mode: false,
        },
        { signal: controller.signal, timeoutMs: 25_000 }
      );
      setResult(res);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code !== "cancelled") {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg(UI_STRINGS.errors.server);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSample = (sample: DemoSample) => {
    setActiveTab("text");
    setContent(sample.text);
    void runAnalysis("text", sample.text);
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setLoading(false);
  };

  return (
    <AppShell language={language} onLanguageChange={setLanguage}>
      <div className="space-y-6">
        <HealthGate onEnterDemoMode={() => setDemoNotice(true)} />

        {demoNotice ? (
          <Banner variant="info">
            Recorded demo mode will be wired in Part D. Retry connection when backend is up.
          </Banner>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
            <AnalyzeInput
              activeTab={activeTab}
              onTabChange={setActiveTab}
              value={content}
              onChange={setContent}
              loading={loading}
              onSubmit={(tab, text) => void runAnalysis(tab, text)}
              onCancel={handleCancel}
            />

            {errorMsg ? <Banner variant="danger">{errorMsg}</Banner> : null}

            {result ? (
              <Card aria-live="polite">
                <p className="text-xs font-medium text-fg-muted">
                  {UI_STRINGS.home.tempResultHeading}
                </p>
                <p className="mt-1 text-lg font-bold text-fg">
                  {VERDICT_LABELS[result.verdict as VerdictKey]} ({result.risk_score}/100)
                </p>
              </Card>
            ) : null}
          </div>

          <div className="lg:col-span-5">
            <SampleList
              onSelectSample={handleSelectSample}
              disabled={loading}
            />
          </div>
        </div>

        <WhySection />
      </div>
    </AppShell>
  );
}
