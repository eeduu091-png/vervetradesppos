"use client";

import { motion } from "framer-motion";
import { Activity } from "lucide-react";

interface HealthScoreProps {
  score: number;
  size?: number;
}

function scoreColor(score: number): { color: string; label: string } {
  if (score >= 80) return { color: "#00ff88", label: "EXCELLENT" };
  if (score >= 65) return { color: "#00e5ff", label: "HEALTHY" };
  if (score >= 45) return { color: "#ffc107", label: "AT RISK" };
  if (score >= 25) return { color: "#ff7a45", label: "DEGRADED" };
  return { color: "#ff3b30", label: "CRITICAL" };
}

export function HealthScore({ score, size = 160 }: HealthScoreProps) {
  const { color, label } = scoreColor(score);
  const radius = size / 2 - 14;
  const innerRadius = radius - 14;
  const ticks = Array.from({ length: 40 }, (_, i) => i);
  const innerCircumference = 2 * Math.PI * innerRadius;
  const innerOffset = innerCircumference - (score / 100) * innerCircumference;

  return (
    <div className="relative inline-flex flex-col items-center">
      <svg width={size} height={size} className="rotate-[-90deg]">
        {/* Tick marks */}
        {ticks.map((i) => {
          const angle = (i / ticks.length) * 2 * Math.PI;
          const inner = radius + 4;
          const outer = radius + 8;
          const x1 = size / 2 + inner * Math.cos(angle);
          const y1 = size / 2 + inner * Math.sin(angle);
          const x2 = size / 2 + outer * Math.cos(angle);
          const y2 = size / 2 + outer * Math.sin(angle);
          const isActive = (i / ticks.length) * 100 <= score;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isActive ? color : "#1f1f1f"}
              strokeWidth={1.5}
              strokeLinecap="round"
              style={isActive ? { filter: `drop-shadow(0 0 2px ${color}66)` } : undefined}
            />
          );
        })}
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={innerRadius}
          stroke="#1f1f1f"
          strokeWidth={6}
          fill="none"
        />
        {/* Progress */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={innerRadius}
          stroke={color}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={innerCircumference}
          initial={{ strokeDashoffset: innerCircumference }}
          animate={{ strokeDashoffset: innerOffset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{ filter: `drop-shadow(0 0 8px ${color}aa)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex items-center gap-1">
          <Activity size={12} color={color} />
          <span className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground">
            Health
          </span>
        </div>
        <motion.span
          className="font-mono text-4xl font-bold"
          style={{ color, textShadow: `0 0 12px ${color}66` }}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          {score}
        </motion.span>
        <span
          className="text-[10px] font-mono font-semibold uppercase tracking-widest"
          style={{ color }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
