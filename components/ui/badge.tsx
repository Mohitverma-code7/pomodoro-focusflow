import * as React from "react";
import { cn } from "@/lib/utils";

const badgeStyles = {
  neutral:
    "border-[color:var(--border-color)] bg-[color:var(--surface-strong)] text-[color:var(--foreground)]",
  high: "border-rose-400/25 bg-rose-500/12 text-rose-700 dark:text-rose-100",
  medium:
    "border-amber-400/25 bg-amber-500/12 text-amber-700 dark:text-amber-100",
  low: "border-emerald-400/25 bg-emerald-500/12 text-emerald-700 dark:text-emerald-100",
  success: "border-cyan-400/25 bg-cyan-500/12 text-cyan-700 dark:text-cyan-100",
  muted:
    "border-[color:var(--border-color)] bg-[color:var(--surface-soft)] text-[color:var(--muted-foreground)]",
} as const;

export function Badge({
  className,
  variant = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: keyof typeof badgeStyles;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]",
        badgeStyles[variant],
        className,
      )}
      {...props}
    />
  );
}
