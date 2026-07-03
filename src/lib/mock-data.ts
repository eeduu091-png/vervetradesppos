import type {
  MT5Account,
  PropRuleSet,
  Trade,
  ActivityEvent,
  NewsEvent,
  SegmentBreakdown,
  TradingDNA,
  AISessionInsight,
  CoachingBriefing,
  AdminUser,
  AuditLogEntry,
  MT5BridgeWorker,
  RuleEvaluation,
  RiskState,
} from "./types";

// ============================================================
// MT5 ACCOUNTS — Mock multi-account state
// ============================================================
export const MOCK_ACCOUNTS: MT5Account[] = [
  {
    id: "acc-001",
    login: "51248873",
    server: "FTMO-Server2",
    broker: "FTMO",
    status: "CONNECTED",
    latencyMs: 42,
    balance: 100000,
    equity: 102847.32,
    margin: 12480.5,
    freeMargin: 90366.82,
    marginLevel: 823.4,
    floatingPL: 2847.32,
    currency: "USD",
    leverage: 100,
    phase: "FUNDED",
    propFirm: "FTMO",
    startingBalance: 100000,
    connectedAt: "2026-06-12T08:14:00Z",
    lastTickAt: "2026-07-02T20:08:00Z",
    openPositions: 4,
  },
  {
    id: "acc-002",
    login: "51984421",
    server: "The5ers-Live3",
    broker: "The 5ers",
    status: "CONNECTED",
    latencyMs: 88,
    balance: 50000,
    equity: 49128.4,
    margin: 8200,
    freeMargin: 40928.4,
    marginLevel: 599.1,
    floatingPL: -871.6,
    currency: "USD",
    leverage: 30,
    phase: "PHASE_1",
    propFirm: "5ERS",
    startingBalance: 50000,
    connectedAt: "2026-06-28T13:22:00Z",
    lastTickAt: "2026-07-02T20:07:58Z",
    openPositions: 2,
  },
  {
    id: "acc-003",
    login: "50231987",
    server: "FundingPips-01",
    broker: "Funding Pips",
    status: "DELAYED",
    latencyMs: 412,
    balance: 25000,
    equity: 25418.0,
    margin: 3200,
    freeMargin: 22218.0,
    marginLevel: 794.3,
    floatingPL: 418.0,
    currency: "USD",
    leverage: 100,
    phase: "PHASE_2",
    propFirm: "FUNDING_PIPS",
    startingBalance: 25000,
    connectedAt: "2026-07-01T09:00:00Z",
    lastTickAt: "2026-07-02T20:06:42Z",
    openPositions: 1,
  },
  {
    id: "acc-004",
    login: "53401190",
    server: "ICMarketsSC-Live17",
    broker: "Personal",
    status: "DISCONNECTED",
    latencyMs: 0,
    balance: 12450,
    equity: 12450,
    margin: 0,
    freeMargin: 12450,
    marginLevel: 0,
    floatingPL: 0,
    currency: "USD",
    leverage: 500,
    phase: "FUNDED",
    propFirm: "CUSTOM",
    startingBalance: 10000,
    connectedAt: "2026-05-30T11:00:00Z",
    lastTickAt: "2026-07-02T18:42:11Z",
    openPositions: 0,
  },
];

