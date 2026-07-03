"use client";

import { Shield, ShieldAlert, ShieldX, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import type { RiskState } from "@/lib/types";

interface PropShieldProps {
  state: RiskState;
  size?: "sm" | "md" | "lg";
  label?: string;
  detail?: string;
}

const STATE_CONFIG: Record<
  RiskState,
  {
    color: string;
    label: string;
    Icon: typeof Shield;
    pulse?: boolean;
    bg: string;
  }
> = {
  SAFE: {
    color: "#00ff88",
    label: "PROTECTED",
    Icon: ShieldCheck,
    bg: "rgba(0, 255, 136, 0.08)",
  },
  WARNING: {
    color: "#ffc107",
    label: "WARNING",
    Icon: Shield,
    bg: "rgba(255, 193, 7, 0.08)",
  },
  DANGER: {
    color: "#ff3b30",
    label: "DANGER",
    Icon: ShieldAlert,
    pulse: true,
    bg: "rgba(255, 59, 48, 0.08)",
  },
  VIOLATED: {
    color: "#ff3b30",
    label: "VIOLATED",
    Icon: ShieldX,
    pulse: true,
    bg: "rgba(255, 59, 48, 0.15)",
  },
};

export function PropShield({
  state,
  size = "md",
  label,
  detail,
}: PropShieldProps) {
  const config = STATE_CONFIG[state];
  const Icon = config.Icon;
  const sizeMap = {
    sm: { icon: 16, text: "text-xs", pad: "p-2" },
    md: { icon: 28, text: "text-sm", pad: "p-4" },
    lg: { icon: 44, text: "text-base", pad: "p-6" },
  };
  const s = sizeMap[size];

  return (
    <div
      className="relative flex flex-col items-center justify-center rounded-lg border"
      style={{
        borderColor: `${config.color}44`,
        background: config.bg,
        backdropFilter: "blur(8px)",
      }}
    >
      <motion.div
        animate={
          config.pulse
            ? { scale: [1, 1.06, 1], opacity: [1, 0.85, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 1.6, repeat: config.pulse ? Infinity : 0 }}
        style={{
          filter: `drop-shadow(0 0 12px ${config.color}aa)`,
        }}
      >
        <Icon size={s.icon} color={config.color} strokeWidth={1.5} />
      </motion.div>
      <div
        className={`mt-2 font-mono font-bold uppercase tracking-wider ${s.text}`}
        style={{ color: config.color }}
      >
        {label ?? config.label}
      </div>
      {detail && (
        <div className="mt-1 max-w-[180px] text-center text-[11px] font-mono text-muted-foreground">
          {detail}
        </div>
      )}
    </div>
  );
}
