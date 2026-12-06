export interface SkeletonProps {
  className?: string;
  label?: string;
}

export function Skeleton({ className = "h-4 w-full", label }: SkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label={label ?? "Loading"}
      className={`animate-pulse rounded-md bg-surface-muted ${className}`}
    />
  );
}
