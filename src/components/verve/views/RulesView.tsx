"use client";

import { useState } from "react";
import {
  Shield,
  ShieldCheck,
  AlertTriangle,
  Target,
  CalendarDays,
  Layers,
  TrendingUp,
  Plus,
  Copy,
  Edit,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { RiskRing } from "../RiskRing";
import { DecisionBanner } from "../DecisionBanner";
import { PROP_RULE_TEMPLATES } from "@/lib/mock-data";
import type { PropRuleSet, RuleEvaluation } from "@/lib/types";

interface RulesViewProps {
  ruleEvals: RuleEvaluation[];
  activeRuleSet: PropRuleSet;
}

export function RulesView({ ruleEvals, activeRuleSet }: RulesViewProps) {
  const [selectedTemplate, setSelectedTemplate] = useState(activeRuleSet.id);

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 scroll-technical">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-mono text-lg font-bold text-foreground">
            Prop Firm Rule Engine
          </h2>
          <p className="font-mono text-[11px] text-muted-foreground">
            Real-time evaluation against live MT5 account data ·{" "}
            {ruleEvals.length} active rules
          </p>
        </div>
        <Button
          className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
          variant="outline"
        >
          <Plus size={14} />
          Create Custom Rule Profile
        </Button>
      </div>

      {/* Template selector */}
      <div>
        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Prop Firm Templates
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {PROP_RULE_TEMPLATES.map((tpl) => (
            <TemplateCard
              key={tpl.id}
              template={tpl}
              selected={selectedTemplate === tpl.id}
              onSelect={() => setSelectedTemplate(tpl.id)}
            />
          ))}
        </div>
      </div>

      {/* Active rule evaluations */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Real-Time Rule Evaluation · acc-001
          </span>
          <span className="font-mono text-[10px] text-primary">
            Evaluated 0.4s ago
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {ruleEvals.map((e, idx) => (
            <RuleEvalCard key={e.ruleId} eval_={e} index={idx} />
          ))}
        </div>
      </div>

      {/* Rule Configuration Detail */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Active Rule Configuration · {activeRuleSet.name}
          </span>
          <Button size="sm" variant="ghost" className="font-mono text-[11px] text-muted-foreground">
            <Edit size={11} />
            Edit
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-foreground">
              <Shield size={12} color="#ff3b30" />
              Drawdown Rules
            </div>
            <div className="space-y-1.5">
              {activeRuleSet.drawdownRules.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded border border-border bg-background/40 px-2 py-1.5"
                >
                  <span className="font-mono text-[11px] text-foreground">
                    {r.type.replace(/_/g, " ").toLowerCase()}
                  </span>
                  <span className="font-mono text-xs font-bold text-destructive">
                    {r.limit}
                    {r.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-foreground">
              <Target size={12} color="#00e5ff" />
              Target Rules
            </div>
            <div className="space-y-1.5">
              <ConfigRow
                label="Profit Target"
                value={`${activeRuleSet.targetRules.profitTargetPct}%`}
              />
              <ConfigRow
                label="Min Trading Days"
                value={`${activeRuleSet.targetRules.minTradingDays}`}
              />
              <ConfigRow
                label="Max Trading Days"
                value={`${activeRuleSet.targetRules.maxTradingDays}`}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-foreground">
              <TrendingUp size={12} color="#ffc107" />
              Consistency Rules
            </div>
            <div className="space-y-1.5">
              <ConfigRow
                label="Max Daily Profit of Total"
                value={`${activeRuleSet.consistencyRules.maxDailyProfitPctOfTotal}%`}
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-foreground">
              <Layers size={12} color="#a78bfa" />
              Trading Restrictions
            </div>
            <div className="space-y-1.5">
              <ConfigRow
                label="Weekend Holding"
                value={activeRuleSet.tradingRestrictions.weekendHolding ? "Allowed" : "Forbidden"}
                positive={!activeRuleSet.tradingRestrictions.weekendHolding}
              />
              <ConfigRow
                label="News Trading"
                value={activeRuleSet.tradingRestrictions.newsTradingAllowed ? "Allowed" : "Forbidden"}
                positive={!activeRuleSet.tradingRestrictions.newsTradingAllowed}
              />
              <ConfigRow
                label="Max Open Positions"
                value={`${activeRuleSet.tradingRestrictions.maxOpenPositions}`}
              />
              <ConfigRow
                label="Lot Size Range"
                value={`${activeRuleSet.tradingRestrictions.minLotSize} – ${activeRuleSet.tradingRestrictions.maxLotSize}`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplateCard({
  template,
  selected,
  onSelect,
}: {
  template: PropRuleSet;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={onSelect}
      className={`relative rounded-lg border p-3 text-left transition-all ${
        selected
          ? "border-primary bg-primary/5 glow-border-active"
          : "border-border bg-card hover:border-primary/40"
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-md border ${
              selected
                ? "border-primary/40 bg-primary/10"
                : "border-border bg-muted"
            }`}
          >
            <span className="font-mono text-[10px] font-bold text-foreground">
              {template.firm.slice(0, 2)}
            </span>
          </div>
          <div>
            <div className="font-mono text-xs font-bold text-foreground">
              {template.firm.replace(/_/g, " ")}
            </div>
            <div className="font-mono text-[10px] text-muted-foreground">
              {template.name.split("—")[1]?.trim() ?? template.name}
            </div>
          </div>
        </div>
        {selected && <CheckCircle2 size={14} color="#00e5ff" />}
      </div>
      <div className="mt-2.5 flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
        <span>
          Daily:{" "}
          <span className="text-destructive">
            {template.drawdownRules[0]?.limit}
            {template.drawdownRules[0]?.unit}
          </span>
        </span>
        <span>
          Max:{" "}
          <span className="text-destructive">
            {template.drawdownRules[1]?.limit}
            {template.drawdownRules[1]?.unit}
          </span>
        </span>
        <span>
          Target:{" "}
          <span className="text-primary">
            {template.targetRules.profitTargetPct}%
          </span>
        </span>
      </div>
    </motion.button>
  );
}

function RuleEvalCard({
  eval_,
  index,
}: {
  eval_: RuleEvaluation;
  index: number;
}) {
  const stateColor =
    eval_.state === "SAFE"
      ? "#00ff88"
      : eval_.state === "WARNING"
      ? "#ffc107"
      : eval_.state === "DANGER"
      ? "#ff7a45"
      : "#ff3b30";
  const Icon =
    eval_.state === "SAFE"
      ? ShieldCheck
      : eval_.state === "VIOLATED"
      ? XCircle
      : AlertTriangle;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
      style={{ borderLeftColor: stateColor, borderLeftWidth: 3 }}
    >
      <RiskRing
        pct={eval_.pctConsumed}
        size={64}
        thickness={5}
        showNumeric
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Icon size={12} color={stateColor} />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: stateColor }}>
            {eval_.state}
          </span>
          <span className="font-mono text-[9px] text-muted-foreground">
            · {eval_.category}
          </span>
        </div>
        <div className="mt-0.5 font-mono text-xs text-foreground">
          {eval_.ruleLabel}
        </div>
        <div className="mt-1 font-mono text-[10px] text-muted-foreground">
          {eval_.recommendation}
        </div>
        <div className="mt-1 flex items-center gap-3 font-mono text-[10px]">
          <span className="text-muted-foreground">
            Used: <span className="text-foreground">{eval_.current.toFixed(0)}</span> /{" "}
            <span className="text-foreground">{eval_.limit.toFixed(0)}</span>
          </span>
          <span className="text-muted-foreground">
            Remaining:{" "}
            <span style={{ color: stateColor }}>{eval_.remaining.toFixed(0)}</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function ConfigRow({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded border border-border bg-background/40 px-2 py-1.5">
      <span className="font-mono text-[11px] text-muted-foreground">{label}</span>
      <span
        className={`font-mono text-xs font-bold ${
          positive ? "text-success" : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
