/**
 * @file focus-stats-panel.tsx
 * @input Focus Protocol stats values and visual tone
 * @output Stats panel component for CTDP/RSIP pages
 * @pos App / Nextjs UI Component
 * @invariant Rendered stats values are non-negative numbers
 */
"use client";

import { cn } from "@acme/web";

import { cardVariants, m } from "~/app/_motion";

type FocusStatsTone = "amber" | "emerald";

type FocusStatsPanelProps = {
  maxStreak: number;
  destroyedTrees: number;
  tone?: FocusStatsTone;
};

const toneStyles: Record<FocusStatsTone, {
  border: string;
  background: string;
  heading: string;
  label: string;
  value: string;
}> = {
  amber: {
    border: "border-amber-300/20",
    background: "bg-slate-950/70",
    heading: "text-amber-200",
    label: "text-slate-400",
    value: "text-amber-100",
  },
  emerald: {
    border: "border-emerald-300/20",
    background: "bg-[#0c1513]/80",
    heading: "text-emerald-200",
    label: "text-emerald-200/80",
    value: "text-emerald-100",
  },
};

export function FocusStatsPanel({
  maxStreak,
  destroyedTrees,
  tone = "amber",
}: FocusStatsPanelProps) {
  const styles = toneStyles[tone];

  return (
    <m.div
      data-testid="stats-panel"
      variants={cardVariants}
      className={cn(
        "rounded-3xl border p-6 shadow-lg shadow-black/30 backdrop-blur",
        styles.border,
        styles.background,
      )}
    >
      <p
        className={cn(
          "text-xs uppercase tracking-[0.24em]",
          styles.heading,
        )}
      >
        Legacy stats
      </p>
      <div className={cn("mt-4 grid gap-3 text-sm", styles.label)}>
        <div className="flex items-center justify-between">
          <span>Max streak</span>
          <span
            data-testid="stats-max-streak"
            className={cn("text-lg font-semibold", styles.value)}
          >
            {maxStreak}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Destroyed policy trees</span>
          <span
            data-testid="stats-destroyed-count"
            className={cn("text-lg font-semibold", styles.value)}
          >
            {destroyedTrees}
          </span>
        </div>
      </div>
    </m.div>
  );
}
