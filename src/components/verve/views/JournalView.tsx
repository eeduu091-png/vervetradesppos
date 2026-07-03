"use client";

import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Download,
  Tag,
  Image as ImageIcon,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  TrendingUp,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Trade } from "@/lib/types";

interface JournalViewProps {
  trades: Trade[];
}

export function JournalView({ trades }: JournalViewProps) {
  const [query, setQuery] = useState("");
  const [filterDir, setFilterDir] = useState<string>("ALL");
  const [filterSession, setFilterSession] = useState<string>("ALL");
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);

  const filtered = useMemo(() => {
    return trades.filter((t) => {
      if (query && !t.symbol.toLowerCase().includes(query.toLowerCase()) && !t.ticket.includes(query)) return false;
      if (filterDir !== "ALL" && t.direction !== filterDir) return false;
      if (filterSession !== "ALL" && t.session !== filterSession) return false;
      return true;
    });
  }, [trades, query, filterDir, filterSession]);

  const totalPL = filtered.reduce((s, t) => s + t.netPL, 0);
  const winRate = filtered.length
    ? (filtered.filter((t) => t.netPL > 0).length / filtered.length) * 100
    : 0;
  const winners = filtered.filter((t) => t.netPL > 0).length;
  const losers = filtered.filter((t) => t.netPL < 0).length;

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-mono text-lg font-bold text-foreground">
            Trade Journal
          </h2>
          <p className="font-mono text-[11px] text-muted-foreground">
            Auto-imported from MT5 · {filtered.length} trades · {winners}W / {losers}L
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="border-border font-mono text-[11px]">
            <Filter size={12} />
            Advanced
          </Button>
          <Button variant="outline" className="border-border font-mono text-[11px]">
            <Download size={12} />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary tiles */}
      <div className="grid grid-cols-5 gap-2">
        <Tile label="Net P/L" value={`$${totalPL.toLocaleString("en-US", { maximumFractionDigits: 0 })}`} color={totalPL >= 0 ? "#00ff88" : "#ff3b30"} />
        <Tile label="Win Rate" value={`${winRate.toFixed(1)}%`} color="#00e5ff" />
        <Tile label="Profit Factor" value="1.62" color="#00e5ff" />
        <Tile label="Avg R Multiple" value="+0.74R" color="#00ff88" />
        <Tile label="Best Trade" value="+$1,240" color="#00ff88" />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-2">
        <div className="relative flex-1">
          <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by symbol or ticket..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-transparent bg-background pl-7 font-mono text-xs"
          />
        </div>
        <Select value={filterDir} onValueChange={setFilterDir}>
          <SelectTrigger className="w-32 bg-background border-border font-mono text-xs">
            <SelectValue placeholder="Direction" />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border font-mono text-xs">
            <SelectItem value="ALL">All Directions</SelectItem>
            <SelectItem value="BUY">BUY</SelectItem>
            <SelectItem value="SELL">SELL</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSession} onValueChange={setFilterSession}>
          <SelectTrigger className="w-36 bg-background border-border font-mono text-xs">
            <SelectValue placeholder="Session" />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border font-mono text-xs">
            <SelectItem value="ALL">All Sessions</SelectItem>
            <SelectItem value="ASIAN">Asian</SelectItem>
            <SelectItem value="LONDON">London</SelectItem>
            <SelectItem value="OVERLAP">Overlap</SelectItem>
            <SelectItem value="NEW_YORK">New York</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Trade table */}
      <div className="flex-1 overflow-hidden rounded-lg border border-border bg-card">
        <div className="h-full overflow-auto scroll-technical">
          <table className="w-full font-mono text-[11px]">
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2 font-medium">Ticket</th>
                <th className="px-3 py-2 font-medium">Symbol</th>
                <th className="px-3 py-2 font-medium">Dir</th>
                <th className="px-3 py-2 font-medium text-right">Vol</th>
                <th className="px-3 py-2 font-medium text-right">Entry</th>
                <th className="px-3 py-2 font-medium text-right">Exit</th>
                <th className="px-3 py-2 font-medium">Session</th>
                <th className="px-3 py-2 font-medium text-right">Duration</th>
                <th className="px-3 py-2 font-medium text-right">R</th>
                <th className="px-3 py-2 font-medium text-right">Net P/L</th>
                <th className="px-3 py-2 font-medium">Tags</th>
                <th className="px-3 py-2 font-medium">SS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t, idx) => {
                const plColor = t.netPL >= 0 ? "#00ff88" : "#ff3b30";
                const rColor = t.rMultiple >= 0 ? "#00ff88" : "#ff3b30";
                return (
                  <motion.tr
                    key={t.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(idx * 0.005, 0.3) }}
                    onClick={() => setSelectedTrade(t)}
                    className="cursor-pointer border-b border-border/50 row-hover"
                  >
                    <td className="px-3 py-1.5 text-muted-foreground">{t.ticket}</td>
                    <td className="px-3 py-1.5 font-bold text-foreground">{t.symbol}</td>
                    <td className="px-3 py-1.5">
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          t.direction === "BUY"
                            ? "bg-success/10 text-success"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {t.direction === "BUY" ? <ArrowUpRight size={9} /> : <ArrowDownRight size={9} />}
                        {t.direction}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-right text-foreground">{t.volume.toFixed(2)}</td>
                    <td className="px-3 py-1.5 text-right text-foreground">{t.entryPrice.toFixed(2)}</td>
                    <td className="px-3 py-1.5 text-right text-foreground">{t.exitPrice?.toFixed(2) ?? "—"}</td>
                    <td className="px-3 py-1.5">
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] uppercase tracking-wider"
                        style={{
                          color: getSessionColor(t.session),
                          background: `${getSessionColor(t.session)}15`,
                        }}
                      >
                        {t.session.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-right text-muted-foreground">
                      {t.durationMin >= 60
                        ? `${Math.floor(t.durationMin / 60)}h ${t.durationMin % 60}m`
                        : `${t.durationMin}m`}
                    </td>
                    <td className="px-3 py-1.5 text-right font-bold" style={{ color: rColor }}>
                      {t.rMultiple >= 0 ? "+" : ""}
                      {t.rMultiple.toFixed(2)}R
                    </td>
                    <td className="px-3 py-1.5 text-right font-bold" style={{ color: plColor }}>
                      {t.netPL >= 0 ? "+" : ""}
                      ${Math.abs(t.netPL).toFixed(0)}
                    </td>
                    <td className="px-3 py-1.5">
                      <div className="flex flex-wrap gap-1">
                        {t.tags.slice(0, 1).map((tag, i) => (
                          <span
                            key={i}
                            className="rounded border border-border bg-muted px-1 py-0.5 text-[9px] text-muted-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                        {t.tags.length > 1 && (
                          <span className="text-[9px] text-muted-foreground">
                            +{t.tags.length - 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-1.5">
                      {t.hasScreenshot ? (
                        <ImageIcon size={11} className="text-primary" />
                      ) : (
                        <span className="text-muted-foreground/40">—</span>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTrade && (
        <TradeDetailDrawer trade={selectedTrade} onClose={() => setSelectedTrade(null)} />
      )}
    </div>
  );
}

function getSessionColor(session: string): string {
  switch (session) {
    case "ASIAN": return "#a78bfa";
    case "LONDON": return "#00e5ff";
    case "OVERLAP": return "#00ff88";
    case "NEW_YORK": return "#ffc107";
    default: return "#6b7280";
  }
}

function Tile({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-mono text-lg font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function TradeDetailDrawer({ trade, onClose }: { trade: Trade; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg border border-primary/30 bg-card p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp size={14} color="#00e5ff" />
          <span className="font-mono text-sm font-bold text-foreground">
            Ticket #{trade.ticket}
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            · {trade.symbol} {trade.direction} {trade.volume.toFixed(2)} lot
          </span>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="font-mono text-[11px]">
          Close
        </Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Detail label="Entry Price" value={trade.entryPrice.toFixed(4)} />
        <Detail label="Exit Price" value={trade.exitPrice?.toFixed(4) ?? "Open"} />
        <Detail label="Net P/L" value={`$${trade.netPL.toFixed(2)}`} color={trade.netPL >= 0 ? "#00ff88" : "#ff3b30"} />
        <Detail label="R Multiple" value={`${trade.rMultiple.toFixed(2)}R`} color={trade.rMultiple >= 0 ? "#00ff88" : "#ff3b30"} />
        <Detail label="Commission" value={`-$${Math.abs(trade.commission).toFixed(2)}`} />
        <Detail label="Swap" value={`-$${Math.abs(trade.swap).toFixed(2)}`} />
        <Detail label="Pips" value={`${trade.pips}`} color={trade.pips >= 0 ? "#00ff88" : "#ff3b30"} />
        <Detail label="Strategy" value={trade.strategy ?? "—"} />
      </div>
      {trade.tags.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <Tag size={10} />
            Tags & Enrichment
          </div>
          <div className="flex flex-wrap gap-1.5">
            {trade.tags.map((tag, i) => (
              <span
                key={i}
                className="rounded border border-primary/30 bg-primary/5 px-2 py-0.5 font-mono text-[10px] text-primary"
              >
                {tag}
              </span>
            ))}
            {trade.emotions && (
              <span className="rounded border border-warning/30 bg-warning/5 px-2 py-0.5 font-mono text-[10px] text-warning">
                mood: {trade.emotions}
              </span>
            )}
            {trade.mistakes?.map((m, i) => (
              <span
                key={i}
                className="rounded border border-destructive/30 bg-destructive/5 px-2 py-0.5 font-mono text-[10px] text-destructive"
              >
                mistake: {m}
              </span>
            ))}
          </div>
        </div>
      )}
      {trade.notes && (
        <div className="mt-3 rounded border border-border bg-background/40 p-2.5">
          <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <Clock size={10} />
            Notes
          </div>
          <div className="font-mono text-[11px] text-foreground/90">{trade.notes}</div>
        </div>
      )}
    </motion.div>
  );
}

function Detail({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded border border-border bg-background/40 p-2">
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 font-mono text-xs font-bold" style={{ color: color ?? "#e7e7e7" }}>
        {value}
      </div>
    </div>
  );
}