// ============================================================
// PROP FIRM RULE TEMPLATES
// ============================================================
export const PROP_RULE_TEMPLATES: PropRuleSet[] = [
  {
    id: "tpl-ftmo-100k",
    name: "FTMO Challenge — $100K Funded",
    firm: "FTMO",
    drawdownRules: [
      { type: "DAILY_LOSS_PCT", limit: 5, unit: "%" },
      { type: "MAX_LOSS_PCT", limit: 10, unit: "%" },
    ],
    targetRules: {
      profitTargetPct: 10,
      minTradingDays: 4,
      maxTradingDays: 30,
    },
    consistencyRules: {
      maxDailyProfitPctOfTotal: 40,
    },
    tradingRestrictions: {
      weekendHolding: false,
      newsTradingAllowed: true,
      minLotSize: 0.01,
      maxLotSize: 50,
      maxOpenPositions: 50,
      prohibitedSymbols: [],
    },
  },
  {
    id: "tpl-5ers-50k",
    name: "5ers Bootcamp — $50K",
    firm: "5ERS",
    drawdownRules: [
      { type: "DAILY_LOSS_USD", limit: 1000, unit: "$" },
      { type: "MAX_LOSS_USD", limit: 2500, unit: "$" },
    ],
    targetRules: {
      profitTargetPct: 6,
      minTradingDays: 3,
      maxTradingDays: 60,
    },
    consistencyRules: {
      maxDailyProfitPctOfTotal: 30,
    },
    tradingRestrictions: {
      weekendHolding: false,
      newsTradingAllowed: false,
      minLotSize: 0.01,
      maxLotSize: 10,
      maxOpenPositions: 20,
      prohibitedSymbols: ["Crypto", "Exotics"],
    },
  },
  {
    id: "tpl-fundingpips-25k",
    name: "Funding Pips — $25K Phase 2",
    firm: "FUNDING_PIPS",
    drawdownRules: [
      { type: "DAILY_LOSS_PCT", limit: 5, unit: "%" },
      { type: "MAX_LOSS_PCT", limit: 8, unit: "%" },
    ],
    targetRules: {
      profitTargetPct: 8,
      minTradingDays: 3,
      maxTradingDays: 30,
    },
    consistencyRules: {
      maxDailyProfitPctOfTotal: 40,
    },
    tradingRestrictions: {
      weekendHolding: false,
      newsTradingAllowed: true,
      minLotSize: 0.01,
      maxLotSize: 25,
      maxOpenPositions: 30,
      prohibitedSymbols: [],
    },
  },
];

