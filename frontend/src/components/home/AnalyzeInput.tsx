"use client";

import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { UI_STRINGS } from "@/lib/i18n";
import { countCodePoints, MAX_INPUT_CODE_POINTS } from "@/lib/schema-limits";

export type InputTab = "text" | "url";

export interface AnalyzeInputProps {
  activeTab: InputTab;
  onTabChange: (tab: InputTab) => void;
  value: string;
  onChange: (val: string) => void;
  loading: boolean;
  onSubmit: (tab: InputTab, content: string) => void;
  onCancel: () => void;
  slowThresholdMs?: number;
  rotateIntervalMs?: number;
}

export function AnalyzeInput({
  activeTab,
  onTabChange,
  value,
  onChange,
  loading,
  onSubmit,
  onCancel,
  slowThresholdMs = 10_000,
  rotateIntervalMs = 2_500,
}: AnalyzeInputProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [clipboardMessage, setClipboardMessage] = useState<string | null>(null);
  const [stageIndex, setStageIndex] = useState(0);
  const [isSlow, setIsSlow] = useState(false);

  const codePointCount = countCodePoints(value);
  const isOversize = codePointCount > MAX_INPUT_CODE_POINTS;

  useEffect(() => {
    if (!loading) {
      setStageIndex(0);
      setIsSlow(false);
      return;
    }

    const stageTimer = setInterval(() => {
      setStageIndex((prev) => (prev + 1) % UI_STRINGS.home.loadingStages.length);
    }, rotateIntervalMs);

    const slowTimer = setTimeout(() => {
      setIsSlow(true);
    }, slowThresholdMs);

    return () => {
      clearInterval(stageTimer);
      clearTimeout(slowTimer);
    };
  }, [loading, rotateIntervalMs, slowThresholdMs]);

  const validateAndSubmit = () => {
    if (loading) return;
    setClipboardMessage(null);
    if (!value.trim()) {
      setValidationError(UI_STRINGS.home.emptyError);
      return;
    }
    if (isOversize) {
      setValidationError(UI_STRINGS.home.oversizeError);
      return;
    }
    setValidationError(null);
    onSubmit(activeTab, value.trim());
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    validateAndSubmit();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      validateAndSubmit();
    }
  };

  const handlePaste = async () => {
    setClipboardMessage(null);
    try {
      if (!navigator.clipboard?.readText) {
        setClipboardMessage(UI_STRINGS.home.clipboardDenied);
        return;
      }
      const text = await navigator.clipboard.readText();
      onChange(text);
      setValidationError(null);
    } catch {
      setClipboardMessage(UI_STRINGS.home.clipboardDenied);
    }
  };

  const handleClear = () => {
    onChange("");
    setValidationError(null);
    setClipboardMessage(null);
  };

  const tabItems: TabItem<InputTab>[] = [
    {
      id: "text",
      label: UI_STRINGS.home.tabMessage,
      content: (
        <div className="space-y-3">
          <label htmlFor="message-input" className="sr-only">
            {UI_STRINGS.home.tabMessage}
          </label>
          <textarea
            id="message-input"
            rows={5}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (validationError) setValidationError(null);
            }}
            onKeyDown={handleTextareaKeyDown}
            placeholder={UI_STRINGS.home.messagePlaceholder}
            aria-invalid={Boolean(validationError || isOversize)}
            className="w-full rounded-xl border border-border bg-bg p-3.5 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => void handlePaste()} disabled={loading}>
                {UI_STRINGS.home.pasteButton}
              </Button>
              <Button
                variant="ghost"
                onClick={handleClear}
                disabled={loading || value.length === 0}
              >
                {UI_STRINGS.home.clearButton}
              </Button>
            </div>
            <span
              data-testid="char-counter"
              className={isOversize ? "font-semibold text-danger" : ""}
            >
              {codePointCount} / {MAX_INPUT_CODE_POINTS}
            </span>
          </div>
        </div>
      ),
    },
    {
      id: "url",
      label: UI_STRINGS.home.tabLink,
      content: (
        <div className="space-y-3">
          <label htmlFor="link-input" className="sr-only">
            {UI_STRINGS.home.tabLink}
          </label>
          <input
            id="link-input"
            type="text"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder={UI_STRINGS.home.linkPlaceholder}
            aria-invalid={Boolean(validationError || isOversize)}
            className="min-h-[44px] w-full rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <div className="flex items-center justify-between text-xs text-fg-muted">
            <Button
              variant="ghost"
              onClick={handleClear}
              disabled={loading || value.length === 0}
            >
              {UI_STRINGS.home.clearButton}
            </Button>
            <span>Bare domains (e.g. example.com) are supported</span>
          </div>
        </div>
      ),
    },
  ];

  return (
    <Card>
      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">
            {UI_STRINGS.home.heroHeadline}
          </h1>
          <p className="mt-1.5 text-sm text-fg-muted">{UI_STRINGS.home.heroSubhead}</p>
        </div>

        <Tabs items={tabItems} activeId={activeTab} onChange={onTabChange} />

        {clipboardMessage ? <Banner variant="warn">{clipboardMessage}</Banner> : null}
        {validationError ? <Banner variant="danger">{validationError}</Banner> : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? UI_STRINGS.home.submittingButton : UI_STRINGS.home.submitButton}
          </Button>
          {loading ? (
            <Button type="button" variant="secondary" onClick={onCancel}>
              {UI_STRINGS.home.cancelButton}
            </Button>
          ) : null}
        </div>

        {loading ? (
          <div role="status" aria-live="polite" className="rounded-lg bg-surface-muted p-3 text-sm">
            <p className="font-medium text-fg">
              {UI_STRINGS.home.loadingStages[stageIndex]}...
            </p>
            {isSlow ? (
              <p className="mt-1 text-xs text-fg-muted">{UI_STRINGS.home.stillWorkingNote}</p>
            ) : null}
          </div>
        ) : null}

        <p className="text-xs text-fg-muted">{UI_STRINGS.home.roadmapTabsNote}</p>
      </form>
    </Card>
  );
}
