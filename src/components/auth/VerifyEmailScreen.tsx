"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Zap,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ArrowRight,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";

export function VerifyEmailScreen() {
  const setView = useAppStore((s) => s.setView);
  const pendingToken = useAppStore((s) => s.pendingToken);
  const setPendingToken = useAppStore((s) => s.setPendingToken);
  const showToast = useAppStore((s) => s.showToast);

  const [token, setToken] = useState(pendingToken ?? "");
  const [status, setStatus] = useState<"idle" | "verifying" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const verify = useCallback(async (t: string) => {
    setStatus("verifying");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: t }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error ?? "Verification failed");
        return;
      }
      setStatus("success");
      setPendingToken(undefined);
      showToast("success", "Email verified! You can now sign in.");
    } catch (err) {
      setStatus("error");
      setErrorMsg("Network error. Please try again.");
    }
  }, [setPendingToken, showToast]);

  // Auto-verify if token present in store. Uses a ref-like pattern via state
  // to ensure we only trigger once per token.
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  useEffect(() => {
    if (pendingToken && verifiedToken !== pendingToken) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVerifiedToken(pendingToken);
      verify(pendingToken);
    }
  }, [pendingToken, verifiedToken, verify]);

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

          {status === "verifying" && (
            <div className="py-8 text-center">
              <Loader2 size={32} className="mx-auto animate-spin text-primary" />
              <h2 className="mt-4 font-mono text-sm font-bold text-foreground">
                Verifying your email...
              </h2>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                Confirming your verification token
              </p>
            </div>
          )}

          {status === "success" && (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-success/40 bg-success/10">
                <CheckCircle2 size={28} color="#00ff88" />
              </div>
              <h2 className="mt-4 font-mono text-base font-bold text-success">
                Email Verified
              </h2>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                Your account is now active. Sign in to continue.
              </p>
              <Button
                onClick={() => setView("login")}
                className="mt-5 w-full bg-primary text-primary-foreground hover:bg-primary/80 font-mono text-xs font-bold uppercase tracking-wider"
              >
                Continue to Sign In
                <ArrowRight size={13} />
              </Button>
            </div>
          )}

          {(status === "idle" || status === "error") && (
            <>
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-primary/30 bg-primary/5">
                  <Mail size={18} color="#00e5ff" />
                </div>
                <div>
                  <h1 className="font-mono text-base font-bold text-foreground">
                    Verify Your Email
                  </h1>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Enter the verification token sent to your email
                  </p>
                </div>
              </div>

              {status === "error" && errorMsg && (
                <div className="mb-3 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
                  <AlertCircle size={14} color="#ff3b30" className="mt-0.5 shrink-0" />
                  <div className="font-mono text-[11px] text-destructive">{errorMsg}</div>
                </div>
              )}

              <div className="space-y-3">
                <textarea
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste verification token here..."
                  className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-[11px] text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                  rows={4}
                />
                <Button
                  onClick={() => token && verify(token)}
                  disabled={!token || status === "verifying"}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/80 font-mono text-xs font-bold uppercase tracking-wider"
                >
                  {status === "verifying" ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify Email
                      <ArrowRight size={13} />
                    </>
                  )}
                </Button>
              </div>

              <div className="mt-4 rounded-md border border-border bg-background/40 p-2.5">
                <div className="font-mono text-[10px] leading-relaxed text-muted-foreground">
                  Check your inbox for an email from Verve Trades. The token is
                  valid for 24 hours. Click the link in the email or paste the
                  token above to verify.
                </div>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
