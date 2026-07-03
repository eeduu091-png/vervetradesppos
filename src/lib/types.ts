// Verve Trades — Core Domain Types
// ===================================

export type AccountStatus =
  | "CONNECTED"
  | "SYNCING"
  | "DELAYED"
  | "DISCONNECTED"
  | "ERROR";

export type RiskState = "SAFE" | "WARNING" | "DANGER" | "VIOLATED";

export type PropFirmTemplate =
  | "FTMO"
  | "5ERS"
  | "FUNDING_PIPS"
  | "MYFOREX_FUNDS"
  | "CUSTOM";

export type ChallengePhase = "PHASE_1" | "PHASE_2" | "FUNDED";

export type TradingSession = "ASIAN" | "LONDON" | "NEW_YORK" | "OVERLAP";

export type TradeDirection = "BUY" | "SELL";

export type TradeStatus = "OPEN" | "CLOSED";

export interface MT5Account {
  id: string;
  login: string;
  server: string;
  broker: string;
  status: AccountStatus;
  latencyMs: number;
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  floatingPL: number;
  currency: string;
  leverage: number;
  phase: ChallengePhase;
  propFirm: PropFirmTemplate;
  startingBalance: number;
  ruleSetId?: string | null;
  connectedAt: string;
  lastTickAt: string;
  openPositions: number;
}

export interface DrawdownRule {
  type: "DAILY_LOSS_PCT" | "DAILY_LOSS_USD" | "MAX_LOSS_PCT" | "MAX_LOSS_USD" | "TRAILING";
  limit: number;
  unit: "%" | "$";
}

export interface TargetRule {
  profitTargetPct: number;
  minTradingDays: number;
  maxTradingDays: number;
}

export interface ConsistencyRule {
  maxDailyProfitPctOfTotal: number;
}

export interface TradingRestrictionsRule {
  weekendHolding: boolean;
  newsTradingAllowed: boolean;
  minLotSize: number;
  maxLotSize: number;
  maxOpenPositions: number;
  prohibitedSymbols: string[];
}

export interface PropRuleSet {
  id: string;
  name: string;
  firm: PropFirmTemplate;
  drawdownRules: DrawdownRule[];
  targetRules: TargetRule;
  consistencyRules: ConsistencyRule;
  tradingRestrictions: TradingRestrictionsRule;
}

export interface RuleEvaluation {
  ruleId: string;
  ruleLabel: string;
  category: "DRAWDOWN" | "TARGET" | "CONSISTENCY" | "RESTRICTION";
  limit: number;
  current: number;
  remaining: number;
  pctConsumed: number; // 0-100
  state: RiskState;
  recommendation: string;
}

export interface Trade {
  id: string;
  ticket: string;
  accountId: string;
  symbol: string;
  direction: TradeDirection;
  volume: number;
  entryPrice: number;
  exitPrice: number | null;
  openTime: string;
  closeTime: string | null;
  commission: number;
  swap: number;
  netPL: number;
  pips: number;
  rMultiple: number;
  session: TradingSession;
  durationMin: number;
  status: TradeStatus;
  strategy?: string;
  tags: string[];
  emotions?: string;
  mistakes?: string[];
  notes?: string;
  hasScreenshot: boolean;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  type: "TRADE_OPEN" | "TRADE_CLOSE" | "RULE_WARNING" | "RULE_VIOLATION" | "SYSTEM" | "SYNC";
  severity: "info" | "warning" | "danger" | "success";
  message: string;
  meta?: Record<string, unknown>;
}

export interface NewsEvent {
  id: string;
  time: string;
  currency: string;
  impact: "HIGH" | "MEDIUM" | "LOW";
  title: string;
  forecast?: string;
  previous?: string;
}

export interface PerformanceMetric {
  label: string;
  value: number | string;
  unit?: string;
  delta?: number;
  benchmark?: number;
}

export interface SegmentBreakdown {
  dimension: string;
  value: string;
  trades: number;
  winRate: number;
  netPL: number;
  expectancy: number;
}

export interface TradingDNA {
  archetype: string;
  archetypeDescription: string;
  edgeSetups: string[];
  weaknesses: string[];
  disciplineScore: number;
  consistencyScore: number;
  riskManagementScore: number;
}

export interface AISessionInsight {
  id: string;
  type: "PATTERN" | "STRENGTH" | "WEAKNESS" | "RECOMMENDATION";
  title: string;
  description: string;
  evidence: string;
  confidence: number;
}

export interface CoachingBriefing {
  id: string;
  period: "MORNING" | "EVENING";
  date: string;
  headline: string;
  summary: string;
  keyWins: string[];
  keyFailures: string[];
  adjustments: string[];
  forbiddenAdvice: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  plan: "FREE" | "PRO" | "ENTERPRISE";
  status: "ACTIVE" | "SUSPENDED" | "TRIALING";
  accountsLinked: number;
  lastLogin: string;
  joinedAt: string;
  ip: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  ip: string;
  details: string;
}

export interface MT5BridgeWorker {
  id: string;
  region: string;
  status: "HEALTHY" | "DEGRADED" | "OFFLINE";
  connections: number;
  maxConnections: number;
  cpuPct: number;
  memPct: number;
  uptimeHrs: number;
}

export type ViewKey =
  | "command"
  | "accounts"
  | "rules"
  | "journal"
  | "analytics"
  | "coach"
  | "admin";
