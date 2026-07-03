"use client";

import { create } from "zustand";

export type AppView =
  // Public
  | "landing"
  | "login"
  | "signup"
  | "verify-email"
  | "forgot-password"
  // Authenticated — user
  | "onboarding"
  | "command"
  | "accounts"
  | "rules"
  | "journal"
  | "analytics"
  | "coach"
  | "settings"
  // Authenticated — admin
  | "admin";

interface AppState {
  view: AppView;
  pendingToken?: string;
  toast?: { type: "success" | "error" | "info"; message: string } | null;
  setView: (v: AppView) => void;
  setPendingToken: (t?: string) => void;
  showToast: (type: "success" | "error" | "info", message: string) => void;
  clearToast: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  view: "landing",
  pendingToken: undefined,
  toast: null,
  setView: (view) => set({ view }),
  setPendingToken: (pendingToken) => set({ pendingToken }),
  showToast: (type, message) =>
    set({ toast: { type, message } }),
  clearToast: () => set({ toast: null }),
}));
