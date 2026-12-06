import type { ReactNode } from "react";

export type BannerVariant = "info" | "safe" | "warn" | "danger" | "neutral";

export interface BannerProps {
  variant?: BannerVariant;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}

const VARIANT_STYLES: Record<BannerVariant, { box: string; icon: string; label: string }> = {
  info: {
    box: "border-secondary/40 bg-surface text-secondary",
    icon: "ℹ",
    label: "Information",
  },
  safe: {
    box: "border-safe/40 bg-safe-bg text-safe",
    icon: "✓",
    label: "Safe",
  },
  warn: {
    box: "border-warn/40 bg-warn-bg text-warn",
    icon: "⚠",
    label: "Notice",
  },
  danger: {
    box: "border-danger/40 bg-danger-bg text-danger",
    icon: "!",
    label: "Alert",
  },
  neutral: {
    box: "border-border bg-neutral-bg text-neutral",
    icon: "•",
    label: "Status",
  },
};

export function Banner({ variant = "info", title, children, action }: BannerProps) {
  const style = VARIANT_STYLES[variant];
  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={`flex flex-col gap-3 rounded-xl border p-4 md:flex-row md:items-center md:justify-between ${style.box}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold"
        >
          {style.icon}
        </span>
        <div className="text-sm leading-relaxed">
          {title ? <p className="font-semibold">{title}</p> : null}
          <div>{children}</div>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
