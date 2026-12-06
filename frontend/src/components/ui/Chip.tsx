import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "neutral" | "safe" | "warn" | "danger";
  children: ReactNode;
}

const TONE_CLASSES = {
  neutral: "bg-neutral-bg text-neutral border-border",
  safe: "bg-safe-bg text-safe border-safe/30",
  warn: "bg-warn-bg text-warn border-warn/30",
  danger: "bg-danger-bg text-danger border-danger/30",
};

export function Chip({ tone = "neutral", className = "", children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${TONE_CLASSES[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
