"use client";

import { useState } from "react";
import {
  Plus,
  RefreshCw,
  Power,
  Trash2,
  Settings2,
  Link as LinkIcon,
  Shield,
  Activity,
  Server,
  Zap,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { StatusDot } from "../StatusDot";
import { Sparkline } from "../Sparkline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/lib/store";
import type { MT5Account } from "@/lib/types";

interface AccountsViewProps {
  accounts: MT5Account[];
  onRefresh: () => void;
}

export function AccountsView({ accounts, onRefresh }: AccountsViewProps) {
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const showToast = useAppStore((s) => s.showToast);

  async function handleDisconnect(id: string, login: string) {
    if (!confirm(`Disconnect MT5 account ${login}? Credentials will be purged from our workers.`)) return;
    setDisconnectingId(id);
    try {
      const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("success", `Account ${login} disconnected`);
        onRefresh();
      } else {
        showToast("error", "Failed to disconnect account");
      }
    } catch {
      showToast("error", "Network error");
    }
    setDisconnectingId(null);
  }

  async function handleSync(id: string, login: string) {
    setSyncingId(id);
    try {
      const res = await fetch(`/api/accounts/${id}/sync`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.ok) {
        showToast("success", `Account ${login} synced`);
        onRefresh();
      } else {
        showToast("error", data.error ?? "Sync failed");
        onRefresh(); // Refresh to show ERROR status
      }
    } catch {
      showToast("error", "Network error during sync");
    }
    setSyncingId(null);
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 scroll-technical">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-mono text-lg font-bold text-foreground">
            MT5 Accounts
          </h2>
          <p className="font-mono text-[11px] text-muted-foreground">
            Multi-account synchronization · {accounts.length} accounts ·{" "}
            {accounts.filter((a) => a.status === "CONNECTED").length} live
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={onRefresh}
            className="border-border font-mono text-[11px]"
          >
            <RefreshCw size={12} />
            Refresh
          </Button>
          <Button
            onClick={() => setShowLinkDialog(true)}
            className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
            variant="outline"
          >
            <Plus size={14} />
            Link MT5 Account
          </Button>
        </div>
      </div>

      {/* Sync Health Summary */}
      <div className="grid grid-cols-4 gap-3">
        <SummaryStat
          label="Total Equity"
          value={`$${accounts
            .reduce((s, a) => s + a.equity, 0)
            .toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
          icon={<Zap size={14} color="#00e5ff" />}
        />
        <SummaryStat
          label="Open Positions"
          value={accounts.reduce((s, a) => s + a.openPositions, 0).toString()}
          icon={<Activity size={14} color="#00ff88" />}
        />
        <SummaryStat
          label="Floating P/L"
          value={`$${accounts
            .reduce((s, a) => s + a.floatingPL, 0)
            .toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
          icon={<Shield size={14} color="#ffc107" />}
        />
        <SummaryStat
          label="Avg Latency"
          value={`${Math.round(
            accounts.filter((a) => a.status !== "DISCONNECTED")
              .reduce((s, a, _, arr) => s + a.latencyMs / Math.max(arr.length, 1), 0)
          )}ms`}
          icon={<Server size={14} color="#a78bfa" />}
        />
      </div>

      {/* Account cards */}
      {accounts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card/50 p-12 text-center">
          <Server size={32} className="mx-auto text-muted-foreground" />
          <h3 className="mt-3 font-mono text-sm font-bold text-foreground">
            No MT5 accounts linked
          </h3>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            Link your first account to start monitoring your prop firm challenge
          </p>
          <Button
            onClick={() => setShowLinkDialog(true)}
            className="mt-4 bg-primary text-primary-foreground hover:bg-primary/80 font-mono text-[11px]"
          >
            <Plus size={12} />
            Link MT5 Account
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {accounts.map((acc, idx) => (
            <AccountCard
              key={acc.id}
              account={acc}
              index={idx}
              onDisconnect={() => handleDisconnect(acc.id, acc.login)}
              disconnecting={disconnectingId === acc.id}
              onSync={() => handleSync(acc.id, acc.login)}
              syncing={syncingId === acc.id}
            />
          ))}
        </div>
      )}

      <LinkAccountDialog
        open={showLinkDialog}
        onOpenChange={setShowLinkDialog}
        onLinked={() => {
          onRefresh();
          showToast("success", "MT5 account connected successfully");
        }}
      />
    </div>
  );
}

function SummaryStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {icon}
      </div>
      <div className="mt-1 font-mono text-lg font-bold text-foreground">
        {value}
      </div>
    </div>
  );
}

