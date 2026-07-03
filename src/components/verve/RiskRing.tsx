"use client";

import { motion } from "framer-motion";

interface RiskRingProps {
  /** 0-100, percentage of limit consumed */
  pct: number;
  size?: number;
  thickness?: number;
  label?: string;
  sublabel?: string;
  showNumeric?: boolean;
}

const STATE_COLORS = {
  safe: "#00ff88",
  warning: "#ffc107",
  danger: "#ff3b30",
  violated: "#ff3b30",
};

function stateForPct(pct: number): keyof typeof STATE_COLORS {
  if (pct >= 100) return "violated";
  if (pct >= 80) return "danger";
  if (pct >= 50) return "warning";
  return "safe";
}

export function RiskRing({
  pct,
  size = 120,
  thickness = 8,
  label,
  sublabel,
  showNumeric = true,
}: RiskRingProps) {
  const clamped = Math.min(100, Math.max(0, pct));
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const state = stateForPct(clamped);
  const color = STATE_COLORS[state];

  return (
    <div className="relative inline-flex flex-col items-center justify-center">
      <svg width={size} height={size} className="rotate-[-90deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#1f1f1f"
          strokeWidth={thickness}
          fill="none"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={thickness}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{
            filter: `drop-shadow(0 0 6px ${color}88)`,
          }}
        />
      </svg>
      {showNumeric && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-mono text-2xl font-bold"
            style={{ color, textShadow: `0 0 8px ${color}66` }}
          >
            {Math.round(clamped)}%
          </span>
          {label && (
            <span className="mt-0.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              {label}
            </span>
          )}
          {sublabel && (
            <span className="text-[9px] font-mono text-muted-foreground/70">
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