// ============================================================
// RULE ENGINE — Real-time evaluation against live account state
// ============================================================
export function evaluateRules(
  account: MT5Account,
  ruleSet: PropRuleSet,
  dailyPnL: number,
  tradingDaysCompleted: number,
  todaysProfitAsPctOfTotal: number,
): RuleEvaluation[] {
  const evals: RuleEvaluation[] = [];

  // Drawdown rules
  ruleSet.drawdownRules.forEach((rule, idx) => {
    let limit = rule.limit;
    let current = 0;
    let label = "";
    let recommendation = "";
    if (rule.type === "DAILY_LOSS_PCT") {
      current = Math.max(0, -dailyPnL);
      limit = (rule.limit / 100) * account.startingBalance;
      label = `Max Daily Loss (${rule.limit}%)`;
      recommendation =
        current / limit > 0.8
          ? "STOP TRADING. Daily limit nearly breached."
          : "Reduce position size by 50%";
    } else if (rule.type === "MAX_LOSS_PCT") {
      current = Math.max(0, account.startingBalance - account.equity);
      limit = (rule.limit / 100) * account.startingBalance;
      label = `Max Overall Loss (${rule.limit}%)`;
      recommendation =
        current / limit > 0.8
          ? "CRITICAL. Account nearing hard breach."
          : "Tighten stops. Avoid correlated exposure";
    } else if (rule.type === "DAILY_LOSS_USD") {
      current = Math.max(0, -dailyPnL);
      limit = rule.limit;
      label = `Max Daily Loss ($${rule.limit})`;
      recommendation = "Halt trading for the session";
    } else if (rule.type === "MAX_LOSS_USD") {
      current = Math.max(0, account.startingBalance - account.equity);
      limit = rule.limit;
      label = `Max Overall Loss ($${rule.limit})`;
      recommendation = "Defensive mode only";
    }
    const pct = limit > 0 ? (current / limit) * 100 : 0;
    evals.push({
      ruleId: `dd-${idx}`,
      ruleLabel: label,
      category: "DRAWDOWN",
      limit,
      current,
      remaining: Math.max(0, limit - current),
      pctConsumed: Math.min(100, pct),
      state: pct >= 100 ? "VIOLATED" : pct >= 80 ? "DANGER" : pct >= 50 ? "WARNING" : "SAFE",
      recommendation,
    });
  });

  // Target rule
  const profitTarget =
    (ruleSet.targetRules.profitTargetPct / 100) * account.startingBalance;
  const currentProfit = account.equity - account.startingBalance;
  const targetPct = Math.min(100, Math.max(0, (currentProfit / profitTarget) * 100));
  evals.push({
    ruleId: "target",
    ruleLabel: `Profit Target (${ruleSet.targetRules.profitTargetPct}%)`,
    category: "TARGET",
    limit: profitTarget,
    current: currentProfit,
    remaining: Math.max(0, profitTarget - currentProfit),
    pctConsumed: targetPct,
    state: targetPct >= 100 ? "SAFE" : targetPct >= 70 ? "WARNING" : "WARNING",
    recommendation:
      targetPct >= 100
        ? "Target reached. Lock in gains."
        : `${(profitTarget - currentProfit).toLocaleString("en-US", { style: "currency", currency: "USD" })} to target. Maintain discipline.`,
  });

  // Trading days
  evals.push({
    ruleId: "days",
    ruleLabel: `Min Trading Days (${ruleSet.targetRules.minTradingDays})`,
    category: "TARGET",
    limit: ruleSet.targetRules.minTradingDays,
    current: tradingDaysCompleted,
    remaining: Math.max(0, ruleSet.targetRules.minTradingDays - tradingDaysCompleted),
    pctConsumed: Math.min(100, (tradingDaysCompleted / ruleSet.targetRules.minTradingDays) * 100),
    state:
      tradingDaysCompleted >= ruleSet.targetRules.minTradingDays ? "SAFE" : "WARNING",
    recommendation:
      tradingDaysCompleted >= ruleSet.targetRules.minTradingDays
        ? "Minimum days satisfied."
        : `${ruleSet.targetRules.minTradingDays - tradingDaysCompleted} more trading day(s) required`,
  });

  // Consistency rule
  const consistencyPct = todaysProfitAsPctOfTotal;
  const consistencyLimit = ruleSet.consistencyRules.maxDailyProfitPctOfTotal;
  const consistencyState: RiskState =
    consistencyPct > consistencyLimit ? "VIOLATED" : consistencyPct > consistencyLimit * 0.8 ? "DANGER" : consistencyPct > consistencyLimit * 0.5 ? "WARNING" : "SAFE";
  evals.push({
    ruleId: "consistency",
    ruleLabel: `Consistency (Max daily profit ≤ ${consistencyLimit}% of total)`,
    category: "CONSISTENCY",
    limit: consistencyLimit,
    current: consistencyPct,
    remaining: Math.max(0, consistencyLimit - consistencyPct),
    pctConsumed: Math.min(100, (consistencyPct / consistencyLimit) * 100),
    state: consistencyState,
    recommendation:
      consistencyPct > consistencyLimit
        ? "Violation: today's profit exceeds consistency cap. Stop trading for the day."
        : "Distribute gains across sessions",
  });

  // Restrictions
  if (account.openPositions > ruleSet.tradingRestrictions.maxOpenPositions) {
    evals.push({
      ruleId: "max-positions",
      ruleLabel: `Max Open Positions (${ruleSet.tradingRestrictions.maxOpenPositions})`,
      category: "RESTRICTION",
      limit: ruleSet.tradingRestrictions.maxOpenPositions,
      current: account.openPositions,
      remaining: 0,
      pctConsumed: 100,
      state: "VIOLATED",
      recommendation: "Close excess positions immediately",
    });
  }

  return evals;
}

