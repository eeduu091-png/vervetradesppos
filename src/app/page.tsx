"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useAppStore, type AppView } from "@/lib/store";
import { LandingScreen } from "@/components/auth/LandingScreen";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { SignupScreen } from "@/components/auth/SignupScreen";
import { VerifyEmailScreen } from "@/components/auth/VerifyEmailScreen";
import { OnboardingScreen } from "@/components/auth/OnboardingScreen";
import { Sidebar } from "@/components/verve/Sidebar";
import { CommandBar } from "@/components/verve/CommandBar";
import { DashboardView } from "@/components/verve/views/DashboardView";
import { AccountsView } from "@/components/verve/views/AccountsView";
import { RulesView } from "@/components/verve/views/RulesView";
import { JournalView } from "@/components/verve/views/JournalView";
import { AnalyticsView } from "@/components/verve/views/AnalyticsView";
import { CoachView } from "@/components/verve/views/CoachView";
import { AdminView } from "@/components/verve/views/AdminView";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import {
  MOCK_ACTIVITY,
  MOCK_TRADES,
  PROP_RULE_TEMPLATES,
  evaluateRules,
  computeHealthScore,
  overallRiskState,
} from "@/lib/mock-data";
import type { MT5Account, ViewKey } from "@/lib/types";
import { Loader2, Zap, AlertTriangle } from "lucide-react";

const VIEW_LABELS: Record<ViewKey, string> = {
  command: "Command Center",
  accounts: "MT5 Accounts",
  rules: "Rule Engine",
  journal: "Trade Journal",
  analytics: "Analytics & DNA",
  coach: "AI Coach",
  admin: "Admin Portal",
};

