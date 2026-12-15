"use client";

import { create } from "zustand";
import { DEMO_USERS } from "@/lib/demo-data";
import type { UserProfile } from "@/lib/types";

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  mode: "live" | "demo";
  setSession: (user: UserProfile, token: string, mode?: "live" | "demo") => void;
  signInDemo: (role: "customer" | "admin") => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: DEMO_USERS.customer,
  token: "demo_customer_session",
  mode: "demo",
  setSession: (user, token, mode = "live") => set({ user, token, mode }),
  signInDemo: (role) =>
    set({
      user: DEMO_USERS[role],
      token: `demo_${role}_session`,
      mode: "demo",
    }),
  signOut: () => set({ user: null, token: null, mode: "demo" }),
}));