// ============================================================
// TRADES — Mock journal data
// ============================================================
const SYMBOLS = [
  "EURUSD", "GBPUSD", "USDJPY", "XAUUSD", "US30", "NAS100", "AUDUSD", "USDCAD",
  "BTCUSD", "ETHUSD", "SPX500", "GBPJPY",
];
const STRATEGIES = [
  "London Breakout", "NY Reversal", "Trend Pullback", "Range Scalp",
  "News Fade", "OB Reversal", "FVG Entry", "Liquidity Sweep",
];
const SESSIONS: Array<"ASIAN" | "LONDON" | "NEW_YORK" | "OVERLAP"> = [
  "ASIAN", "LONDON", "NEW_YORK", "OVERLAP",
];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export const MOCK_TRADES: Trade[] = (() => {
  const rng = seededRandom(42);
  const trades: Trade[] = [];
  const now = Date.now();
  for (let i = 0; i < 142; i++) {
    const sym = SYMBOLS[Math.floor(rng() * SYMBOLS.length)];
    const dir = rng() > 0.5 ? "BUY" : "SELL";
    const vol = +(0.01 + rng() * 2.5).toFixed(2);
    const entry = +(1 + rng() * 3000).toFixed(2);
    const isWin = rng() > 0.42;
    const pips = isWin ? Math.floor(rng() * 80 + 5) : -Math.floor(rng() * 40 + 5);
    const exit = dir === "BUY" ? entry + pips * 0.0001 : entry - pips * 0.0001;
    const pl = isWin ? +(vol * pips * 10).toFixed(2) : +(vol * pips * 10).toFixed(2);
    const openTime = new Date(now - i * 3.6e6 * (rng() * 6 + 1)).toISOString();
    const durationMin = Math.floor(rng() * 240 + 5);
    const closeTime = new Date(new Date(openTime).getTime() + durationMin * 60000).toISOString();
    const session = SESSIONS[Math.floor(rng() * SESSIONS.length)];
    const rMultiple = isWin ? +(rng() * 4 + 0.5).toFixed(2) : -+(rng() * 1 + 0.3).toFixed(2);
    const hasTags = rng() > 0.4;
    const tags: string[] = [];
    if (hasTags) {
      const allTags = ["A+ setup", "FOMO", "revenge", "perfect execution", "early exit", "moved SL", "news spike", "patience"];
      const n = Math.floor(rng() * 2 + 1);
      for (let k = 0; k < n; k++) tags.push(allTags[Math.floor(rng() * allTags.length)]);
    }
    trades.push({
      id: `trd-${i}`,
      ticket: `${1000000 + i * 7}`,
      accountId: "acc-001",
      symbol: sym,
      direction: dir,
      volume: vol,
      entryPrice: entry,
      exitPrice: +exit.toFixed(4),
      openTime,
      closeTime,
      commission: -(vol * 7).toFixed(2) as unknown as number,
      swap: -(rng() * 4).toFixed(2) as unknown as number,
      netPL: pl,
      pips,
      rMultiple,
      session,
      durationMin,
      status: "CLOSED",
      strategy: STRATEGIES[Math.floor(rng() * STRATEGIES.length)],
      tags: [...new Set(tags)],
      emotions: rng() > 0.7 ? ["calm", "confident", "anxious", "excited"][Math.floor(rng() * 4)] : undefined,
      mistakes: rng() > 0.8 ? [["moved SL", "early exit", "oversized"][Math.floor(rng() * 3)]] : undefined,
      notes: rng() > 0.85 ? "Clean execution. Waited for confirmation candle." : undefined,
      hasScreenshot: rng() > 0.6,
    });
  }
  return trades;
})();

