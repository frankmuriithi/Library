import { useEffect, useState } from "react";
import {
  getStoredUser,
  getAccessToken,
  clearSession,
  apiMe,
  type AuthUser,
} from "@/lib/api";

export function useSessionUser(): { user: AuthUser | null; ready: boolean } {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const token = getAccessToken();
    const stored = getStoredUser();
    if (!token) {
      setUser(null);
      setReady(true);
      return;
    }
    // Optimistic from localStorage, then refresh from API
    if (stored) setUser(stored);
    void apiMe()
      .then((me) => {
        if (!mounted) return;
        setUser(me);
        try {
          window.localStorage.setItem("library-of-thoughts-user", JSON.stringify(me));
        } catch {
          /* ignore */
        }
        setReady(true);
      })
      .catch(() => {
        if (!mounted) return;
        clearSession();
        setUser(null);
        setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return { user, ready };
}

const GUEST_KEY = "library-of-thoughts-guest-key";

export function getLikerKey(userId?: string | null): string {
  if (userId) return `user:${userId}`;
  if (typeof window === "undefined") return "guest:ssr";
  let key = window.localStorage.getItem(GUEST_KEY);
  if (!key) {
    key = `guest:${crypto.randomUUID()}`;
    try {
      window.localStorage.setItem(GUEST_KEY, key);
    } catch {
      /* session-only heart */
    }
  }
  return key;
}

export function signOut() {
  clearSession();
  if (typeof window !== "undefined") {
    window.location.href = "/";
  }
}
