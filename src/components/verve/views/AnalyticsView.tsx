"use client";

import {
  TrendingUp,
  TrendingDown,
  Target,
  Activity,
  Award,
  AlertOctagon,
  Dna,
  Flame,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from "recharts";
import { motion } from "framer-motion";
import {
  PERFORMANCE_METRICS,
  SEGMENT_BY_SYMBOL,
  SEGMENT_BY_SESSION,
  SEGMENT_BY_DAY,
  TRADING_DNA,
} from "@/lib/mock-data";
import { Sparkline } from "../Sparkline";

export function AnalyticsView() {
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 scroll-technical">
      {/* Header */}
      <div>
        <h2 className="font-mono text-lg font-bold text-foreground">
          Analytics & Trading DNA
        </h2>
        <p className="font-mono text-[11px] text-muted-foreground">
          Performance across {PERFORMANCE_METRICS.totalTrades} trades · Last 60 sessions
        </p>
      </div>

      {/* Top metrics grid */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
        <Metric label="Win Rate" value={`${PERFORMANCE_METRICS.winRate}%`} color="#00e5ff" />
        <Metric label="Profit Factor" value={PERFORMANCE_METRICS.profitFactor.toFixed(2)} color="#00ff88" />
        <Metric label="Expectancy" value={`+${PERFORMANCE_METRICS.expectancy.toFixed(2)}R`} color="#00ff88" />
        <Metric label="Sharpe" value={PERFORMANCE_METRICS.sharpe.toFixed(2)} color="#00e5ff" />
        <Metric label="Sortino" value={PERFORMANCE_METRICS.sortino.toFixed(2)} color="#00e5ff" />
        <Metric label="Max DD" value={`${PERFORMANCE_METRICS.maxDrawdown}%`} color="#ff3b30" />
      </div>

      {/* Trading DNA Archetype (Hero) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg border border-primary/30 bg-gradient-to-br from-primary/5 to-card p-4"
      >
        <div className="flex flex-col md:flex-row gap-4">
          {/* Archetype identity */}
          <div className="flex flex-col items-start md:w-1/3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-primary">
              <Dna size={12} />
              Trading DNA · Archetype
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-primary glow-cyan">
              {TRADING_DNA.archetype}
            </div>
            <p className="mt-2 font-mono text-[11px] leading-relaxed text-foreground/80">
              {TRADING_DNA.archetypeDescription}
            </p>
            <div className="mt-3 w-full">
              <Sparkline data={PERFORMANCE_METRICS.winRate ? [42, 48, 51, 54, 52, 56, 58, 54.2] : []} width={240} height={50} color="#00e5ff" />
            </div>
          </div>

          {/* DNA scores */}
          <div className="md:w-1/3">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Behavioral Scores
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  innerRadius="35%"
                  outerRadius="100%"
                  data={[
                    { name: "Discipline", value: TRADING_DNA.disciplineScore, fill: "#00e5ff" },
                    { name: "Consistency", value: TRADING_DNA.consistencyScore, fill: "#00ff88" },
                    { name: "Risk Mgmt", value: TRADING_DNA.riskManagementScore, fill: "#ffc107" },
                  ]}
                  startAngle={90}
                  endAngle={-270}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                  <RadialBar background={{ fill: "#1f1f1f" }} dataKey="value" cornerRadius={4} />
                  <Tooltip
                    contentStyle={{
                      background: "#141414",
                      border: "1px solid #1f1f1f",
                      borderRadius: 4,
                      fontFamily: "var(--font-jetbrains-mono)",
                      fontSize: 11,
                    }}
                  />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <DnaScore label="Discipline" value={TRADING_DNA.disciplineScore} color="#00e5ff" />
              <DnaScore label="Consistency" value={TRADING_DNA.consistencyScore} color="#00ff88" />
              <DnaScore label="Risk Mgmt" value={TRADING_DNA.riskManagementScore} color="#ffc107" />
            </div>
          </div>

          {/* Edge setups vs weaknesses */}
          <div className="md:w-1/3 space-y-2">
            <div>
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-success">
                <Award size={11} />
                Highest-Edge Setups
              </div>
              <ul className="space-y-1">
                {TRADING_DNA.edgeSetups.map((s, i) => (
                  <li key={i} className="rounded border border-success/20 bg-success/5 px-2 py-1 font-mono text-[10px] text-foreground/90">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-destructive">
                <AlertOctagon size={11} />
                Statistical Weaknesses
              </div>
              <ul className="space-y-1">
                {TRADING_DNA.weaknesses.map((s, i) => (
                  <li key={i} className="rounded border border-destructive/20 bg-destructive/5 px-2 py-1 font-mono text-[10px] text-foreground/90">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Segmentation charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <SegmentChart
          title="By Symbol"
          icon={<BarChart3 size={12} color="#00e5ff" />}
          data={SEGMENT_BY_SYMBOL}
        />
        <SegmentChart
          title="By Session"
          icon={<Activity size={12} color="#00ff88" />}
          data={SEGMENT_BY_SESSION}
        />
        <SegmentChart
          title="By Day of Week"
          icon={<Target size={12} color="#ffc107" />}
          data={SEGMENT_BY_DAY}
        />
      </div>

      {/* Mistake Heatmap */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <Flame size={12} color="#ff3b30" />
            Mistake Heatmap · Behavioral Errors by Frequency × Impact
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">
            Last 60 sessions
          </span>
        </div>
        <MistakeHeatmap />
      </div>

      {/* Performance summary footer */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <SummaryItem label="Total Net P/L" value={`$${PERFORMANCE_METRICS.totalNetPL.toLocaleString()}`} color="#00ff88" icon={<TrendingUp size={12} />} />
        <SummaryItem label="Avg Win" value={`$${PERFORMANCE_METRICS.avgWin}`} color="#00ff88" icon={<TrendingUp size={12} />} />
        <SummaryItem label="Avg Loss" value={`$${PERFORMANCE_METRICS.avgLoss}`} color="#ff3b30" icon={<TrendingDown size={12} />} />
        <SummaryItem label="Longest Win Streak" value={`${PERFORMANCE_METRICS.largestWinStreak} trades`} color="#00e5ff" icon={<Activity size={12} />} />
      </div>
    </div>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 glow-border">
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-mono text-xl font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function DnaScore({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded border border-border bg-background/40 p-1.5 text-center">
      <div className="font-mono text-[8px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="font-mono text-sm font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function SegmentChart({
  title,
  icon,
  data,
}: {
  title: string;
  icon: React.ReactNode;
  data: Array<{ value: string; trades: number; winRate: number; netPL: number; expectancy: number }>;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {title}
      </div>
      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }}>
            <XAxis type="number" hide domain={["dataMin", "dataMax"]} />
            <YAxis
              type="category"
              dataKey="value"
              tick={{ fill: "#6b7280", fontSize: 10, fontFamily: "var(--font-jetbrains-mono)" }}
              axisLine={false}
              tickLine={false}
              width={60}
            />
            <Tooltip
              cursor={{ fill: "rgba(0, 229, 255, 0.05)" }}
              contentStyle={{
                background: "#141414",
                border: "1px solid #1f1f1f",
                borderRadius: 4,
                fontFamily: "var(--font-jetbrains-mono)",
                fontSize: 10,
              }}
              formatter={(value: number, name: string) => {
                if (name === "netPL") return [`$${value}`, "Net P/L"];
                if (name === "winRate") return [`${value}%`, "Win Rate"];
                return [value, name];
              }}
            />
            <Bar dataKey="netPL" radius={[0, 2, 2, 0]}>
              {data.map((entry, idx) => (
                <Cell
                  key={idx}
                  fill={entry.netPL >= 0 ? "#00e5ff" : "#ff3b30"}
                  fillOpacity={0.7}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 space-y-0.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center justify-between font-mono text-[9px]">
            <span className="text-muted-foreground">{d.value}</span>
            <span className="text-muted-foreground">
              {d.trades}t ·{" "}
              <span style={{ color: d.winRate >= 50 ? "#00ff88" : "#ff3b30" }}>
                {d.winRate}%
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MistakeHeatmap() {
  const mistakes = [
    { name: "FOMO Entry", freq: 18, impact: -840, sessions: ["Mon", "Wed", "Fri"] },
    { name: "Moved Stop Loss", freq: 12, impact: -1180, sessions: ["Tue", "Thu"] },
    { name: "Oversized Position", freq: 9, impact: -1480, sessions: ["Mon", "Fri"] },
    { name: "Early Exit", freq: 22, impact: -620, sessions: ["Wed"] },
    { name: "Revenge Trade", freq: 6, impact: -2240, sessions: ["Fri"] },
    { name: "Traded News", freq: 4, impact: -920, sessions: ["Wed"] },
    { name: "No Stop Loss", freq: 3, impact: -1680, sessions: ["Thu"] },
    { name: "Overtrading", freq: 14, impact: -740, sessions: ["Tue", "Fri"] },
  ];
  const maxImpact = Math.max(...mistakes.map((m) => Math.abs(m.impact)));
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {mistakes.map((m, i) => {
        const intensity = Math.abs(m.impact) / maxImpact;
        const bgColor = `rgba(255, 59, 48, ${0.1 + intensity * 0.4})`;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.04 }}
            className="rounded-md border border-border p-2.5"
            style={{ background: bgColor }}
          >
            <div className="font-mono text-[10px] font-bold text-foreground">
              {m.name}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-lg font-bold text-destructive glow-red">
                -${Math.abs(m.impact)}
              </span>
              <span className="font-mono text-[9px] text-muted-foreground">
                · {m.freq}x
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {m.sessions.map((s, j) => (
                <span
                  key={j}
                  className="rounded bg-background/40 px-1 font-mono text-[8px] text-muted-foreground"
                >
                  {s}
                </span>
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function SummaryItem({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: string;
  color: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span style={{ color }}>{icon}</span>
      </div>
      <div className="mt-1 font-mono text-base font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}