// ============================================================
// ACTIVITY FEED
// ============================================================
export const MOCK_ACTIVITY: ActivityEvent[] = [
  { id: "evt-1", timestamp: "2026-07-02T20:07:54Z", type: "TRADE_CLOSE", severity: "success", message: "EURUSD BUY 0.30 closed @ 1.0892 — +$284.00", meta: { symbol: "EURUSD", pl: 284 } },
  { id: "evt-2", timestamp: "2026-07-02T20:06:12Z", type: "RULE_WARNING", severity: "warning", message: "Daily loss at 68% — approaching 80% caution threshold", meta: { rule: "DAILY_LOSS_PCT", pct: 68 } },
  { id: "evt-3", timestamp: "2026-07-02T20:04:30Z", type: "TRADE_OPEN", severity: "info", message: "XAUUSD SELL 0.50 opened @ 2348.20", meta: { symbol: "XAUUSD", vol: 0.5 } },
  { id: "evt-4", timestamp: "2026-07-02T19:58:00Z", type: "SYNC", severity: "info", message: "acc-003 (FundingPips-01) sync delayed — 412ms latency" },
  { id: "evt-5", timestamp: "2026-07-02T19:42:18Z", type: "TRADE_CLOSE", severity: "danger", message: "NAS100 BUY 1.00 closed @ 18520 — -$612.40", meta: { symbol: "NAS100", pl: -612.4 } },
  { id: "evt-6", timestamp: "2026-07-02T19:30:00Z", type: "SYSTEM", severity: "info", message: "Risk Engine recalculated — Health Score: 82 → 74" },
  { id: "evt-7", timestamp: "2026-07-02T19:12:44Z", type: "RULE_WARNING", severity: "warning", message: "Consistency risk: today's profit is 34% of weekly total (cap 40%)" },
  { id: "evt-8", timestamp: "2026-07-02T18:58:02Z", type: "TRADE_OPEN", severity: "info", message: "GBPJPY BUY 0.20 opened @ 198.45" },
  { id: "evt-9", timestamp: "2026-07-02T18:44:30Z", type: "TRADE_CLOSE", severity: "success", message: "USDJPY SELL 0.40 closed @ 161.20 — +$192.00" },
  { id: "evt-10", timestamp: "2026-07-02T18:30:00Z", type: "SYSTEM", severity: "info", message: "High-impact news in 30min: US CPI m/m — news trading paused" },
];

// ============================================================
// NEWS EVENTS
// ============================================================
export const MOCK_NEWS: NewsEvent[] = [
  { id: "n1", time: "2026-07-02T22:30:00Z", currency: "USD", impact: "HIGH", title: "Core CPI m/m", forecast: "0.2%", previous: "0.3%" },
  { id: "n2", time: "2026-07-02T22:30:00Z", currency: "USD", impact: "HIGH", title: "CPI m/m", forecast: "0.2%", previous: "0.3%" },
  { id: "n3", time: "2026-07-03T01:00:00Z", currency: "GBP", impact: "MEDIUM", title: "Final GDP q/q", forecast: "0.4%", previous: "0.4%" },
  { id: "n4", time: "2026-07-03T14:00:00Z", currency: "USD", impact: "HIGH", title: "FOMC Meeting Minutes", previous: "—" },
  { id: "n5", time: "2026-07-03T23:30:00Z", currency: "JPY", impact: "LOW", title: "Tertiary Industry Activity", previous: "0.8%" },
];

// ============================================================
// SEGMENT BREAKDOWNS
// ============================================================
export const SEGMENT_BY_SYMBOL: SegmentBreakdown[] = [
  { dimension: "Symbol", value: "EURUSD", trades: 38, winRate: 58, netPL: 1840, expectancy: 1.2 },
  { dimension: "Symbol", value: "XAUUSD", trades: 26, winRate: 62, netPL: 2940, expectancy: 1.8 },
  { dimension: "Symbol", value: "USDJPY", trades: 22, winRate: 50, netPL: -210, expectancy: -0.2 },
  { dimension: "Symbol", value: "NAS100", trades: 18, winRate: 44, netPL: -1240, expectancy: -0.9 },
  { dimension: "Symbol", value: "US30", trades: 14, winRate: 57, netPL: 920, expectancy: 0.9 },
  { dimension: "Symbol", value: "GBPJPY", trades: 12, winRate: 67, netPL: 1450, expectancy: 1.5 },
  { dimension: "Symbol", value: "BTCUSD", trades: 8, winRate: 38, netPL: -840, expectancy: -1.1 },
  { dimension: "Symbol", value: "GBPUSD", trades: 4, winRate: 50, netPL: 120, expectancy: 0.3 },
];

export const SEGMENT_BY_SESSION: SegmentBreakdown[] = [
  { dimension: "Session", value: "ASIAN", trades: 24, winRate: 46, netPL: -420, expectancy: -0.3 },
  { dimension: "Session", value: "LONDON", trades: 48, winRate: 63, netPL: 3120, expectancy: 1.6 },
  { dimension: "Session", value: "OVERLAP", trades: 32, winRate: 59, netPL: 2240, expectancy: 1.4 },
  { dimension: "Session", value: "NEW_YORK", trades: 38, winRate: 47, netPL: -1180, expectancy: -0.6 },
];

