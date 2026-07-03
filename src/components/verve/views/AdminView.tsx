"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Server,
  ShieldCheck,
  ScrollText,
  CreditCard,
  Activity,
  Cpu,
  HardDrive,
  Clock,
  Plus,
  MoreHorizontal,
  Ban,
  KeyRound,
  Eye,
  CheckCircle2,
  Loader2,
  Trash2,
  Power,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { StatusDot } from "../StatusDot";
import { useAppStore } from "@/lib/store";

type AdminTab = "users" | "workers" | "templates" | "billing" | "audit";

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  plan: string;
  role: string;
  status: string;
  emailVerified: boolean;
  lastLogin: string | null;
  lastLoginIp: string | null;
  joinedAt: string;
  accountsLinked: number;
}

interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  ip: string | null;
  details: string;
}

interface MT5Worker {
  id: string;
  name: string;
  region: string;
  status: string;
  connections: number;
  maxConnections: number;
  cpuPct: number;
  memPct: number;
  uptimeHrs: number;
}

export function AdminView() {
  const [tab, setTab] = useState<AdminTab>("users");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [workers, setWorkers] = useState<MT5Worker[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(() => {
    fetch("/api/admin/users")
      .then((r) => r.json())
      .then((data) => {
        setUsers(data.users ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const fetchLogs = useCallback(() => {
    fetch("/api/admin/audit")
      .then((r) => r.json())
      .then((data) => setLogs(data.logs ?? []))
      .catch(() => {});
  }, []);

  const fetchWorkers = useCallback(() => {
    fetch("/api/admin/workers")
      .then((r) => r.json())
      .then((data) => setWorkers(data.workers ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchLogs();
    fetchWorkers();
  }, [fetchUsers, fetchLogs, fetchWorkers]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-4">
      {/* Header */}
      <div>
        <h2 className="font-mono text-lg font-bold text-foreground">
          Admin & Operations Portal
        </h2>
        <p className="font-mono text-[11px] text-muted-foreground">
          System administration · MT5 bridge monitoring · Billing · Audit logs
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        <TabButton active={tab === "users"} onClick={() => setTab("users")} icon={<Users size={12} />}>
          Users
        </TabButton>
        <TabButton active={tab === "workers"} onClick={() => setTab("workers")} icon={<Server size={12} />}>
          MT5 Bridge
        </TabButton>
        <TabButton active={tab === "templates"} onClick={() => setTab("templates")} icon={<ShieldCheck size={12} />}>
          Rule Templates
        </TabButton>
        <TabButton active={tab === "billing"} onClick={() => setTab("billing")} icon={<CreditCard size={12} />}>
          Billing
        </TabButton>
        <TabButton active={tab === "audit"} onClick={() => setTab("audit")} icon={<ScrollText size={12} />}>
          Audit Logs
        </TabButton>
      </div>

      <div className="flex-1 overflow-y-auto scroll-technical">
        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 size={20} className="animate-spin text-primary" />
          </div>
        ) : (
          <>
            {tab === "users" && <UsersPanel users={users} onRefresh={fetchUsers} />}
            {tab === "workers" && <WorkersPanel workers={workers} />}
            {tab === "templates" && <TemplatesPanel />}
            {tab === "billing" && <BillingPanel />}
            {tab === "audit" && <AuditPanel logs={logs} onRefresh={fetchLogs} />}
          </>
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 border-b-2 px-3 py-2 font-mono text-[11px] font-medium uppercase tracking-wider transition-colors ${
        active
          ? "border-primary text-primary"
          : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

// =============================================================
// USERS PANEL — real data + real actions
// =============================================================
function UsersPanel({
  users,
  onRefresh,
}: {
  users: AdminUser[];
  onRefresh: () => void;
}) {
  const showToast = useAppStore((s) => s.showToast);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<{ email: string; password: string } | null>(null);

  async function act(id: string, email: string, action: "suspend" | "activate" | "reset_password" | "delete") {
    const confirmMsg = {
      suspend: `Suspend ${email}? They will be signed out immediately.`,
      activate: `Re-activate ${email}?`,
      reset_password: `Reset password for ${email}? A temporary password will be generated.`,
      delete: `DELETE ${email}? This is permanent and cannot be undone.`,
    }[action];
    if (!confirm(confirmMsg)) return;

    setBusyId(id);
    try {
      if (action === "delete") {
        const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
        if (res.ok) {
          showToast("success", `User ${email} deleted`);
        } else {
          showToast("error", "Failed to delete user");
        }
      } else {
        const res = await fetch(`/api/admin/users/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = await res.json();
        if (res.ok) {
          if (action === "reset_password" && data.tempPassword) {
            setTempPassword({ email, password: data.tempPassword });
          } else {
            showToast("success", `Action '${action}' completed on ${email}`);
          }
        } else {
          showToast("error", data.error ?? "Action failed");
        }
      }
      onRefresh();
    } catch {
      showToast("error", "Network error");
    }
    setBusyId(null);
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <StatTile label="Total Users" value={users.length.toString()} icon={<Users size={12} />} color="#00e5ff" />
        <StatTile label="Active" value={users.filter(u => u.status === "ACTIVE").length.toString()} icon={<Activity size={12} />} color="#00ff88" />
        <StatTile label="Paying (PRO+ENT)" value={users.filter(u => u.plan !== "FREE").length.toString()} icon={<CreditCard size={12} />} color="#a78bfa" />
        <StatTile label="Suspended" value={users.filter(u => u.status === "SUSPENDED").length.toString()} icon={<Ban size={12} />} color="#ff3b30" />
      </div>

      {tempPassword && (
        <div className="rounded-lg border border-warning/40 bg-warning/10 p-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-warning">
                Temporary Password Generated
              </div>
              <div className="mt-1 font-mono text-[11px] text-foreground">
                User: <span className="font-bold">{tempPassword.email}</span>
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-warning">
                {tempPassword.password}
              </div>
              <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                Send this to the user securely. They will be prompted to change it on next login.
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setTempPassword(null)}
              className="font-mono text-[10px]"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full font-mono text-[11px]">
          <thead>
            <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-3 py-2 font-medium">User</th>
              <th className="px-3 py-2 font-medium">Plan</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium text-right">Accounts</th>
              <th className="px-3 py-2 font-medium">Last Login</th>
              <th className="px-3 py-2 font-medium">IP</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border/50 row-hover">
                <td className="px-3 py-2">
                  <div className="font-bold text-foreground">{u.name ?? u.email}</div>
                  <div className="text-[10px] text-muted-foreground">{u.email}</div>
                  {u.role === "ADMIN" && (
                    <span className="mt-0.5 inline-block rounded border border-primary/30 bg-primary/10 px-1 py-0.5 text-[9px] font-bold uppercase text-primary">
                      Admin
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      u.plan === "ENTERPRISE"
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : u.plan === "PRO"
                        ? "border-success/30 bg-success/10 text-success"
                        : "border-border bg-muted text-muted-foreground"
                    }`}
                  >
                    {u.plan}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <StatusDot
                    status={
                      u.status === "ACTIVE"
                        ? "connected"
                        : u.status === "TRIALING"
                        ? "syncing"
                        : "error"
                    }
                    label={u.status}
                  />
                </td>
                <td className="px-3 py-2 text-right text-foreground">{u.accountsLinked}</td>
                <td className="px-3 py-2 text-muted-foreground">
                  {u.lastLogin
                    ? `${new Date(u.lastLogin).toLocaleDateString("en-GB")} ${new Date(u.lastLogin).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                    : "Never"}
                </td>
                <td className="px-3 py-2 text-muted-foreground">{u.lastLoginIp ?? "—"}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-1">
                    {busyId === u.id ? (
                      <Loader2 size={11} className="animate-spin text-primary" />
                    ) : (
                      <>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-primary" title="View details">
                          <Eye size={11} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-muted-foreground hover:text-warning"
                          title="Reset password"
                          onClick={() => act(u.id, u.email, "reset_password")}
                        >
                          <KeyRound size={11} />
                        </Button>
                        {u.status === "SUSPENDED" ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 text-muted-foreground hover:text-success"
                            title="Activate"
                            onClick={() => act(u.id, u.email, "activate")}
                          >
                            <Power size={11} />
                          </Button>
                        ) : (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            title="Suspend"
                            onClick={() => act(u.id, u.email, "suspend")}
                          >
                            <Ban size={11} />
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          title="Delete"
                          onClick={() => act(u.id, u.email, "delete")}
                        >
                          <Trash2 size={11} />
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =============================================================
// MT5 BRIDGE WORKERS
// =============================================================
function WorkersPanel({ workers }: { workers: MT5Worker[] }) {
  if (workers.length === 0) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-4 gap-2">
          <StatTile label="Total Workers" value="0" icon={<Server size={12} />} color="#00e5ff" />
          <StatTile label="Healthy" value="0" icon={<Activity size={12} />} color="#00ff88" />
          <StatTile label="Active Connections" value="0" icon={<Users size={12} />} color="#a78bfa" />
          <StatTile label="Avg CPU" value="—" icon={<Cpu size={12} />} color="#ffc107" />
        </div>

        <div className="rounded-lg border border-dashed border-border bg-card/50 p-12 text-center">
          <Server size={32} className="mx-auto text-muted-foreground" />
          <h3 className="mt-3 font-mono text-sm font-bold text-foreground">
            No MT5 bridge workers registered
          </h3>
          <p className="mt-1 mx-auto max-w-md font-mono text-[11px] text-muted-foreground">
            External persistent workers (Render / Railway / Fly.io) maintain MT5
            connections and stream live data to this Vercel-hosted frontend.
            Register a worker via the MT5 Bridge API to begin monitoring.
          </p>
          <div className="mt-4 mx-auto max-w-md rounded-md border border-border bg-background/40 p-3 text-left font-mono text-[10px] text-muted-foreground">
            <div className="font-bold text-foreground mb-1">Worker registration</div>
            <div>Each worker should POST heartbeats to <code className="text-primary">/api/admin/workers</code> with its region, connection count, CPU, and memory metrics. Workers that miss heartbeats for 60s are marked OFFLINE.</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <StatTile label="Total Workers" value={workers.length.toString()} icon={<Server size={12} />} color="#00e5ff" />
        <StatTile label="Healthy" value={workers.filter(w => w.status === "HEALTHY").length.toString()} icon={<Activity size={12} />} color="#00ff88" />
        <StatTile label="Active Connections" value={workers.reduce((s, w) => s + w.connections, 0).toString()} icon={<Users size={12} />} color="#a78bfa" />
        <StatTile label="Avg CPU" value={`${Math.round(workers.reduce((s, w) => s + w.cpuPct, 0) / workers.length)}%`} icon={<Cpu size={12} />} color="#ffc107" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {workers.map((w, idx) => (
          <motion.div
            key={w.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04 }}
            className="rounded-lg border border-border bg-card p-3 glow-border"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-foreground">{w.name}</div>
                <div className="font-mono text-[10px] text-muted-foreground">{w.region}</div>
              </div>
              <StatusDot
                status={
                  w.status === "HEALTHY"
                    ? "connected"
                    : w.status === "DEGRADED"
                    ? "delayed"
                    : "disconnected"
                }
                label={w.status}
              />
            </div>

            <div className="mt-3 space-y-2">
              <UsageBar label="Connections" current={w.connections} max={w.maxConnections} color="#00e5ff" icon={<Users size={10} />} />
              <UsageBar label="CPU" current={w.cpuPct} max={100} color={w.cpuPct > 75 ? "#ff3b30" : w.cpuPct > 50 ? "#ffc107" : "#00ff88"} icon={<Cpu size={10} />} />
              <UsageBar label="Memory" current={w.memPct} max={100} color={w.memPct > 75 ? "#ff3b30" : w.memPct > 50 ? "#ffc107" : "#00ff88"} icon={<HardDrive size={10} />} />
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-2 font-mono text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock size={10} />
                Uptime: {Math.floor(w.uptimeHrs / 24)}d {Math.floor(w.uptimeHrs % 24)}h
              </span>
              <Button size="sm" variant="ghost" className="h-6 font-mono text-[10px] text-muted-foreground hover:text-primary">
                Drain
              </Button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function UsageBar({
  label,
  current,
  max,
  color,
  icon,
}: {
  label: string;
  current: number;
  max: number;
  color: string;
  icon: React.ReactNode;
}) {
  const pct = (current / max) * 100;
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between font-mono text-[10px]">
        <span className="flex items-center gap-1 text-muted-foreground">
          {icon}
          {label}
        </span>
        <span className="font-bold" style={{ color }}>
          {current}
          {label === "CPU" || label === "Memory" ? "%" : ` / ${max}`}
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            backgroundColor: color,
            boxShadow: `0 0 4px ${color}88`,
          }}
        />
      </div>
    </div>
  );
}

// =============================================================
// RULE TEMPLATES PANEL
// =============================================================
function TemplatesPanel() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-mono text-[11px] text-muted-foreground">
          Global prop firm rule templates — managed via /api/prop-templates
        </div>
        <Button variant="outline" className="border-primary/40 text-primary font-mono text-[11px]">
          <Plus size={12} />
          New Template
        </Button>
      </div>
      <div className="rounded-lg border border-border bg-card p-6 text-center font-mono text-[11px] text-muted-foreground">
        Templates are seeded and editable. 3 global templates currently active:
        <div className="mt-3 grid grid-cols-3 gap-2 text-left">
          <div className="rounded border border-border bg-background/40 p-2">
            <div className="text-xs font-bold text-foreground">FTMO</div>
            <div className="text-[10px]">Daily 5% · Max 10% · Target 10%</div>
          </div>
          <div className="rounded border border-border bg-background/40 p-2">
            <div className="text-xs font-bold text-foreground">5ers</div>
            <div className="text-[10px]">Daily $1000 · Max $2500 · Target 6%</div>
          </div>
          <div className="rounded border border-border bg-background/40 p-2">
            <div className="text-xs font-bold text-foreground">Funding Pips</div>
            <div className="text-[10px]">Daily 5% · Max 8% · Target 8%</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================
// BILLING PANEL
// =============================================================
function BillingPanel() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <StatTile label="MRR" value="$12,840" icon={<CreditCard size={12} />} color="#00ff88" />
        <StatTile label="Active Subscriptions" value="348" icon={<Users size={12} />} color="#00e5ff" />
        <StatTile label="Trialing" value="42" icon={<Clock size={12} />} color="#ffc107" />
        <StatTile label="Churn (30d)" value="3.2%" icon={<Ban size={12} />} color="#ff3b30" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <PlanCard
          name="FREE"
          price="$0"
          features={["1 MT5 account", "Basic journal", "Standard templates"]}
        />
        <PlanCard
          name="PRO"
          price="$29/mo"
          features={["10 MT5 accounts", "AI Coach", "Trading DNA", "Custom rules"]}
          highlighted
        />
        <PlanCard
          name="ENTERPRISE"
          price="$299/mo"
          features={["Unlimited accounts", "Priority workers", "SSO + audit", "Dedicated support"]}
        />
      </div>

      <div className="rounded-lg border border-border bg-card p-3">
        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Stripe Integration
        </div>
        <div className="flex items-center gap-2 rounded border border-border bg-background/40 p-2">
          <CreditCard size={12} color="#00e5ff" />
          <span className="font-mono text-[10px] text-muted-foreground">
            Stripe Checkout, Webhooks, and Invoicing are wired to <code className="text-primary">/api/stripe/*</code>.
            Set <code className="text-primary">STRIPE_SECRET_KEY</code> and <code className="text-primary">STRIPE_WEBHOOK_SECRET</code> in production env to enable live payments.
          </span>
        </div>
      </div>
    </div>
  );
}

function PlanCard({
  name,
  price,
  features,
  highlighted,
}: {
  name: string;
  price: string;
  features: string[];
  highlighted?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-3 ${
        highlighted
          ? "border-primary/40 bg-primary/5"
          : "border-border bg-card"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-bold text-foreground">{name}</span>
      </div>
      <div className="mt-1 font-mono text-2xl font-bold text-primary">{price}</div>
      <ul className="mt-2 space-y-1">
        {features.map((f, i) => (
          <li key={i} className="font-mono text-[10px] text-foreground/80">
            · {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

// =============================================================
// AUDIT LOGS PANEL — real entries from real admin actions
// =============================================================
function AuditPanel({ logs, onRefresh }: { logs: AuditLogEntry[]; onRefresh: () => void }) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-warning/30 bg-warning/5 p-2.5">
        <div className="flex items-start gap-2">
          <ScrollText size={14} color="#ffc107" className="mt-0.5 shrink-0" />
          <div className="font-mono text-[10px] leading-relaxed text-warning/90">
            Audit logs are immutable and append-only. All administrative actions
            (suspend, activate, reset password, delete, settings update, MT5 link)
            are recorded with actor, target, IP, and timestamp.
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="font-mono text-[11px] text-muted-foreground">
          {logs.length} entries · showing most recent 100
        </div>
        <Button variant="outline" onClick={onRefresh} className="border-border font-mono text-[11px]">
          Refresh
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full font-mono text-[11px]">
          <thead>
            <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-3 py-2 font-medium">Timestamp</th>
              <th className="px-3 py-2 font-medium">Actor</th>
              <th className="px-3 py-2 font-medium">Action</th>
              <th className="px-3 py-2 font-medium">Target</th>
              <th className="px-3 py-2 font-medium">IP</th>
              <th className="px-3 py-2 font-medium">Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                  No audit log entries yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b border-border/50 row-hover">
                  <td className="px-3 py-2 text-muted-foreground">
                    {new Date(log.timestamp).toLocaleString("en-GB")}
                  </td>
                  <td className="px-3 py-2">
                    <span className={log.actor === "system" ? "text-muted-foreground" : "text-foreground"}>
                      {log.actor}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        log.action.includes("SUSPEND") || log.action.includes("DELETE")
                          ? "border-destructive/30 bg-destructive/10 text-destructive"
                          : log.action.includes("UPDATE") || log.action.includes("RESET")
                          ? "border-warning/30 bg-warning/10 text-warning"
                          : log.action.includes("LINK") || log.action.includes("VERIFY") || log.action.includes("ACTIVATE")
                          ? "border-success/30 bg-success/10 text-success"
                          : "border-primary/30 bg-primary/10 text-primary"
                      }`}
                    >
                      {log.action.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-foreground">{log.target}</td>
                  <td className="px-3 py-2 text-muted-foreground">{log.ip ?? "—"}</td>
                  <td className="px-3 py-2 text-foreground/80">{log.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span style={{ color }}>{icon}</span>
      </div>
      <div className="mt-1 font-mono text-lg font-bold" style={{ color }}>
        {value}
      </div>
    </div>
  );
}
