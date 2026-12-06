import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className = "", children, ...props }: CardProps) {
  return (
    <div
      className={`rounded-xl border border-border/90 bg-surface/90 p-4 shadow-lg shadow-slate-950/30 backdrop-blur-sm sm:p-5 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
