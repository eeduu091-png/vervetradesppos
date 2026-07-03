"use client";

import {
  LayoutDashboard,
  Wallet,
  ShieldCheck,
  BookOpen,
  BarChart3,
  Brain,
  Server,
  Zap,
  Settings,
  ShieldAlert,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import type { ViewKey } from "@/lib/types";

interface SidebarProps {
  active: ViewKey;
  onSelect: (v: ViewKey) => void;
  healthScore: number;
  accountCount: number;
  isAdmin?: boolean;
  showSettings?: boolean;
}

interface NavItem {
  key: ViewKey | "settings";
  label: string;
  Icon: typeof LayoutDashboard;
  badge?: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: "command", label: "Command Center", Icon: LayoutDashboard },
  { key: "accounts", label: "MT5 Accounts", Icon: Wallet },
  { key: "rules", label: "Rule Engine", Icon: ShieldCheck },
  { key: "journal", label: "Trade Journal", Icon: BookOpen },
  { key: "analytics", label: "Analytics & DNA", Icon: BarChart3 },
  { key: "coach", label: "AI Coach", Icon: Brain },
  { key: "admin", label: "Admin Portal", Icon: Server, adminOnly: true },
];

export function Sidebar({
  active,
  onSelect,
  healthScore,
  accountCount,
  isAdmin,
  showSettings,
}: SidebarProps) {
  const { data: session } = useSession();
  const healthColor =
    healthScore >= 65 ? "#00ff88" : healthScore >= 45 ? "#ffc107" : "#ff3b30";

  // Real user identity from session
  const userName = session?.user?.name ?? session?.user?.email?.split("@")[0] ?? "User";
  const userEmail = session?.user?.email ?? "";
  const userInitials = userName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
  const userPlan = (session?.user?.plan ?? "FREE").toString();

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-sidebar">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2.5 border-b border-border px-4">
        <div className="relative flex h-8 w-8 items-center justify-center rounded-md border border-primary/40 bg-primary/5">
          <Zap size={16} color="#00e5ff" strokeWidth={2.5} />
          <div
            className="absolute inset-0 rounded-md"
            style={{ boxShadow: "inset 0 0 8px rgba(0, 229, 255, 0.2)" }}
          />
        </div>
        <div className="flex flex-col leading-none">
          <span className="font-mono text-sm font-bold tracking-wider text-foreground">
            VERVE
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-primary/80">
            PropOS
          </span>
        </div>
      </div>

      {/* Health Score Pill */}
      <div className="border-b border-border px-3 py-3">
        <div className="rounded-md border border-border bg-card/50 p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Account Health
            </span>
            <span
              className="font-mono text-xs font-bold"
              style={{ color: healthColor }}
            >
              {healthScore}
            </span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${healthScore}%`,
                backgroundColor: healthColor,
                boxShadow: `0 0 6px ${healthColor}aa`,
              }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              {accountCount} accounts linked
            </span>
            <span
              className="font-mono text-[9px] uppercase tracking-wider"
              style={{ color: healthColor }}
            >
              ACTIVE
            </span>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-2 scroll-technical">
        <div className="mb-1.5 px-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground/60">
          Operations
        </div>
        <ul className="space-y-0.5">
          {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => {
            const isActive = active === item.key;
            const Icon = item.Icon;
            return (
              <li key={item.key}>
                <button
                  onClick={() => onSelect(item.key as ViewKey)}
                  className={cn(
                    "group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-all",
                    isActive
                      ? "bg-primary/10 text-primary glow-border-active"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  )}
                >
                  <Icon
                    size={15}
                    strokeWidth={2}
                    color={isActive ? "#00e5ff" : undefined}
                    className="shrink-0"
                  />
                  <span className="flex-1 font-mono text-xs font-medium uppercase tracking-wide">
                    {item.label}
                  </span>
                  {item.badge && (
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[9px] font-bold",
                        isActive
                          ? "bg-primary/20 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                  {item.adminOnly && (
                    <ShieldAlert
                      size={10}
                      color={isActive ? "#00e5ff" : "#6b7280"}
                      className="shrink-0"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Settings + Footer */}
      <div className="border-t border-border p-2">
        {showSettings && (
          <button
            onClick={() => onSelect("settings" as ViewKey)}
            className={cn(
              "group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-all",
              active === ("settings" as ViewKey)
                ? "bg-primary/10 text-primary glow-border-active"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
            )}
          >
            <Settings
              size={15}
              strokeWidth={2}
              color={active === ("settings" as ViewKey) ? "#00e5ff" : undefined}
              className="shrink-0"
            />
            <span className="flex-1 font-mono text-xs font-medium uppercase tracking-wide">
              Settings
            </span>
          </button>
        )}
        <div className="mt-2 flex items-center gap-2.5 rounded-md px-2 py-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-muted text-[10px] font-bold text-foreground">
            {userInitials || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-mono text-[11px] font-medium text-foreground">
              {userName}
            </div>
            <div className="truncate font-mono text-[9px] text-muted-foreground">
              {userPlan} · {userEmail}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
