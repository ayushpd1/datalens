"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "mock-auth-session";

const defaultSession = {
  user: {
    id: "demo-user",
    name: "Demo Analyst",
    email: "demo@local.test",
  },
};

function readSession() {
  if (typeof window === "undefined") return defaultSession;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultSession;
  try {
    return JSON.parse(raw);
  } catch {
    return defaultSession;
  }
}

function writeSession(session: typeof defaultSession | null) {
  if (typeof window === "undefined") return;
  if (!session) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

function useSession() {
  const [data, setData] = useState<typeof defaultSession | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    const session = readSession();
    writeSession(session);
    setData(session);
    setIsPending(false);
  }, []);

  return { data, isPending };
}

async function signOut(options?: { fetchOptions?: { onSuccess?: () => void } }) {
  writeSession(null);
  options?.fetchOptions?.onSuccess?.();
  return { success: true };
}

async function signInSocial(options?: {
  provider?: string;
  callbackURL?: string;
  newUserCallbackURL?: string;
  errorCallbackURL?: string;
}) {
  writeSession(defaultSession);
  if (typeof window !== "undefined") {
    window.location.href = options?.callbackURL || options?.newUserCallbackURL || "/dashboard";
  }
  return { success: true };
}

export const authClient = {
  useSession,
  signOut,
  signIn: {
    social: signInSocial,
  },
};
