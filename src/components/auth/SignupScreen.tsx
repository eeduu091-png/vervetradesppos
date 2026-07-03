"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Zap,
  Mail,
  Lock,
  User,
  ArrowRight,
  ChevronLeft,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignupScreen() {
  const setView = useAppStore((s) => s.setView);
  const setPendingToken = useAppStore((s) => s.setPendingToken);
  const showToast = useAppStore((s) => s.showToast);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Registration failed");
        setLoading(false);
        return;
      }

      setPendingToken(data.verificationToken);
      showToast("success", "Account created! Verify your email to continue.");
      setTimeout(() => setView("verify-email"), 300);
    } catch (err) {
      console.error(err);
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  const passwordChecks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Has uppercase", ok: /[A-Z]/.test(password) },
    { label: "Has number", ok: /\d/.test(password) },
  ];

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-background p-4">
      <div className="pointer-events-none fixed inset-0 grid-overlay" />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md"
      >
        <button
          onClick={() => setView("landing")}
          className="mb-4 flex items-center gap-1 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft size={12} />
          Back to home
        </button>

        <div className="rounded-xl border border-border bg-card p-6 glass-strong">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-md border border-primary/40 bg-primary/5">
              <Zap size={18} color="#00e5ff" strokeWidth={2.5} />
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

          <h1 className="font-mono text-xl font-bold text-foreground">Create Account</h1>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            Start managing your prop firm challenges in minutes
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
              <AlertCircle size={14} color="#ff3b30" className="mt-0.5 shrink-0" />
              <div className="font-mono text-[11px] text-destructive">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Name <span className="text-muted-foreground/60">(optional)</span>
              </Label>
              <div className="relative">
                <User size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Chen"
                  className="bg-background pl-8 font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Email
              </Label>
              <div className="relative">
                <Mail size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@verve.io"
                  className="bg-background pl-8 font-mono text-sm"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Password
              </Label>
              <div className="relative">
                <Lock size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="bg-background pl-8 font-mono text-sm"
                  autoComplete="new-password"
                />
              </div>
              {password.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {passwordChecks.map((c) => (
                    <span
                      key={c.label}
                      className={`flex items-center gap-1 font-mono text-[9px] ${
                        c.ok ? "text-success" : "text-muted-foreground"
                      }`}
                    >
                      <CheckCircle2 size={9} />
                      {c.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Confirm Password
              </Label>
              <div className="relative">
                <Lock size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat password"
                  className="bg-background pl-8 font-mono text-sm"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/80 font-mono text-xs font-bold uppercase tracking-wider"
            >
              {loading ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={13} />
                </>
              )}
            </Button>
          </form>

          <div className="mt-4 rounded-md border border-border bg-background/40 p-2.5">
            <div className="font-mono text-[9px] leading-relaxed text-muted-foreground">
              By creating an account you agree to our Terms. Your MT5 credentials
              will be AES-256 encrypted at rest and never exposed to the client.
            </div>
          </div>

          <div className="mt-4 border-t border-border pt-3 text-center">
            <span className="font-mono text-[11px] text-muted-foreground">
              Already have an account?{" "}
            </span>
            <button
              onClick={() => setView("login")}
              className="font-mono text-[11px] font-bold text-primary hover:underline"
            >
              Sign in
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
