"use client";

import {
  TrendingUp,
  TrendingDown,
  Target,
  CalendarDays,
  Layers,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  CheckCircle2,
  Info,
  Zap,
  Activity as ActivityIcon,
  Inbox,
} from "lucide-react";
import { motion } from "framer-motion";
import { HealthScore } from "../HealthScore";
import { PropShield } from "../PropShield";
import { RiskRing } from "../RiskRing";
import { DecisionBanner } from "../DecisionBanner";
import { Sparkline } from "../Sparkline";
import type {
  MT5Account,
  RuleEvaluation,
  ActivityEvent,
  RiskState,
} from "@/lib/types";

interface DashboardViewProps {
  account: MT5Account;
  ruleEvals: RuleEvaluation[];
  healthScore: number;
  overallState: RiskState;
  activity: ActivityEvent[];
  tradingDaysCompleted: number;
  passProbability: number;
}

export function DashboardView({
  account,
  ruleEvals,
  healthScore,
  overallState,
  activity,
  tradingDaysCompleted,
  passProbability,
}: DashboardViewProps) {
  const dailyLossEval = ruleEvals.find((e) => e.ruleId === "dd-0");
  const maxLossEval = ruleEvals.find((e) => e.ruleId === "dd-1");
  const targetEval = ruleEvals.find((e) => e.ruleId === "target");
  const daysEval = ruleEvals.find((e) => e.ruleId === "days");
  const consistencyEval = ruleEvals.find((e) => e.ruleId === "consistency");

  // Build a minimal equity sparkline from the account's current equity.
  // In production this would come from historical ticks streamed by the external MT5 worker.
  // For a freshly-linked account with no history yet, we show a flat line at the starting balance.
  const hasRealEquityHistory = account.equity !== account.startingBalance;
  const equitySparkData = hasRealEquityHistory
    ? [account.startingBalance, account.balance, account.equity]
    : [account.startingBalance, account.startingBalance, account.startingBalance];
  const plColor = account.floatingPL >= 0 ? "#00ff88" : "#ff3b30";
  const hasActivity = activity.length > 0;
  const hasOpenPositions = account.openPositions > 0;

  // Top decision banner
  const decisionTitle =
    overallState === "VIOLATED"
      ? "RULE VIOLATED — TRADING HALTED"
      : overallState === "DANGER"
      ? "DAILY RISK: DANGER"
      : overallState === "WARNING"
      ? "DAILY RISK: WARNING"
      : "ALL SYSTEMS NOMINAL";

  const decisionMsg =
    overallState === "VIOLATED"
      ? "A prop firm rule has been breached. Trading is disabled on this account until reset."
      : overallState === "DANGER"
      ? `$${dailyLossEval?.remaining.toFixed(0)} remaining before daily loss limit breach. Reduce size immediately.`
      : overallState === "WARNING"
      ? `Risk engine flagged elevated exposure. ${dailyLossEval?.remaining.toFixed(0)} of daily risk budget remaining.`
      : `All rules within safe parameters. Continue with planned risk per trade.`;

  const decisionAction =
    overallState === "VIOLATED"
      ? "Contact support for account reset"
      : overallState === "DANGER"
      ? "Cut position size by 50%"
      : overallState === "WARNING"
      ? "No new entries for 30 min"
      : "Maintain current pace";

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 scroll-technical">
      {/* Row 1: Hero status — Health, Shield, Decision Banner */}
      <div className="grid grid-cols-12 gap-3">
        {/* Health Score */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="col-span-12 md:col-span-3 flex flex-col items-center justify-center rounded-lg border border-border bg-card p-4 glow-border"
        >
          <HealthScore score={healthScore} size={140} />
          <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Composite Score
          </div>
        </motion.div>

        {/* Prop Shield + risk rings */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="col-span-12 md:col-span-5 rounded-lg border border-border bg-card p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Risk Shield · Real-Time Evaluation
            </span>
            <span className="font-mono text-[10px] text-primary/80">
              ACC-{account.login}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div className="col-span-1 flex flex-col items-center justify-center">
              <PropShield
                state={overallState}
                size="md"
                detail={`${ruleEvals.filter((e) => e.state === "SAFE").length}/${ruleEvals.length} rules`}
              />
            </div>
            <div className="col-span-3 grid grid-cols-3 gap-2">
              <div className="flex flex-col items-center rounded-md border border-border bg-background/40 p-2">
                <RiskRing
                  pct={dailyLossEval?.pctConsumed ?? 0}
                  size={72}
                  thickness={6}
                  showNumeric
                />
                <span className="mt-1 text-center font-mono text-[9px] uppercase tracking-wide text-muted-foreground">
                  Daily Loss
                </span>
              </div>
              <div className="flex flex-col items-center rounded-md border border-border bg-background/40 p-2">
                <RiskRing
                  pct={maxLossEval?.pctConsumed ?? 0}
                  size={72}
                  thickness={6}
                  showNumeric
                />
                <span className="mt-1 text-center font-mono text-[9px] uppercase tracking-wide text-muted-foreground">
                  Max Loss
                </span>
              </div>
              <div className="flex flex-col items-center rounded-md border border-border bg-background/40 p-2">
                <RiskRing
                  pct={consistencyEval?.pctConsumed ?? 0}
                  size={72}
                  thickness={6}
                  showNumeric
                />
                <span className="mt-1 text-center font-mono text-[9px] uppercase tracking-wide text-muted-foreground">
                  Consistency
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Decision Banner */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="col-span-12 md:col-span-4 flex flex-col gap-2"
        >
          <DecisionBanner
            state={overallState}
            title={decisionTitle}
            message={decisionMsg}
            action={decisionAction}
          />
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Floating P/L
                </span>
                {account.floatingPL >= 0 ? (
                  <ArrowUpRight size={12} color="#00ff88" />
                ) : (
                  <ArrowDownRight size={12} color="#ff3b30" />
                )}
              </div>
              <div
                className="mt-1 font-mono text-xl font-bold"
                style={{ color: plColor }}
              >
                {account.floatingPL >= 0 ? "+" : ""}
                {account.floatingPL.toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                })}
              </div>
              <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                {account.openPositions} open positions
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Margin Used
                </span>
                <Layers size={12} className="text-muted-foreground" />
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-foreground">
                {account.margin.toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                })}
              </div>
              <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                Level: {account.marginLevel.toFixed(1)}%
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Row 2: Challenge Progress + Equity Curve + Live Exposure */}
      <div className="grid grid-cols-12 gap-3">
        {/* Challenge Progress */}
        <div className="col-span-12 md:col-span-4 rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Challenge Progress
            </span>
            <span className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-primary">
              {account.phase.replace("_", " ")}
            </span>
          </div>

          <ProgressBar
            label="Profit Target"
            icon={<Target size={12} color="#00e5ff" />}
            pct={targetEval?.pctConsumed ?? 0}
            value={`$${(targetEval?.current ?? 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
            remaining={`$${(targetEval?.remaining ?? 0).toLocaleString("en-US", { maximumFractionDigits: 0 })} left`}
            color="#00e5ff"
          />
          <ProgressBar
            label="Trading Days"
            icon={<CalendarDays size={12} color="#00ff88" />}
            pct={daysEval?.pctConsumed ?? 0}
            value={`${tradingDaysCompleted} / ${daysEval?.limit}`}
            remaining={`${daysEval?.remaining} more required`}
            color="#00ff88"
          />
          <ProgressBar
            label="Pass Probability"
            icon={<Zap size={12} color="#a78bfa" />}
            pct={passProbability}
            value={`${passProbability}%`}
            remaining="based on current trajectory"
            color="#a78bfa"
          />
        </div>

        {/* Equity Curve */}
        <div className="col-span-12 md:col-span-5 rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Equity Curve
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-muted-foreground">
                Current
              </span>
              <span className="font-mono text-xs font-bold text-primary">
                ${account.equity.toLocaleString("en-US", { maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
          <div className="h-32 w-full">
            {hasRealEquityHistory ? (
              <Sparkline
                data={equitySparkData}
                width={420}
                height={120}
                color="#00e5ff"
                fill
                strokeWidth={2}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1.5 text-center">
                <ActivityIcon size={20} className="text-muted-foreground/60" />
                <div className="font-mono text-[10px] text-muted-foreground">
                  No equity history yet
                </div>
                <div className="font-mono text-[9px] text-muted-foreground/70">
                  Chart populates as the MT5 worker streams ticks
                </div>
              </div>
            )}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-border pt-2">
            <Stat
              label="Balance"
              value={`$${account.balance.toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
            />
            <Stat
              label="Equity"
              value={`$${account.equity.toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
            />
            <Stat
              label="Free Margin"
              value={`$${account.freeMargin.toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
            />
          </div>
        </div>

        {/* Live Exposure */}
        <div className="col-span-12 md:col-span-3 rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Live Exposure
            </span>
            <ActivityIcon
              size={12}
              color={hasOpenPositions ? "#00ff88" : "#6b7280"}
              className={hasOpenPositions ? "blink-soft" : ""}
            />
          </div>
          {hasOpenPositions ? (
            <>
              <div className="space-y-2.5">
                <ExposureBar
                  symbol="—"
                  direction="BUY"
                  volume={0}
                  pl={account.floatingPL}
                />
              </div>
              <div className="mt-3 border-t border-border pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Floating P/L
                  </span>
                  <span
                    className="font-mono text-[10px] font-bold"
                    style={{ color: plColor }}
                  >
                    {account.floatingPL >= 0 ? "+" : ""}
                    {account.floatingPL.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {account.openPositions} open position{account.openPositions === 1 ? "" : "s"}
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-32 flex-col items-center justify-center gap-1.5 text-center">
              <Inbox size={20} className="text-muted-foreground/60" />
              <div className="font-mono text-[10px] text-muted-foreground">
                No open positions
              </div>
              <div className="font-mono text-[9px] text-muted-foreground/70">
                Flat exposure — full margin available
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Activity Feed + Rule Violations Table */}
      <div className="grid grid-cols-12 gap-3">
        {/* Activity Feed */}
        <div className="col-span-12 md:col-span-7 rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Activity Feed · Live
            </span>
            <span className="flex items-center gap-1 font-mono text-[10px] text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success pulse-dot" />
              STREAMING
            </span>
          </div>
          <div className="max-h-72 space-y-1 overflow-y-auto scroll-technical">
            {hasActivity ? (
              activity.map((evt, idx) => (
                <ActivityRow key={evt.id} event={evt} index={idx} />
              ))
            ) : (
              <div className="flex h-40 flex-col items-center justify-center gap-2 text-center">
                <Inbox size={24} className="text-muted-foreground/60" />
                <div className="font-mono text-[11px] text-muted-foreground">
                  No activity yet
                </div>
                <div className="font-mono text-[10px] text-muted-foreground/70">
                  Trade executions, rule warnings, and system events will appear here in real-time
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rule Status Matrix */}
        <div className="col-span-12 md:col-span-5 rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Rule Status Matrix
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {ruleEvals.length > 0
                ? `${ruleEvals.filter((e) => e.state === "SAFE").length} safe / ${ruleEvals.length} total`
                : "No rules configured"}
            </span>
          </div>
          <div className="space-y-1.5">
            {ruleEvals.length > 0 ? (
              ruleEvals.map((e) => (
                <RuleStatusRow key={e.ruleId} eval_={e} />
              ))
            ) : (
              <div className="flex h-32 flex-col items-center justify-center gap-2 text-center">
                <Target size={20} className="text-muted-foreground/60" />
                <div className="font-mono text-[11px] text-muted-foreground">
                  No rule profile attached
                </div>
                <div className="font-mono text-[10px] text-muted-foreground/70">
                  Visit the Rule Engine to attach a rule profile to this account
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProgressBar({
  label,
  icon,
  pct,
  value,
  remaining,
  color,
}: {
  label: string;
  icon: React.ReactNode;
  pct: number;
  value: string;
  remaining: string;
  color: string;
}) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-foreground">
          {icon}
          {label}
        </span>
        <span className="font-mono text-xs font-bold" style={{ color }}>
          {value}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
        <motion.div
          className="h-full rounded-full"
          style={{
            backgroundColor: color,
            boxShadow: `0 0 6px ${color}88`,
          }}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, pct)}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>
      <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
        {remaining}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="font-mono text-xs font-semibold text-foreground">{value}</div>
    </div>
  );
}

function ExposureBar({
  symbol,
  direction,
  volume,
  pl,
}: {
  symbol: string;
  direction: "BUY" | "SELL";
  volume: number;
  pl: number;
}) {
  const plColor = pl >= 0 ? "#00ff88" : "#ff3b30";
  return (
    <div className="flex items-center justify-between rounded border border-border bg-background/40 px-2 py-1.5">
      <div className="flex items-center gap-2">
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
            direction === "BUY"
              ? "bg-success/10 text-success"
              : "bg-destructive/10 text-destructive"
          }`}
        >
          {direction}
        </span>
        <span className="font-mono text-xs font-semibold text-foreground">
          {symbol}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">
          {volume.toFixed(2)} lot
        </span>
      </div>
      <span className="font-mono text-xs font-bold" style={{ color: plColor }}>
        {pl >= 0 ? "+" : ""}
        {pl.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 1 })}
      </span>
    </div>
  );
}

function ActivityRow({
  event,
  index,
}: {
  event: ActivityEvent;
  index: number;
}) {
  const icons = {
    TRADE_OPEN: <TrendingUp size={11} className="text-primary" />,
    TRADE_CLOSE:
      event.severity === "success" ? (
        <CheckCircle2 size={11} color="#00ff88" />
      ) : (
        <TrendingDown size={11} color="#ff3b30" />
      ),
    RULE_WARNING: <AlertCircle size={11} color="#ffc107" />,
    RULE_VIOLATION: <AlertCircle size={11} color="#ff3b30" />,
    SYSTEM: <Info size={11} className="text-muted-foreground" />,
    SYNC: <ActivityIcon size={11} className="text-primary" />,
  };
  const time = new Date(event.timestamp).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "UTC",
  });
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.02 }}
      className="flex items-center gap-2 rounded px-2 py-1.5 row-hover slide-in"
    >
      <span className="font-mono text-[10px] text-muted-foreground">{time}</span>
      <span className="shrink-0">{icons[event.type]}</span>
      <span className="flex-1 truncate font-mono text-[11px] text-foreground/90">
        {event.message}
      </span>
    </motion.div>
  );
}

function RuleStatusRow({ eval_ }: { eval_: RuleEvaluation }) {
  const stateColor =
    eval_.state === "SAFE"
      ? "#00ff88"
      : eval_.state === "WARNING"
      ? "#ffc107"
      : eval_.state === "DANGER"
      ? "#ff7a45"
      : "#ff3b30";
  return (
    <div
      className="flex items-center justify-between rounded border border-border bg-background/40 px-2 py-1.5"
      style={{ borderLeftColor: stateColor, borderLeftWidth: 2 }}
    >
      <div className="min-w-0 flex-1">
        <div className="truncate font-mono text-[11px] text-foreground">
          {eval_.ruleLabel}
        </div>
        <div className="font-mono text-[9px] text-muted-foreground">
          {eval_.recommendation}
        </div>
      </div>
      <div className="ml-2 flex flex-col items-end">
        <span
          className="font-mono text-[10px] font-bold uppercase"
          style={{ color: stateColor }}
        >
          {eval_.state}
        </span>
        <span className="font-mono text-[9px] text-muted-foreground">
          {eval_.pctConsumed.toFixed(0)}% used
        </span>
      </div>
    </div>
  );
}
