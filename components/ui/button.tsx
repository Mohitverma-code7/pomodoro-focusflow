"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const variants = {
  default:
    "bg-[color:var(--surface-strong)] text-[color:var(--foreground)] border-[color:var(--border-color)] hover:brightness-105 shadow-[0_12px_30px_rgba(15,23,42,0.18)]",
  secondary:
    "bg-[color:var(--surface-soft)] text-[color:var(--foreground)] border-[color:var(--border-color)] hover:brightness-105",
  ghost:
    "bg-transparent text-[color:var(--foreground)] border-transparent hover:bg-[color:var(--surface)] hover:text-[color:var(--foreground)]",
  destructive:
    "bg-rose-500/20 text-rose-100 border-rose-400/30 hover:bg-rose-500/30",
  outline:
    "bg-transparent text-[color:var(--foreground)] border-[color:var(--border-color)] hover:bg-[color:var(--surface)] hover:border-[color:var(--border-color)]",
  accent:
    "bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 border-transparent hover:brightness-110",
} as const;

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: "sm" | "md" | "lg" | "icon";
};

export function Button({
  className,
  variant = "default",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-2xl border font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        size === "sm" && "h-9 px-3 text-sm",
        size === "md" && "h-11 px-4 text-sm",
        size === "lg" && "h-12 px-5 text-sm",
        size === "icon" && "h-10 w-10",
        className,
      )}
      {...props}
    />
  );
}
