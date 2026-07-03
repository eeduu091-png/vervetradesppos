"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Globe,
  AlertTriangle,
  Clock,
  Wifi,
  Bell,
  Search,
  ChevronRight,
} from "lucide-react";
import { StatusDot } from "./StatusDot";
import { MOCK_NEWS } from "@/lib/mock-data";

interface CommandBarProps {
  latencyMs: number;
  accountStatus: "connected" | "syncing" | "delayed" | "disconnected" | "error";
  activeViewLabel: string;
}

function useUtcClock() {
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function sessionForHour(hourUtc: number): { name: string; color: string } {
  if (hourUtc >= 0 && hourUtc < 7) return { name: "ASIAN", color: "#a78bfa" };
  if (hourUtc >= 7 && hourUtc < 12) return { name: "LONDON", color: "#00e5ff" };
  if (hourUtc >= 12 && hourUtc < 17) return { name: "LONDON/NY OVERLAP", color: "#00ff88" };
  return { name: "NEW YORK", color: "#ffc107" };
}

export function CommandBar({
  latencyMs,
  accountStatus,
  activeViewLabel,
}: CommandBarProps) {
  const now = useUtcClock();
  const hourUtc = now ? now.getUTCHours() : 0;
  const session = sessionForHour(hourUtc);

  // Find next high-impact news
  const nextHighNews = MOCK_NEWS.find(
    (n) => n.impact === "HIGH" && now && new Date(n.time).getTime() > now.getTime()
  );
  const newsCountdown = (() => {
    if (!nextHighNews || !now) return null;
    const diff = new Date(nextHighNews.time).getTime() - now.getTime();
    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    return { hrs, m: Math.max(0, m), title: nextHighNews.title };
  })();

  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border bg-card/50 px-4 glass">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 font-mono text-xs">
        <span className="text-muted-foreground">VERVE</span>
        <ChevronRight size={12} className="text-muted-foreground/50" />
        <span className="font-semibold text-foreground">{activeViewLabel}</span>
      </div>

      <div className="h-5 w-px bg-border" />

      {/* Latency */}
      <div className="flex items-center gap-1.5">
        <Wifi
          size={12}
          color={latencyMs < 100 ? "#00ff88" : latencyMs < 300 ? "#ffc107" : "#ff3b30"}
        />
        <span className="font-mono text-[11px] text-muted-foreground">MT5</span>
        <span
          className="font-mono text-xs font-semibold"
          style={{ color: latencyMs < 100 ? "#00ff88" : latencyMs < 300 ? "#ffc107" : "#ff3b30" }}
        >
          {latencyMs}ms
        </span>
      </div>

      <div className="h-5 w-px bg-border" />

      {/* Sync status */}
      <StatusDot status={accountStatus} label={accountStatus.toUpperCase()} />

      <div className="h-5 w-px bg-border" />

      {/* Market Session */}
      <div className="flex items-center gap-1.5">
        <Globe size={12} style={{ color: session.color }} />
        <span className="font-mono text-[11px] text-muted-foreground">SESSION</span>
        <span
          className="font-mono text-xs font-semibold"
          style={{ color: session.color }}
        >
          {session.name}
        </span>
      </div>

      <div className="h-5 w-px bg-border" />

      {/* UTC Clock */}
      <div className="flex items-center gap-1.5">
        <Clock size={12} className="text-muted-foreground" />
        <span className="font-mono text-[11px] text-muted-foreground">UTC</span>
        <span className="font-mono text-xs font-semibold text-foreground">
          {now
            ? `${String(now.getUTCHours()).padStart(2, "0")}:${String(
                now.getUTCMinutes()
              ).padStart(2, "0")}:${String(now.getUTCSeconds()).padStart(2, "0")}`
            : "--:--:--"}
        </span>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* News countdown */}
      {newsCountdown && (
        <div className="flex items-center gap-1.5 rounded-md border border-warning/30 bg-warning/5 px-2 py-1">
          <AlertTriangle size={12} color="#ffc107" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-warning">
            NEWS
          </span>
          <span className="font-mono text-[11px] text-foreground/90">
            {newsCountdown.title.length > 22
              ? newsCountdown.title.slice(0, 22) + "..."
              : newsCountdown.title}
          </span>
          <span className="font-mono text-xs font-bold text-warning">
            {String(newsCountdown.hrs).padStart(2, "0")}:
            {String(newsCountdown.m).padStart(2, "0")}
          </span>
        </div>
      )}

      {/* Search */}
      <button className="flex h-7 items-center gap-2 rounded-md border border-border bg-background/50 px-2.5 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
        <Search size={12} />
        <span className="font-mono text-[11px]">Search...</span>
        <kbd className="rounded border border-border bg-muted px-1 font-mono text-[9px]">
          ⌘K
        </kbd>
      </button>

      {/* Notifications */}
      <button className="relative flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
        <Bell size={13} />
        <span
          className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warning"
          style={{ boxShadow: "0 0 4px #ffc107" }}
        />
      </button>

      {/* Live activity indicator */}
      <div className="flex items-center gap-1.5 rounded-md border border-success/30 bg-success/5 px-2 py-1">
        <Activity size={12} color="#00ff88" className="blink-soft" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-success">
          LIVE
        </span>
      </div>
    </header>
  );
}
