"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export const SESSION_EXPIRES_KEY = "tms_session_expires_at";
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

export function SessionGuard() {
  const router = useRouter();

  useEffect(() => {
    let redirecting = false;

    async function clearSessionAndRedirect() {
      if (redirecting) return;
      redirecting = true;

      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // ignore network errors during logout
      }

      try {
        window.localStorage.clear();
        window.sessionStorage.clear();
      } catch {
        // ignore storage errors
      }

      router.replace("/ui/login?expired=1");
      router.refresh();
    }

    async function checkSession() {
      if (redirecting) return;

      let expiresAt = Number(
        window.localStorage.getItem(SESSION_EXPIRES_KEY) || 0
      );

      // Older sessions may not have the expiry stored yet; ask the server.
      if (!expiresAt) {
        try {
          const res = await fetch("/api/auth/me");
          if (!res.ok) {
            await clearSessionAndRedirect();
            return;
          }
          const data = await res.json();
          expiresAt = data.expiresAt ? Date.parse(data.expiresAt) : 0;
          if (!expiresAt) {
            expiresAt = Date.now() + SESSION_DURATION_MS;
          }
          window.localStorage.setItem(SESSION_EXPIRES_KEY, String(expiresAt));
        } catch {
          return;
        }
      }

      if (expiresAt && Date.now() >= expiresAt) {
        await clearSessionAndRedirect();
      }
    }

    checkSession();

    const interval = window.setInterval(checkSession, 30_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") checkSession();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [router]);

  return null;
}