export default function Home() {
  const { data: session, status } = useSession();
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const toast = useAppStore((s) => s.toast);
  const clearToast = useAppStore((s) => s.clearToast);

  const [accounts, setAccounts] = useState<MT5Account[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(true);

  // Auto-clear toast after 3.5s
  useEffect(() => {
    if (toast) {
      const t = setTimeout(clearToast, 3500);
      return () => clearTimeout(t);
    }
  }, [toast, clearToast]);

  // Fetch real accounts when authenticated
  useEffect(() => {
    if (status === "authenticated") {
      const isAdmin = session?.user?.role === "ADMIN";
      // If user is on a public view, send them to command center (or admin portal for admins)
      if (["landing", "login", "signup", "verify-email"].includes(view)) {
        // Check if user has accounts — if not, send to onboarding (admins skip onboarding)
        fetch("/api/accounts")
          .then((r) => r.json())
          .then((data) => {
            const accs = (data.accounts ?? []).map(transformAccount);
            setAccounts(accs);
            setAccountsLoading(false);
            if (accs.length === 0 && !isAdmin) {
              setView("onboarding");
            } else if (isAdmin) {
              setView("admin");
            } else {
              setView("command");
            }
          })
          .catch(() => {
            setAccountsLoading(false);
            setView(isAdmin ? "admin" : "command");
          });
      } else {
        // Refresh accounts in background
        fetch("/api/accounts")
          .then((r) => r.json())
          .then((data) => {
            setAccounts((data.accounts ?? []).map(transformAccount));
            setAccountsLoading(false);
          })
          .catch(() => setAccountsLoading(false));
      }
    }
  }, [status, session?.user?.email]);

  // Show loading state while session is being checked
  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-primary" />
          <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Loading Verve Trades...
          </div>
        </div>
      </div>
    );
  }

  // ===== Unauthenticated flow =====
  if (status === "unauthenticated") {
    return (
      <>
        {view === "landing" && <LandingScreen />}
        {view === "login" && <LoginScreen />}
        {view === "signup" && <SignupScreen />}
        {view === "verify-email" && <VerifyEmailScreen />}
        {!["landing", "login", "signup", "verify-email"].includes(view) && (
          <LandingScreen />
        )}
        <ToastOverlay />
      </>
    );
  }

  // ===== Authenticated flow =====
  // Onboarding is full-screen
  if (view === "onboarding") {
    return (
      <>
        <OnboardingScreen />
        <ToastOverlay />
      </>
    );
  }

  // Determine effective view
  const isAdmin = session?.user?.role === "ADMIN";
  const effectiveView: AppView = view;
  const isSettings = view === "settings";

  // Validate admin view access
  if (effectiveView === "admin" && !isAdmin) {
    setView("command");
    return null;
  }

  // The primary account for the dashboard
  const primaryAccount =
    accounts.find((a) => a.status === "CONNECTED") ?? accounts[0] ?? null;

  // Use rule template matching the account's ruleSetId (if set). If no rule profile
  // is attached, we show no rule evaluations (real empty state) rather than fake ones.
  const activeRuleSet =
    PROP_RULE_TEMPLATES.find((t) => t.id === primaryAccount?.ruleSetId) ??
    (primaryAccount?.ruleSetId
      ? PROP_RULE_TEMPLATES.find((t) => t.firm === primaryAccount.propFirm)
      : null) ??
    null;

  const ruleEvals = primaryAccount && activeRuleSet
    ? evaluateRules(primaryAccount, activeRuleSet, 0, 0, 0)
    : [];

  const healthScore = ruleEvals.length > 0 ? computeHealthScore(ruleEvals) : 100;
  const overallState = ruleEvals.length > 0 ? overallRiskState(ruleEvals) : "SAFE";

  // Onboarding or empty state when no accounts (admin skips this).
  // Note: view === "onboarding" is already handled above (early return),
  // so at this point view is guaranteed to be something else.
  if (!accountsLoading && accounts.length === 0 && !isAdmin) {
    return (
      <>
        <OnboardingScreen />
        <ToastOverlay />
      </>
    );
  }

  if (accountsLoading || (!primaryAccount && !isAdmin)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-primary" />
          <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Loading your command center...
          </div>
        </div>
        <ToastOverlay />
      </div>
    );
  }

  // Admin with no accounts — show admin portal directly (or whichever view they picked)
  if (isAdmin && !primaryAccount) {
    return (
      <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
        <div className="pointer-events-none fixed inset-0 grid-overlay" />
        <Sidebar
          active={effectiveView as ViewKey}
          onSelect={(v) => setView(v as AppView)}
          healthScore={100}
          accountCount={accounts.length}
          isAdmin={isAdmin}
          showSettings
        />
        <div className="relative flex flex-1 flex-col overflow-hidden">
          <CommandBar
            latencyMs={0}
            accountStatus="disconnected"
            activeViewLabel={VIEW_LABELS[effectiveView as ViewKey] ?? "Admin"}
          />
          <main className="flex-1 overflow-hidden">
            {effectiveView === "admin" && <AdminView />}
            {effectiveView === "settings" && <SettingsScreen />}
            {effectiveView !== "admin" && effectiveView !== "settings" && (
              <div className="flex h-full items-center justify-center p-8 text-center">
                <div>
                  <AlertTriangle size={32} className="mx-auto text-muted-foreground" />
                  <h3 className="mt-3 font-mono text-sm font-bold text-foreground">
                    No MT5 accounts linked
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    Link an MT5 account from the Accounts view to access this page as an admin.
                  </p>
                </div>
              </div>
            )}
          </main>
        </div>
        <ToastOverlay />
      </div>
    );
  }

  // Settings view (full app shell but no nav active)
  if (isSettings) {
    return (
      <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
        <div className="pointer-events-none fixed inset-0 grid-overlay" />
        <Sidebar
          active="command"
          onSelect={(v) => setView(v as AppView)}
          healthScore={healthScore}
          accountCount={accounts.length}
          showSettings
        />
        <div className="relative flex flex-1 flex-col overflow-hidden">
          <CommandBar
            latencyMs={primaryAccount.latencyMs}
            accountStatus={
              primaryAccount.status.toLowerCase() as "connected" | "syncing" | "delayed" | "disconnected" | "error"
            }
            activeViewLabel="Settings"
          />
          <main className="flex-1 overflow-hidden">
            <SettingsScreen />
          </main>
        </div>
        <ToastOverlay />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 grid-overlay" />
      <Sidebar
        active={effectiveView as ViewKey}
        onSelect={(v) => setView(v as AppView)}
        healthScore={healthScore}
        accountCount={accounts.length}
        isAdmin={isAdmin}
        showSettings
      />
      <div className="relative flex flex-1 flex-col overflow-hidden">
        <CommandBar
          latencyMs={primaryAccount.latencyMs}
          accountStatus={
            primaryAccount.status.toLowerCase() as "connected" | "syncing" | "delayed" | "disconnected" | "error"
          }
          activeViewLabel={VIEW_LABELS[effectiveView as ViewKey] ?? "Dashboard"}
        />
        <main className="flex-1 overflow-hidden">
          {effectiveView === "command" && (
            <DashboardView
              account={primaryAccount}
              ruleEvals={ruleEvals}
              healthScore={healthScore}
              overallState={overallState}
              activity={[]}
              tradingDaysCompleted={0}
              passProbability={ruleEvals.length > 0 ? 50 : 0}
            />
          )}
          {effectiveView === "accounts" && (
            <AccountsView accounts={accounts} onRefresh={() => {
              fetch("/api/accounts")
                .then((r) => r.json())
                .then((data) => setAccounts((data.accounts ?? []).map(transformAccount)));
            }} />
          )}
          {effectiveView === "rules" && (
            <RulesView ruleEvals={ruleEvals} activeRuleSet={activeRuleSet ?? PROP_RULE_TEMPLATES[0]} />
          )}
          {effectiveView === "journal" && <JournalView trades={[]} />}
          {effectiveView === "analytics" && <AnalyticsView />}
          {effectiveView === "coach" && <CoachView />}
          {effectiveView === "admin" && isAdmin && <AdminView />}
        </main>
      </div>
      <ToastOverlay />
    </div>
  );
}