function AccountCard({
  account,
  index,
  onDisconnect,
  disconnecting,
  onSync,
  syncing,
}: {
  account: MT5Account;
  index: number;
  onDisconnect: () => void;
  disconnecting: boolean;
  onSync: () => void;
  syncing: boolean;
}) {
  const statusKey = account.status.toLowerCase() as Parameters<
    typeof StatusDot
  >[0]["status"];
  const sparkData = Array.from({ length: 30 }, (_, i) => {
    const seed = (account.login.charCodeAt(0) + i) % 100;
    return account.balance + (seed - 50) * 80;
  });
  const plColor = account.floatingPL >= 0 ? "#00ff88" : "#ff3b30";
  const isError = account.status === "ERROR";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="rounded-lg border border-border bg-card p-4 glow-border"
      style={isError ? { borderColor: "rgba(255, 59, 48, 0.4)" } : undefined}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-md border ${
              account.status === "CONNECTED"
                ? "border-success/40 bg-success/5"
                : account.status === "DELAYED"
                ? "border-warning/40 bg-warning/5"
                : account.status === "SYNCING"
                ? "border-primary/40 bg-primary/5"
                : "border-border bg-muted"
            }`}
          >
            <span className="font-mono text-xs font-bold text-foreground">
              {account.broker.slice(0, 2).toUpperCase()}
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-foreground">
                {account.login}
              </span>
              <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                {account.phase.replace("_", " ")}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
              {account.broker} · {account.server}
            </div>
          </div>
        </div>
        <StatusDot status={statusKey} label={account.status} />
      </div>

      {/* Balance / Equity / P/L */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            Balance
          </div>
          <div className="font-mono text-sm font-bold text-foreground">
            ${account.balance.toLocaleString("en-US", { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            Equity
          </div>
          <div className="font-mono text-sm font-bold text-foreground">
            ${account.equity.toLocaleString("en-US", { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            Floating P/L
          </div>
          <div
            className="font-mono text-sm font-bold"
            style={{ color: plColor }}
          >
            {account.floatingPL >= 0 ? "+" : ""}
            {account.floatingPL.toLocaleString("en-US", { maximumFractionDigits: 0 })}
          </div>
        </div>
      </div>

      {/* Sparkline */}
      <div className="mt-3 flex items-center justify-between">
        <Sparkline data={sparkData} width={180} height={36} color="#00e5ff" />
        <div className="text-right">
          <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            Latency
          </div>
          <div
            className="font-mono text-xs font-bold"
            style={{
              color:
                account.latencyMs < 100
                  ? "#00ff88"
                  : account.latencyMs < 300
                  ? "#ffc107"
                  : account.latencyMs === 0
                  ? "#6b7280"
                  : "#ff3b30",
            }}
          >
            {account.latencyMs > 0 ? `${account.latencyMs}ms` : "—"}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
          <span>{account.openPositions} positions</span>
          <span>·</span>
          <span>Leverage 1:{account.leverage}</span>
          <span>·</span>
          <span>{account.propFirm.replace(/_/g, " ")}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground hover:text-primary"
            onClick={onSync}
            disabled={syncing}
            title="Re-sync from MT5"
          >
            {syncing ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <RefreshCw size={12} />
            )}
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-warning">
            <Power size={12} />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground">
            <Settings2 size={12} />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={onDisconnect}
            disabled={disconnecting}
            title="Disconnect"
          >
            {disconnecting ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Trash2 size={12} />
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

function LinkAccountDialog({
  open,
  onOpenChange,
  onLinked,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onLinked: () => void;
}) {
  const showToast = useAppStore((s) => s.showToast);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    login: "",
    password: "",
    server: "",
    broker: "",
    phase: "PHASE_1",
    startingBalance: "10000",
    leverage: "100",
    ruleSetId: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: form.login,
          password: form.password,
          server: form.server,
          broker: form.broker || "Custom Broker",
          propFirm: "CUSTOM",
          phase: form.phase,
          startingBalance: parseFloat(form.startingBalance) || 10000,
          leverage: parseInt(form.leverage) || 100,
          ruleSetId: form.ruleSetId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.ok === false) {
        // Surface real MT5 connection errors from the bridge
        const errMsg = data.error ?? "Failed to link account. Check your MT5 credentials and try again.";
        setError(errMsg);
        setLoading(false);
        return;
      }
      setForm({
        login: "", password: "", server: "", broker: "",
        phase: "PHASE_1",
        startingBalance: "10000", leverage: "100",
        ruleSetId: "",
      });
      setLoading(false);
      onOpenChange(false);
      onLinked();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border text-foreground max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-mono text-base flex items-center gap-2">
            <LinkIcon size={14} color="#00e5ff" />
            Link MT5 Account
          </DialogTitle>
        </DialogHeader>

        <div className="rounded-md border border-warning/30 bg-warning/5 p-2.5">
          <div className="flex items-start gap-2">
            <Shield size={14} color="#ffc107" className="mt-0.5" />
            <div className="font-mono text-[10px] leading-relaxed text-warning/90">
              Credentials are AES-256-GCM encrypted at rest. Passwords are never
              logged, never transmitted to the client, and never exposed in
              API responses. Disconnect anytime to purge from our workers.
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
            <AlertCircle size={14} color="#ff3b30" className="mt-0.5" />
            <div className="font-mono text-[11px] text-destructive">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                MT5 Login <span className="text-destructive">*</span>
              </Label>
              <Input
                required
                value={form.login}
                onChange={(e) => setForm({ ...form, login: e.target.value })}
                placeholder="e.g. 51248873"
                className="bg-background border-border font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                Password <span className="text-destructive">*</span>
              </Label>
              <Input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="bg-background border-border font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                Server Name <span className="text-destructive">*</span>
              </Label>
              <Input
                required
                value={form.server}
                onChange={(e) => setForm({ ...form, server: e.target.value })}
                placeholder="e.g. FTMO-Server2"
                className="bg-background border-border font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                Broker Name
              </Label>
              <Input
                value={form.broker}
                onChange={(e) => setForm({ ...form, broker: e.target.value })}
                placeholder="Any MT5 broker (free text)"
                className="bg-background border-border font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                Account Type
              </Label>
              <Select value={form.phase} onValueChange={(v) => setForm({ ...form, phase: v })}>
                <SelectTrigger className="bg-background border-border font-mono text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PHASE_1">Phase 1 (Challenge)</SelectItem>
                  <SelectItem value="PHASE_2">Phase 2 (Verification)</SelectItem>
                  <SelectItem value="FUNDED">Funded</SelectItem>
                  <SelectItem value="PERSONAL">Personal Account</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                Rule Profile (optional)
              </Label>
              <Select
                value={form.ruleSetId || "__custom__"}
                onValueChange={(v) => setForm({ ...form, ruleSetId: v === "__custom__" ? "" : v })}
              >
                <SelectTrigger className="bg-background border-border font-mono text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__custom__">Custom — configure manually</SelectItem>
                  <SelectItem value="tpl-ftmo-100k">FTMO-style (5%/10%)</SelectItem>
                  <SelectItem value="tpl-5ers-50k">5ers-style ($1000/$2500)</SelectItem>
                  <SelectItem value="tpl-fundingpips-25k">Funding Pips-style (5%/8%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                Starting Balance
              </Label>
              <Input
                type="number"
                value={form.startingBalance}
                onChange={(e) => setForm({ ...form, startingBalance: e.target.value })}
                className="bg-background border-border font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider">
                Leverage
              </Label>
              <Select value={form.leverage} onValueChange={(v) => setForm({ ...form, leverage: v })}>
                <SelectTrigger className="bg-background border-border font-mono text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">1:30</SelectItem>
                  <SelectItem value="50">1:50</SelectItem>
                  <SelectItem value="100">1:100</SelectItem>
                  <SelectItem value="200">1:200</SelectItem>
                  <SelectItem value="500">1:500</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} type="button">
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-primary text-primary-foreground hover:bg-primary/80"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Encrypting & connecting...
                </>
              ) : (
                <>
                  <LinkIcon size={14} />
                  Connect & Sync
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