export const SEGMENT_BY_DAY: SegmentBreakdown[] = [
  { dimension: "Day", value: "Mon", trades: 28, winRate: 61, netPL: 1480, expectancy: 1.1 },
  { dimension: "Day", value: "Tue", trades: 22, winRate: 55, netPL: 620, expectancy: 0.6 },
  { dimension: "Day", value: "Wed", trades: 24, winRate: 50, netPL: -240, expectancy: -0.2 },
  { dimension: "Day", value: "Thu", trades: 30, winRate: 53, netPL: 880, expectancy: 0.7 },
  { dimension: "Day", value: "Fri", trades: 18, winRate: 44, netPL: -1120, expectancy: -1.0 },
];

// ============================================================
// EQUITY CURVE (sparkline data)
// ============================================================
export const EQUITY_CURVE: { time: string; equity: number }[] = (() => {
  const rng = seededRandom(7);
  let eq = 100000;
  const data: { time: string; equity: number }[] = [];
  const now = Date.now();
  for (let i = 60; i >= 0; i--) {
    eq += (rng() - 0.45) * 1200;
    data.push({
      time: new Date(now - i * 3.6e6).toISOString(),
      equity: +eq.toFixed(2),
    });
  }
  data[data.length - 1].equity = 102847.32;
  return data;
})();

// ============================================================
// TRADING DNA
// ============================================================
export const TRADING_DNA: TradingDNA = {
  archetype: "Precision Scalper",
  archetypeDescription:
    "You execute best in concentrated London/Overlap windows with tight R-multiples. Your edge compounds when you resist the urge to extend into low-liquidity NY afternoons.",
  edgeSetups: [
    "London Breakout (62% win, +1.8R avg)",
    "FVG Entry on EURUSD (58% win, +1.2R avg)",
    "Liquidity Sweep on XAUUSD (67% win, +1.5R avg)",
  ],
  weaknesses: [
    "Win rate drops to 38% after 18:00 UTC (NY afternoon drift)",
    "Position size increases 42% after consecutive losses (revenge pattern)",
    "NASDAQ setups consistently negative (-$1,240 over 18 trades)",
  ],
  disciplineScore: 74,
  consistencyScore: 68,
  riskManagementScore: 81,
};

// ============================================================
// AI INSIGHTS
// ============================================================
export const AI_INSIGHTS: AISessionInsight[] = [
  {
    id: "ai-1",
    type: "PATTERN",
    title: "Revenge sizing detected after 2+ consecutive losses",
    description:
      "Over the last 60 sessions, your average position size increases by 42% following two consecutive losing trades. This correlates with a -0.9R expectancy on the 3rd trade.",
    evidence: "42 trades analyzed. Pearson r=0.61 between loss streak length and lot size.",
    confidence: 0.87,
  },
  {
    id: "ai-2",
    type: "WEAKNESS",
    title: "Performance decay after 18:00 UTC",
    description:
      "Your win rate drops from 61% (London) to 38% (NY afternoon) — a 23 percentage-point decay. Expectancy flips from +1.6R to -0.6R.",
    evidence: "38 NY-afternoon trades vs 48 London trades. Statistically significant (p<0.01).",
    confidence: 0.91,
  },
  {
    id: "ai-3",
    type: "STRENGTH",
    title: "London Breakout is your highest-edge setup",
    description:
      "62% win rate with +1.8R average. This single setup accounts for 41% of your net profitable P/L.",
    evidence: "26 London Breakout trades over 60 sessions. Profit factor 2.4.",
    confidence: 0.84,
  },
  {
    id: "ai-4",
    type: "RECOMMENDATION",
    title: "Cap daily trade count at 5",
    description:
      "Trades 6+ in a single session carry a -0.4R expectancy. Capping at 5 would have improved monthly P/L by ~$1,840.",
    evidence: "Backtested on 142 closed trades.",
    confidence: 0.79,
  },
];