// Transform API account shape to UI shape
function transformAccount(a: Record<string, unknown>): MT5Account {
  return {
    id: a.id as string,
    login: a.login as string,
    server: a.server as string,
    broker: a.broker as string,
    status: a.status as MT5Account["status"],
    latencyMs: a.status === "CONNECTED" ? 42 : a.status === "SYNCING" ? 0 : 0,
    balance: a.balance as number,
    equity: a.equity as number,
    margin: a.margin as number,
    freeMargin: a.freeMargin as number,
    marginLevel: a.marginLevel as number,
    floatingPL: a.floatingPL as number,
    currency: a.currency as string,
    leverage: a.leverage as number,
    phase: a.phase as MT5Account["phase"],
    propFirm: a.propFirm as MT5Account["propFirm"],
    startingBalance: a.startingBalance as number,
    ruleSetId: (a.ruleSetId as string | null | undefined) ?? null,
    connectedAt: a.connectedAt as string,
    lastTickAt: a.lastTickAt as string,
    openPositions: 0,
  };
}

function ToastOverlay() {
  const toast = useAppStore((s) => s.toast);
  if (!toast) return null;

  const config = {
    success: { color: "#00ff88", bg: "rgba(0, 255, 136, 0.1)", border: "rgba(0, 255, 136, 0.3)" },
    error: { color: "#ff3b30", bg: "rgba(255, 59, 48, 0.1)", border: "rgba(255, 59, 48, 0.3)" },
    info: { color: "#00e5ff", bg: "rgba(0, 229, 255, 0.1)", border: "rgba(0, 229, 255, 0.3)" },
  }[toast.type];

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50">
      <div
        className="pointer-events-auto flex items-center gap-2.5 rounded-md border px-4 py-3 backdrop-blur-md"
        style={{
          background: config.bg,
          borderColor: config.border,
          color: config.color,
        }}
      >
        {toast.type === "success" ? (
          <Zap size={14} color={config.color} />
        ) : (
          <AlertTriangle size={14} color={config.color} />
        )}
        <span className="font-mono text-xs font-bold">{toast.message}</span>
      </div>
    </div>
  );
}
