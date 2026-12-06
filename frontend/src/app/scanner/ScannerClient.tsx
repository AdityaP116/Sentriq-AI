"use client";

import { useRef, useState } from "react";
import { History } from "lucide-react";
import { AnalyzeInput, type InputTab } from "@/components/home/AnalyzeInput";
import { DemoPlayer } from "@/components/home/DemoPlayer";
import { SampleList, type DemoSample } from "@/components/home/SampleList";
import { WhySection } from "@/components/home/WhySection";
import { AppShell } from "@/components/layout/AppShell";
import { HealthGate } from "@/components/layout/HealthGate";
import { ResultView } from "@/components/result/ResultView";
import { Banner } from "@/components/ui/Banner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  ApiClientError,
  analyzeContent,
  type AnalyzeResponse,
} from "@/lib/api/client";
import {
  UI_STRINGS,
  VERDICT_LABELS,
  type SupportedLanguage,
  type VerdictKey,
} from "@/lib/i18n";
import { getScamTypeLabel } from "@/lib/taxonomy";

interface SessionScanEntry {
  id: string;
  inputType: InputTab;
  verdict: VerdictKey;
  riskScore: number;
  scamType: string;
  timestamp: string;
  originalText: string;
  response: AnalyzeResponse;
}

export default function ScannerPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [familyMode, setFamilyMode] = useState(false);
  const [activeTab, setActiveTab] = useState<InputTab>("text");
  const [content, setContent] = useState("");
  const [submittedText, setSubmittedText] = useState("");
  const [lastRequest, setLastRequest] = useState<{
    tab: InputTab;
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [sessionHistory, setSessionHistory] = useState<SessionScanEntry[]>([]);
  const [demoNotice, setDemoNotice] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const runAnalysis = async (tab: InputTab, text: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    setSubmittedText(text);
    setLastRequest({ tab, text });

    try {
      const res = await analyzeContent(
        {
          input_type: tab,
          content: text,
          output_language: language,
          family_mode: familyMode,
        },
        { signal: controller.signal, timeoutMs: 25_000 }
      );
      setResult(res);
      setSessionHistory((prev) => [
        {
          id: res.analysis_id,
          inputType: tab,
          verdict: res.verdict as VerdictKey,
          riskScore: res.risk_score,
          scamType: res.scam_type,
          timestamp: new Date().toLocaleTimeString(),
          originalText: text,
          response: res,
        },
        ...prev.slice(0, 4),
      ]);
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
          <DemoPlayer onExit={() => setDemoNotice(false)} />
        ) : (
          <>
            <Breadcrumbs
              items={[{ label: "Home", href: "/" }, { label: "Scam Scanner" }]}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-medium text-fg">
                <input
                  type="checkbox"
                  checked={familyMode}
                  onChange={(e) => setFamilyMode(e.target.checked)}
                  className="h-4 w-4 accent-secondary"
                />
                <span>{UI_STRINGS.familyModeLabel}</span>
              </label>
            </div>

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

                {errorMsg ? (
                  <Banner
                    variant="danger"
                    action={
                      lastRequest ? (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            void runAnalysis(lastRequest.tab, lastRequest.text)
                          }
                        >
                          {UI_STRINGS.result.retryButton}
                        </Button>
                      ) : null
                    }
                  >
                    {errorMsg}
                  </Banner>
                ) : null}
              </div>

              <div className="space-y-3 lg:col-span-5">
                <SampleList
                  onSelectSample={handleSelectSample}
                  disabled={loading}
                />
                <div className="flex justify-end">
                  <Button variant="ghost" onClick={() => setDemoNotice(true)}>
                    Open recorded demo
                  </Button>
                </div>
              </div>
            </div>

            {loading ? (
              <Card aria-label="Loading analysis">
                <div className="space-y-3">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              </Card>
            ) : null}

            {result ? (
              <ResultView
                originalText={submittedText}
                result={result}
                familyMode={familyMode}
              />
            ) : null}

            {sessionHistory.length > 0 ? (
              <Card aria-labelledby="session-history-heading">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-accent" aria-hidden="true" />
                  <h2
                    id="session-history-heading"
                    className="text-sm font-semibold text-fg"
                  >
                    Recent checks (session-only, cleared on refresh)
                  </h2>
                </div>
                <ul className="mt-3 space-y-2 text-xs">
                  {sessionHistory.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedText(item.originalText);
                          setResult(item.response);
                        }}
                        className="flex w-full min-h-[44px] items-center justify-between gap-2 rounded-lg border border-border bg-bg/70 px-3 py-2 text-left hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <span className="font-semibold text-fg">
                          {VERDICT_LABELS[item.verdict]} ({item.riskScore}/100) ·{" "}
                          {getScamTypeLabel(item.scamType)}
                        </span>
                        <span className="text-fg-muted">{item.timestamp}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
          </>
        )}

        <WhySection />
      </div>
    </AppShell>
  );
}
