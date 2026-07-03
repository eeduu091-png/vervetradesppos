"use client";

import {
  Brain,
  Sunrise,
  Sunset,
  Sparkles,
  AlertTriangle,
  Award,
  Target,
  CheckCircle2,
  XCircle,
  ShieldAlert,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  AI_INSIGHTS,
  COACHING_BRIEFINGS,
} from "@/lib/mock-data";

export function CoachView() {
  const morning = COACHING_BRIEFINGS.find((b) => b.period === "MORNING")!;
  const evening = COACHING_BRIEFINGS.find((b) => b.period === "EVENING")!;

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 scroll-technical">
      {/* Header */}
      <div>
        <h2 className="font-mono text-lg font-bold text-foreground">
          AI Trading Coach
        </h2>
        <p className="font-mono text-[11px] text-muted-foreground">
          Behavioral analysis · Pattern detection · Execution briefings
        </p>
      </div>

      {/* Constraint Banner */}
      <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/5 p-3">
        <ShieldAlert size={16} color="#ffc107" className="mt-0.5 shrink-0" />
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-warning">
            AI Constraint · Read Only
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-foreground/80">
            The AI Coach analyzes execution and behavior only. It will never generate
            trade signals, entries, exits, or financial advice. All recommendations are
            behavioral adjustments grounded in your historical trade data.
          </div>
        </div>
      </div>

      {/* Daily Briefings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <BriefingCard briefing={morning} />
        <BriefingCard briefing={evening} />
      </div>

      {/* AI Insights */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <Brain size={12} color="#00e5ff" />
            Detected Patterns & Insights
          </span>
          <span className="font-mono text-[10px] text-primary">
            {AI_INSIGHTS.length} active · Updated 2m ago
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {AI_INSIGHTS.map((insight, idx) => (
            <InsightCard key={insight.id} insight={insight} index={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}

function BriefingCard({
  briefing,
}: {
  briefing: (typeof COACHING_BRIEFINGS)[number];
}) {
  const isMorning = briefing.period === "MORNING";
  const Icon = isMorning ? Sunrise : Sunset;
  const accentColor = isMorning ? "#00e5ff" : "#a78bfa";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg border border-border bg-card p-4 glow-border"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon size={16} color={accentColor} />
          <span
            className="font-mono text-xs font-bold uppercase tracking-wider"
            style={{ color: accentColor }}
          >
            {briefing.period} Briefing
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">
            · {briefing.date}
          </span>
        </div>
        <Sparkles size={12} color={accentColor} />
      </div>

      <div className="font-mono text-sm font-bold text-foreground">
        {briefing.headline}
      </div>
      <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-foreground/80">
        {briefing.summary}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div>
          <div className="mb-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-success">
            <CheckCircle2 size={9} />
            Key Wins
          </div>
          <ul className="space-y-0.5">
            {briefing.keyWins.map((w, i) => (
              <li
                key={i}
                className="rounded border border-success/15 bg-success/5 px-1.5 py-1 font-mono text-[10px] text-foreground/85"
              >
                + {w}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-destructive">
            <XCircle size={9} />
            Key Failures
          </div>
          <ul className="space-y-0.5">
            {briefing.keyFailures.map((w, i) => (
              <li
                key={i}
                className="rounded border border-destructive/15 bg-destructive/5 px-1.5 py-1 font-mono text-[10px] text-foreground/85"
              >
                − {w}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-primary">
          <Target size={9} />
          Adjustments for next session
        </div>
        <ul className="space-y-0.5">
          {briefing.adjustments.map((a, i) => (
            <li
              key={i}
              className="flex items-start gap-1.5 font-mono text-[10px] text-foreground/85"
            >
              <span className="mt-0.5 text-primary">→</span>
              {a}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 border-t border-border pt-2 font-mono text-[9px] italic text-muted-foreground">
        {briefing.forbiddenAdvice}
      </div>
    </motion.div>
  );
}

function InsightCard({
  insight,
  index,
}: {
  insight: (typeof AI_INSIGHTS)[number];
  index: number;
}) {
  const config = {
    PATTERN: { color: "#ffc107", Icon: AlertTriangle, label: "PATTERN" },
    STRENGTH: { color: "#00ff88", Icon: Award, label: "STRENGTH" },
    WEAKNESS: { color: "#ff3b30", Icon: XCircle, label: "WEAKNESS" },
    RECOMMENDATION: { color: "#00e5ff", Icon: Target, label: "ACTION" },
  }[insight.type];
  const Icon = config.Icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="rounded-lg border border-border bg-card p-3"
      style={{ borderLeftColor: config.color, borderLeftWidth: 3 }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Icon size={12} color={config.color} />
          <span
            className="font-mono text-[9px] font-bold uppercase tracking-wider"
            style={{ color: config.color }}
          >
            {config.label}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="font-mono text-[9px] text-muted-foreground">
            confidence
          </span>
          <span
            className="font-mono text-[10px] font-bold"
            style={{ color: config.color }}
          >
            {(insight.confidence * 100).toFixed(0)}%
          </span>
        </div>
      </div>
      <div className="mt-1.5 font-mono text-xs font-bold text-foreground">
        {insight.title}
      </div>
      <p className="mt-1 font-mono text-[10px] leading-relaxed text-foreground/80">
        {insight.description}
      </p>
      <div className="mt-2 rounded border border-border bg-background/40 px-1.5 py-1 font-mono text-[9px] text-muted-foreground">
        <span className="text-muted-foreground/70">evidence: </span>
        {insight.evidence}
      </div>
    </motion.div>
  );
}
