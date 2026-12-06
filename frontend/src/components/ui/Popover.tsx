"use client";

import { useRef, type ReactNode } from "react";
import { useAccessibleOverlay } from "./overlay";

export interface PopoverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function Popover({ open, onClose, title, children }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  useAccessibleOverlay(open, ref, onClose);

  if (!open) return null;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      className="z-30 mt-2 w-80 rounded-xl border border-border bg-surface p-4 shadow-lg focus:outline-none"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-fg">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-sm font-semibold text-fg-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          ✕
        </button>
      </div>
      <div className="text-sm text-fg-muted">{children}</div>
    </div>
  );
}
