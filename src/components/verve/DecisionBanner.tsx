"use client";

import { AlertTriangle, ShieldCheck, ShieldX, ShieldAlert } from "lucide-react";
import type { RiskState } from "@/lib/types";

interface DecisionBannerProps {
  state: RiskState;
  title: string;
  message: string;
  action?: string;
}

const CONFIG: Record<
  RiskState,
  {
    bg: string;
    border: string;
    Icon: typeof AlertTriangle;
    iconColor: string;
    titleColor: string;
  }
> = {
  SAFE: {
    bg: "rgba(0, 255, 136, 0.06)",
    border: "rgba(0, 255, 136, 0.25)",
    Icon: ShieldCheck,
    iconColor: "#00ff88",
    titleColor: "#00ff88",
  },
  WARNING: {
    bg: "rgba(255, 193, 7, 0.06)",
    border: "rgba(255, 193, 7, 0.25)",
    Icon: ShieldAlert,
    iconColor: "#ffc107",
    titleColor: "#ffc107",
  },
  DANGER: {
    bg: "rgba(255, 59, 48, 0.08)",
    border: "rgba(255, 59, 48, 0.35)",
    Icon: AlertTriangle,
    iconColor: "#ff3b30",
    titleColor: "#ff3b30",
  },
  VIOLATED: {
    bg: "rgba(255, 59, 48, 0.12)",
    border: "rgba(255, 59, 48, 0.5)",
    Icon: ShieldX,
    iconColor: "#ff3b30",
    titleColor: "#ff3b30",
  },
};

export function DecisionBanner({
  state,
  title,
  message,
  action,
}: DecisionBannerProps) {
  const c = CONFIG[state];
  const Icon = c.Icon;
  return (
    <div
      className="relative flex items-start gap-3 rounded-lg border p-3"
      style={{
        background: c.bg,
        borderColor: c.border,
        backdropFilter: "blur(8px)",
      }}
    >
      <Icon
        size={20}
        color={c.iconColor}
        strokeWidth={2}
        className="mt-0.5 shrink-0"
        style={{ filter: `drop-shadow(0 0 4px ${c.iconColor}66)` }}
      />
      <div className="min-w-0 flex-1">
        <div
          className="font-mono text-xs font-bold uppercase tracking-wider"
          style={{ color: c.titleColor }}
        >
          {title}
        </div>
        <div className="mt-0.5 text-sm text-foreground/90">{message}</div>
        {action && (
          <div className="mt-1 text-xs font-medium text-muted-foreground">
            → {action}
          </div>
        )}
      </div>
    </div>
  );
}
