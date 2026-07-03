"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  User,
  Bell,
  Shield,
  Monitor,
  Save,
  Loader2,
  CheckCircle2,
  LogOut,
  Globe,
  Coins,
  Gauge,
} from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type SettingsTab = "profile" | "notifications" | "security" | "sessions";

interface Profile {
  name?: string;
  email: string;
  baseCurrency: string;
  timezone: string;
  riskTolerance: string;
  plan: string;
  totpEnabled: boolean;
  emailVerified: boolean;
}

interface Prefs {
  dailyLoss80: boolean;
  ruleViolation: boolean;
  profitTarget: boolean;
  mt5Disconnect: boolean;
  highImpactNews: boolean;
  emailChannel: boolean;
  pushChannel: boolean;
  inAppChannel: boolean;
  morningBriefing: boolean;
  eveningBriefing: boolean;
}

export function SettingsScreen() {
  const { data: session } = useSession();
  const setView = useAppStore((s) => s.setView);
  const showToast = useAppStore((s) => s.showToast);
  const [tab, setTab] = useState<SettingsTab>("profile");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        setProfile(data.profile);
        setPrefs(data.preferences);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSave() {
    if (!profile || !prefs) return;
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: {
            name: profile.name,
            baseCurrency: profile.baseCurrency,
            timezone: profile.timezone,
            riskTolerance: profile.riskTolerance,
          },
          preferences: prefs,
        }),
      });
      if (res.ok) {
        showToast("success", "Settings saved");
      } else {
        showToast("error", "Failed to save settings");
      }
    } catch {
      showToast("error", "Network error");
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 size={20} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 scroll-technical">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-mono text-lg font-bold text-foreground">Settings</h2>
          <p className="font-mono text-[11px] text-muted-foreground">
            Manage your profile, notifications, security, and active sessions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleSave}
            disabled={saving}
            className="border-primary/40 text-primary font-mono text-[11px]"
          >
            {saving ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={12} />
                Save Changes
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="border-destructive/40 text-destructive font-mono text-[11px]"
          >
            <LogOut size={12} />
            Sign Out
          </Button>
        </div>
      </div>

      {/* Account summary card */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-primary/30 bg-primary/5 font-mono text-sm font-bold text-primary">
            {(profile?.name ?? profile?.email ?? "U").slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="font-mono text-sm font-bold text-foreground">
              {profile?.name ?? "User"}
            </div>
            <div className="font-mono text-[11px] text-muted-foreground">
              {profile?.email}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-primary">
              {profile?.plan}
            </span>
            {profile?.emailVerified && (
              <span className="flex items-center gap-1 rounded border border-success/30 bg-success/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-success">
                <CheckCircle2 size={9} />
                Verified
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        <TabButton active={tab === "profile"} onClick={() => setTab("profile")} icon={<User size={12} />}>
          Profile
        </TabButton>
        <TabButton active={tab === "notifications"} onClick={() => setTab("notifications")} icon={<Bell size={12} />}>
          Notifications
        </TabButton>
        <TabButton active={tab === "security"} onClick={() => setTab("security")} icon={<Shield size={12} />}>
          Security
        </TabButton>
        <TabButton active={tab === "sessions"} onClick={() => setTab("sessions")} icon={<Monitor size={12} />}>
          Sessions
        </TabButton>
      </div>

      {/* Tab content */}
      {tab === "profile" && profile && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <SectionTitle icon={<User size={12} />} title="Profile Information" />
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Display Name">
                <Input
                  value={profile.name ?? ""}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="bg-background font-mono text-sm"
                />
              </Field>
              <Field label="Email (read-only)">
                <Input
                  value={profile.email}
                  disabled
                  className="bg-muted font-mono text-sm text-muted-foreground"
                />
              </Field>
              <Field label="Base Currency" icon={<Coins size={11} />}>
                <Select
                  value={profile.baseCurrency}
                  onValueChange={(v) => setProfile({ ...profile, baseCurrency: v })}
                >
                  <SelectTrigger className="bg-background font-mono text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF"].map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Timezone" icon={<Globe size={11} />}>
                <Select
                  value={profile.timezone}
                  onValueChange={(v) => setProfile({ ...profile, timezone: v })}
                >
                  <SelectTrigger className="bg-background font-mono text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      "UTC", "Asia/Jakarta", "Asia/Singapore", "Asia/Tokyo",
                      "Europe/London", "Europe/Frankfurt", "America/New_York",
                      "America/Chicago", "America/Los_Angeles",
                    ].map((tz) => (
                      <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Risk Tolerance" icon={<Gauge size={11} />}>
                <Select
                  value={profile.riskTolerance}
                  onValueChange={(v) => setProfile({ ...profile, riskTolerance: v })}
                >
                  <SelectTrigger className="bg-background font-mono text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONSERVATIVE">Conservative</SelectItem>
                    <SelectItem value="MODERATE">Moderate</SelectItem>
                    <SelectItem value="AGGRESSIVE">Aggressive</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </div>
        </motion.div>
      )}

      {tab === "notifications" && prefs && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="rounded-lg border border-border bg-card p-4">
            <SectionTitle icon={<Bell size={12} />} title="Alert Triggers" />
            <div className="mt-3 space-y-2">
              <ToggleRow
                label="Daily loss at 80% used"
                description="Alert me when daily loss budget hits 80%"
                checked={prefs.dailyLoss80}
                onCheck={(v) => setPrefs({ ...prefs, dailyLoss80: v })}
              />
              <ToggleRow
                label="Rule violation"
                description="Alert me immediately on any rule breach"
                checked={prefs.ruleViolation}
                onCheck={(v) => setPrefs({ ...prefs, ruleViolation: v })}
              />
              <ToggleRow
                label="Profit target reached"
                description="Notify me when challenge target is hit"
                checked={prefs.profitTarget}
                onCheck={(v) => setPrefs({ ...prefs, profitTarget: v })}
              />
              <ToggleRow
                label="MT5 disconnection"
                description="Alert me when an account disconnects"
                checked={prefs.mt5Disconnect}
                onCheck={(v) => setPrefs({ ...prefs, mt5Disconnect: v })}
              />
              <ToggleRow
                label="High-impact news"
                description="Alert me 30 min before high-impact news"
                checked={prefs.highImpactNews}
                onCheck={(v) => setPrefs({ ...prefs, highImpactNews: v })}
              />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-4">
            <SectionTitle icon={<Monitor size={12} />} title="Delivery Channels" />
            <div className="mt-3 space-y-2">
              <ToggleRow
                label="Email"
                description="Send alerts to my registered email"
                checked={prefs.emailChannel}
                onCheck={(v) => setPrefs({ ...prefs, emailChannel: v })}
              />
              <ToggleRow
                label="Browser push"
                description="Push notifications in supported browsers"
                checked={prefs.pushChannel}
                onCheck={(v) => setPrefs({ ...prefs, pushChannel: v })}
              />
              <ToggleRow
                label="In-app toasts"
                description="Show toast notifications in the app"
                checked={prefs.inAppChannel}
                onCheck={(v) => setPrefs({ ...prefs, inAppChannel: v })}
              />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-4">
            <SectionTitle icon={<Bell size={12} />} title="AI Coach Briefings" />
            <div className="mt-3 space-y-2">
              <ToggleRow
                label="Morning briefing"
                description="Daily morning summary before London open"
                checked={prefs.morningBriefing}
                onCheck={(v) => setPrefs({ ...prefs, morningBriefing: v })}
              />
              <ToggleRow
                label="Evening briefing"
                description="Daily evening recap after NY close"
                checked={prefs.eveningBriefing}
                onCheck={(v) => setPrefs({ ...prefs, eveningBriefing: v })}
              />
            </div>
          </div>
        </motion.div>
      )}

      {tab === "security" && profile && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="rounded-lg border border-border bg-card p-4">
            <SectionTitle icon={<Shield size={12} />} title="Two-Factor Authentication (TOTP)" />
            <div className="mt-3 flex items-center justify-between rounded-md border border-border bg-background/40 p-3">
              <div>
                <div className="font-mono text-xs font-bold text-foreground">
                  {profile.totpEnabled ? "2FA Enabled" : "2FA Disabled"}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                  {profile.totpEnabled
                    ? "Your account requires a TOTP code at every login"
                    : "Add an extra layer of security with Google Authenticator / Authy"}
                </div>
              </div>
              <Button
                variant={profile.totpEnabled ? "outline" : "default"}
                className={
                  profile.totpEnabled
                    ? "border-destructive/40 text-destructive font-mono text-[11px]"
                    : "bg-primary text-primary-foreground font-mono text-[11px]"
                }
              >
                {profile.totpEnabled ? "Disable 2FA" : "Enable 2FA"}
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-4">
            <SectionTitle icon={<Shield size={12} />} title="Password" />
            <div className="mt-3 flex items-center justify-between rounded-md border border-border bg-background/40 p-3">
              <div>
                <div className="font-mono text-xs font-bold text-foreground">
                  Last changed: unknown
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                  Use a strong, unique password
                </div>
              </div>
              <Button
                variant="outline"
                className="border-border font-mono text-[11px]"
              >
                Change Password
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
            <div className="flex items-start gap-2">
              <Shield size={14} color="#ffc107" className="mt-0.5 shrink-0" />
              <div className="font-mono text-[10px] leading-relaxed text-warning/90">
                Your MT5 credentials are AES-256-GCM encrypted at rest. We use
                authenticated encryption — any tampering with stored ciphertext
                will be detected and rejected.
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {tab === "sessions" && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-lg border border-border bg-card p-4">
            <SectionTitle icon={<Monitor size={12} />} title="Active Sessions" />
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between rounded-md border border-success/30 bg-success/5 p-3">
                <div className="flex items-center gap-3">
                  <Monitor size={16} color="#00ff88" />
                  <div>
                    <div className="font-mono text-xs font-bold text-foreground">
                      Current Session
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {session?.user?.email} · This browser
                    </div>
                  </div>
                </div>
                <span className="rounded border border-success/30 bg-success/10 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-success">
                  Active Now
                </span>
              </div>
              <div className="rounded-md border border-border bg-background/40 p-3 text-center font-mono text-[11px] text-muted-foreground">
                No other active sessions. When you sign in on additional devices,
                they will appear here with the ability to revoke them remotely.
              </div>
            </div>
          </div>
        </motion.div>
      )}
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

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
      {icon}
      {title}
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </Label>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onCheck,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheck: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded border border-border bg-background/40 p-2.5">
      <div>
        <div className="font-mono text-[11px] font-bold text-foreground">{label}</div>
        <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">
          {description}
        </div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheck}
      />
    </div>
  );
}
