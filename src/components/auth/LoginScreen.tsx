"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import {
  Zap,
  Mail,
  Lock,
  ArrowRight,
  ChevronLeft,
  AlertCircle,
  Loader2,
  Shield,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginScreen() {
  const setView = useAppStore((s) => s.setView);
  const showToast = useAppStore((s) => s.showToast);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      totp,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      if (result.error === "2FA_REQUIRED") {
        setNeedsTotp(true);
        setError("Two-factor authentication code required.");
      } else if (result.error === "EMAIL_NOT_VERIFIED") {
        setNeedsVerify(true);
        setError("Email not verified. Please verify your email first.");
      } else {
        setError(result.error);
      }
      return;
    }

    if (result?.ok) {
      showToast("success", "Welcome back. Redirecting to dashboard...");
      setTimeout(() => setView("command"), 400);
    }
  }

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
          {/* Logo */}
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

          <h1 className="font-mono text-xl font-bold text-foreground">Sign In</h1>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            Access your Prop Firm Operating System
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
              <AlertCircle size={14} color="#ff3b30" className="mt-0.5 shrink-0" />
              <div className="font-mono text-[11px] text-destructive">{error}</div>
            </div>
          )}

          {needsVerify && (
            <div className="mt-3 rounded-md border border-warning/30 bg-warning/5 p-2.5 text-center">
              <button
                onClick={() => setView("verify-email")}
                className="font-mono text-[11px] font-bold text-warning hover:underline"
              >
                → Verify your email now
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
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
                  placeholder="••••••••"
                  className="bg-background pl-8 font-mono text-sm"
                  autoComplete="current-password"
                />
              </div>
            </div>

            {needsTotp && (
              <div className="space-y-1.5">
                <Label className="font-mono text-[10px] uppercase tracking-wider text-warning">
                  2FA Code (TOTP)
                </Label>
                <div className="relative">
                  <Shield size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-warning" />
                  <Input
                    type="text"
                    required
                    value={totp}
                    onChange={(e) => setTotp(e.target.value)}
                    placeholder="123 456"
                    className="bg-background pl-8 font-mono text-sm tracking-widest"
                    maxLength={7}
                    autoComplete="one-time-code"
                  />
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/80 font-mono text-xs font-bold uppercase tracking-wider"
            >
              {loading ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Authenticating...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={13} />
                </>
              )}
            </Button>
          </form>

          <div className="mt-4 border-t border-border pt-3 text-center">
            <span className="font-mono text-[11px] text-muted-foreground">
              No account?{" "}
            </span>
            <button
              onClick={() => setView("signup")}
              className="font-mono text-[11px] font-bold text-primary hover:underline"
            >
              Create one
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
