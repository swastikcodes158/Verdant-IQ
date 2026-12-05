import type { ReactNode } from "react";

export type PillTone = "green" | "blue" | "amber" | "red" | "neutral";

export function StatusPill({
  children,
  tone = "green",
}: {
  children: ReactNode;
  tone?: PillTone;
}) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}
