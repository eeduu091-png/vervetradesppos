"use client";

import { cn } from "@/lib/utils";

interface StatusDotProps {
  status: "connected" | "syncing" | "delayed" | "disconnected" | "error";
  size?: number;
  showPulse?: boolean;
  label?: string;
}

const STATUS_CONFIG: Record<
  StatusDotProps["status"],
  { color: string; label: string }
> = {
  connected: { color: "#00ff88", label: "Connected" },
  syncing: { color: "#00e5ff", label: "Syncing" },
  delayed: { color: "#ffc107", label: "Delayed" },
  disconnected: { color: "#6b7280", label: "Disconnected" },
  error: { color: "#ff3b30", label: "Error" },
};

export function StatusDot({
  status,
  size = 8,
  showPulse = true,
  label,
}: StatusDotProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative inline-flex">
        <span
          className={cn(
            "rounded-full",
            showPulse && status !== "disconnected" && "pulse-dot"
          )}
          style={{
            width: size,
            height: size,
            backgroundColor: config.color,
            color: config.color,
            boxShadow: `0 0 6px ${config.color}aa`,
          }}
        />
      </span>
      {label && (
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
      )}
    </span>
  );
}