export const COACHING_BRIEFINGS: CoachingBriefing[] = [
  {
    id: "brf-morning",
    period: "MORNING",
    date: "2026-07-02",
    headline: "London Session — defend your edge",
    summary:
      "You are within 8% of breaching the daily loss limit on acc-001. Today's focus: only the London Breakout setup, max 3 trades, no NAS100. Risk capped at 0.5% per trade.",
    keyWins: [
      "Yesterday's GBPJPY long hit +1.8R — clean execution",
      "Held discipline through 2 fakeouts in the Asian session",
    ],
    keyFailures: [
      "Entered NAS100 long at 18:42 UTC — outside your edge window",
      "Moved stop on USDJPY short — locked in -0.5R instead of -1R",
    ],
    adjustments: [
      "Only trade between 07:00–11:00 UTC (your prime window)",
      "Hard rule: no trades after 17:00 UTC",
      "Pre-define lot size before session open — do not modify intra-trade",
    ],
    forbiddenAdvice:
      "This briefing analyzes execution and behavior only. It does not generate trade signals, entries, or financial advice.",
  },
  {
    id: "brf-evening",
    period: "EVENING",
    date: "2026-07-01",
    headline: "Discipline held — net +$612 across 4 trades",
    summary:
      "Strong session: 3 wins / 1 loss, all within your edge window. The late USDJPY short was your only sub-1R trade. Continue the London-only pattern.",
    keyWins: [
      "Resisted the urge to enter the 16:30 fake breakdown",
      "Held GBPJPY long to target (+1.8R)",
      "Stopped trading after 5th setup — discipline cap honored",
    ],
    keyFailures: [
      "USDJPY short entered on a hunch, not a setup",
      "Forgot to attach screenshot to ticket 1000421",
    ],
    adjustments: [
      "Add screenshot capture to your post-trade checklist",
      "Only enter USDJPY during Overlap session",
    ],
    forbiddenAdvice:
      "This briefing analyzes execution and behavior only. It does not generate trade signals, entries, or financial advice.",
  },
];

// ============================================================
// ADMIN PORTAL DATA
// ============================================================
export const ADMIN_USERS: AdminUser[] = [
  { id: "u1", email: "alex.chen@verve.io", name: "Alex Chen", plan: "PRO", status: "ACTIVE", accountsLinked: 3, lastLogin: "2026-07-02T19:42:00Z", joinedAt: "2026-04-12T08:00:00Z", ip: "82.14.220.18" },
  { id: "u2", email: "sarah.p@protonmail.com", name: "Sarah Patel", plan: "ENTERPRISE", status: "ACTIVE", accountsLinked: 8, lastLogin: "2026-07-02T20:01:00Z", joinedAt: "2025-12-03T11:00:00Z", ip: "108.42.18.92" },
  { id: "u3", email: "marcus.k@gmail.com", name: "Marcus Kim", plan: "FREE", status: "TRIALING", accountsLinked: 1, lastLogin: "2026-07-01T14:22:00Z", joinedAt: "2026-06-28T09:00:00Z", ip: "92.118.40.7" },
  { id: "u4", email: "elena.r@verve.io", name: "Elena Rossi", plan: "PRO", status: "SUSPENDED", accountsLinked: 2, lastLogin: "2026-06-22T03:14:00Z", joinedAt: "2026-02-15T16:00:00Z", ip: "188.26.4.119" },
  { id: "u5", email: "james.t@outlook.com", name: "James Turner", plan: "PRO", status: "ACTIVE", accountsLinked: 4, lastLogin: "2026-07-02T18:55:00Z", joinedAt: "2026-03-08T12:00:00Z", ip: "45.82.199.4" },
  { id: "u6", email: "aisha.m@verve.io", name: "Aisha Mohammed", plan: "ENTERPRISE", status: "ACTIVE", accountsLinked: 12, lastLogin: "2026-07-02T20:04:00Z", joinedAt: "2025-10-20T10:00:00Z", ip: "196.21.84.50" },
];

