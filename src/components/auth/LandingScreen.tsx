"use client";

import { motion } from "framer-motion";
import {
  Zap,
  ShieldCheck,
  TrendingUp,
  Brain,
  Activity,
  Lock,
  Globe,
  ChevronRight,
} from "lucide-react";
import { useAppStore } from "@/lib/store";

export function LandingScreen() {
  const setView = useAppStore((s) => s.setView);

  return (
    <div className="relative min-h-screen overflow-y-auto bg-background">
      <div className="pointer-events-none fixed inset-0 grid-overlay" />

      {/* Top nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 lg:px-12">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-md border border-primary/40 bg-primary/5">
            <Zap size={16} color="#00e5ff" strokeWidth={2.5} />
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
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("login")}
            className="rounded-md px-3 py-1.5 font-mono text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Sign In
          </button>
          <button
            onClick={() => setView("signup")}
            className="rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-primary transition-all hover:bg-primary/20 hover:shadow-[0_0_12px_-2px_rgba(0,229,255,0.4)]"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-12 pb-20 lg:px-12 lg:pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-success pulse-dot" />
              Real-Time Prop Firm Operating System
            </div>
            <h1 className="mt-5 font-mono text-4xl font-bold leading-tight tracking-tight text-foreground md:text-6xl">
              Am I still safe to trade
              <br />
              <span className="text-primary glow-cyan">this account?</span>
            </h1>
            <p className="mt-5 max-w-xl font-mono text-sm leading-relaxed text-muted-foreground md:text-base">
              Verve Trades is not a passive journal. It connects directly to your
              MetaTrader 5 accounts, continuously monitors prop firm rule compliance,
              predicts risk, and manages multiple funded accounts from a single
              institutional-grade command center.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setView("signup")}
                className="group flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-primary-foreground transition-all hover:shadow-[0_0_16px_-2px_rgba(0,229,255,0.6)]"
              >
                Create Free Account
                <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                onClick={() => setView("login")}
                className="rounded-md border border-border bg-card px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-foreground transition-all hover:border-primary/40"
              >
                I have an account
              </button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Lock size={11} className="text-success" />
                AES-256 encrypted
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={11} className="text-success" />
                SOC2-grade audit logs
              </span>
              <span className="flex items-center gap-1.5">
                <Globe size={11} className="text-success" />
                Multi-region MT5 workers
              </span>
            </div>
          </motion.div>

          {/* Hero visual: simulated dashboard preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-lg border border-border bg-card p-4 glass-strong">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Risk Shield
                </div>
                <span className="flex items-center gap-1 font-mono text-[10px] text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success pulse-dot" />
                  LIVE
                </span>
              </div>
              <div className="mt-4 flex items-center gap-4">
                <div className="relative flex h-24 w-24 items-center justify-center">
                  <svg width="96" height="96" className="rotate-[-90deg]">
                    <circle cx="48" cy="48" r="40" stroke="#1f1f1f" strokeWidth="6" fill="none" />
                    <motion.circle
                      cx="48" cy="48" r="40"
                      stroke="#00ff88" strokeWidth="6" fill="none" strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 40}
                      initial={{ strokeDashoffset: 2 * Math.PI * 40 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 40 * 0.18 }}
                      transition={{ duration: 1.4, ease: "easeOut", delay: 0.4 }}
                      style={{ filter: "drop-shadow(0 0 6px #00ff88aa)" }}
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="font-mono text-2xl font-bold text-success glow-green">82</span>
                    <span className="font-mono text-[8px] uppercase tracking-wider text-muted-foreground">Health</span>
                  </div>
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between rounded border border-border bg-background/40 px-2 py-1.5">
                    <span className="font-mono text-[10px] text-muted-foreground">Daily Loss</span>
                    <span className="font-mono text-xs font-bold text-warning">28%</span>
                  </div>
                  <div className="flex items-center justify-between rounded border border-border bg-background/40 px-2 py-1.5">
                    <span className="font-mono text-[10px] text-muted-foreground">Profit Target</span>
                    <span className="font-mono text-xs font-bold text-primary">71%</span>
                  </div>
                  <div className="flex items-center justify-between rounded border border-border bg-background/40 px-2 py-1.5">
                    <span className="font-mono text-[10px] text-muted-foreground">Pass Probability</span>
                    <span className="font-mono text-xs font-bold text-success">82%</span>
                  </div>
                </div>
              </div>
              <div className="mt-3 rounded-md border border-warning/30 bg-warning/5 p-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-warning">
                  DAILY RISK: WARNING
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-foreground/80">
                  $2,160 remaining. Reduce size.
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-20 lg:px-12">
        <div className="mb-8 text-center">
          <h2 className="font-mono text-2xl font-bold text-foreground md:text-3xl">
            Built for funded traders who don't get second chances
          </h2>
          <p className="mt-2 font-mono text-sm text-muted-foreground">
            Every breach is permanent. Verve Trades makes sure you see it coming.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <FeatureCard
            icon={<ShieldCheck size={18} color="#00e5ff" />}
            title="Prop Firm Rule Engine"
            description="Real-time evaluation of FTMO, 5ers, Funding Pips, and custom rule profiles. Calculates remaining risk, target, and breach probability on every tick."
          />
          <FeatureCard
            icon={<Activity size={18} color="#00ff88" />}
            title="Real-Time Risk Shield"
            description="A composite 0-100 health score with state-based visual indicators: Protected, Warning, Danger, Violated. You always know your status."
          />
          <FeatureCard
            icon={<TrendingUp size={18} color="#ffc107" />}
            title="Automated Trade Journal"
            description="Every closed trade auto-imported with full context. Add tags, emotions, mistakes, and chart screenshots post-trade."
          />
          <FeatureCard
            icon={<Brain size={18} color="#a78bfa" />}
            title="Trading DNA & AI Coach"
            description="Your evolving behavioral profile: archetype, highest-edge setups, statistical weaknesses. Daily briefings — never trade signals."
          />
          <FeatureCard
            icon={<Globe size={18} color="#00e5ff" />}
            title="Multi-Account Command"
            description="Unlimited MT5 accounts in one view. Connection health, latency, sync status. Designed for traders running multiple funded challenges."
          />
          <FeatureCard
            icon={<Lock size={18} color="#ff3b30" />}
            title="Institutional Security"
            description="AES-256 credential encryption at rest. TLS 1.3 in transit. Mandatory email verification. Optional TOTP 2FA. Strict row-level isolation."
          />
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 mx-auto max-w-4xl px-6 pb-20 lg:px-12">
        <div className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 to-card p-8 text-center md:p-12">
          <h2 className="font-mono text-2xl font-bold text-foreground md:text-3xl">
            Stop guessing. Start knowing.
          </h2>
          <p className="mx-auto mt-3 max-w-lg font-mono text-sm text-muted-foreground">
            Free tier includes 1 MT5 account, basic journal, and standard rule
            templates. No credit card required.
          </p>
          <button
            onClick={() => setView("signup")}
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-primary-foreground transition-all hover:shadow-[0_0_20px_-2px_rgba(0,229,255,0.6)]"
          >
            Create Free Account
            <ChevronRight size={14} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border px-6 py-6 lg:px-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 md:flex-row">
          <div className="flex items-center gap-2">
            <Zap size={12} color="#00e5ff" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Verve Trades PropOS · v1.0.0
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[10px] text-muted-foreground">
            <span>© 2026 Verve Trades</span>
            <span>·</span>
            <span>Built for funded traders</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="rounded-lg border border-border bg-card p-5 glow-border"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background/40">
        {icon}
      </div>
      <h3 className="mt-3 font-mono text-sm font-bold text-foreground">{title}</h3>
      <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
        {description}
      </p>
    </motion.div>
  );
}