export const AUDIT_LOGS: AuditLogEntry[] = [
  { id: "al1", timestamp: "2026-07-02T19:55:00Z", actor: "admin@verve.io", action: "USER_SUSPEND", target: "elena.r@verve.io", ip: "10.0.4.2", details: "Manual suspension — payment failure" },
  { id: "al2", timestamp: "2026-07-02T18:30:00Z", actor: "admin@verve.io", action: "TEMPLATE_UPDATE", target: "tpl-ftmo-100k", ip: "10.0.4.2", details: "Updated max_daily_loss from 4% to 5%" },
  { id: "al3", timestamp: "2026-07-02T17:14:00Z", actor: "system", action: "WORKER_FAILOVER", target: "worker-eu-2", ip: "10.0.4.15", details: "Failed over 142 connections to worker-eu-3" },
  { id: "al4", timestamp: "2026-07-02T14:22:00Z", actor: "admin@verve.io", action: "PASSWORD_RESET", target: "marcus.k@gmail.com", ip: "10.0.4.2", details: "Admin-initiated reset" },
  { id: "al5", timestamp: "2026-07-02T11:08:00Z", actor: "system", action: "BILLING_WEBHOOK", target: "stripe", ip: "10.0.4.20", details: "Invoice paid: $89.00 — sub_xvkq821" },
  { id: "al6", timestamp: "2026-07-02T09:00:00Z", actor: "admin@verve.io", action: "USER_VIEW", target: "u6", ip: "10.0.4.2", details: "Viewed session history" },
];

export const MT5_WORKERS: MT5BridgeWorker[] = [
  { id: "worker-eu-1", region: "Frankfurt", status: "HEALTHY", connections: 412, maxConnections: 1000, cpuPct: 34, memPct: 48, uptimeHrs: 720 },
  { id: "worker-eu-2", region: "Frankfurt", status: "DEGRADED", connections: 88, maxConnections: 1000, cpuPct: 82, memPct: 91, uptimeHrs: 312 },
  { id: "worker-us-1", region: "Virginia", status: "HEALTHY", connections: 528, maxConnections: 1000, cpuPct: 41, memPct: 52, uptimeHrs: 640 },
  { id: "worker-us-2", region: "Virginia", status: "HEALTHY", connections: 244, maxConnections: 1000, cpuPct: 28, memPct: 39, uptimeHrs: 640 },
  { id: "worker-asia-1", region: "Singapore", status: "HEALTHY", connections: 186, maxConnections: 1000, cpuPct: 22, memPct: 31, uptimeHrs: 480 },
  { id: "worker-asia-2", region: "Singapore", status: "OFFLINE", connections: 0, maxConnections: 1000, cpuPct: 0, memPct: 0, uptimeHrs: 0 },
];

// ============================================================
// PERFORMANCE METRICS — derived
// ============================================================
export const PERFORMANCE_METRICS = {
  winRate: 54.2,
  profitFactor: 1.62,
  expectancy: 0.74,
  sharpe: 1.84,
  sortino: 2.41,
  maxDrawdown: 8.2,
  avgRMultiple: 0.74,
  totalTrades: 142,
  totalNetPL: 4280,
  bestTrade: 1240,
  worstTrade: -840,
  avgWin: 318,
  avgLoss: -214,
  largestWinStreak: 7,
  largestLossStreak: 4,
};

// Compute Account Health Score from rule evaluations
export function computeHealthScore(evals: RuleEvaluation[]): number {
  if (evals.length === 0) return 100;
  let score = 100;
  evals.forEach((e) => {
    const weight = e.category === "DRAWDOWN" ? 25 : e.category === "CONSISTENCY" ? 15 : 10;
    const consumed = e.pctConsumed / 100;
    if (e.state === "VIOLATED") score -= weight;
    else if (e.state === "DANGER") score -= weight * consumed * 0.8;
    else if (e.state === "WARNING") score -= weight * consumed * 0.4;
  });
  return Math.max(0, Math.round(score));
}

export function overallRiskState(evals: RuleEvaluation[]): RiskState {
  if (evals.some((e) => e.state === "VIOLATED")) return "VIOLATED";
  if (evals.some((e) => e.state === "DANGER")) return "DANGER";
  if (evals.some((e) => e.state === "WARNING")) return "WARNING";
  return "SAFE";
}
