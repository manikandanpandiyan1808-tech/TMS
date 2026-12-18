"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FEATURES = [
  "Booking slots & daily schedule",
  "Expense tracking by category",
  "Daily, weekly & monthly reports",
];

export default function GameOnLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const message = params.get("expired")
      ? "Your session has expired. Please log in again."
      : params.get("created")
        ? "Account created successfully. You can log in now."
        : "";
    if (!message) return;
    const timer = window.setTimeout(() => setNotice(message), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        // Save the logged-in account so other pages can use the user name
        localStorage.setItem(
          "tms_user",
          JSON.stringify({
            id: data.userId,
            name: data.name,
            email: data.email || email,
          })
        );
        // Store the 24-hour session expiry so the client can enforce it
        const expiresAt = data.expiresAt
          ? Date.parse(data.expiresAt)
          : Date.now() + 24 * 60 * 60 * 1000;
        localStorage.setItem("tms_session_expires_at", String(expiresAt));
        // All logins land on the admin dashboard
        router.push("/ui/admin");
      } else {
        setError(data.error || "Invalid credentials");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-svh bg-slate-50 lg:grid-cols-2 dark:bg-slate-950">
      {/* LEFT: Form */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-3">
            <img
              src="/images/logo.png"
              alt="Game On logo"
              className="h-12 w-12 rounded-xl bg-slate-100 object-cover shadow-sm"
            />
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                TMS
              </p>
              <p className="text-xs text-slate-500">
                Turf Management System
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Welcome back
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Enter your details to log in to your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {notice && (
                <p className="rounded-xl border border-emerald-500/20 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
                  {notice}
                </p>
              )}
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                >
                  {error}
                </p>
              )}

              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Email address
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Enter your email"
                  className="h-11 border-slate-200 focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                    className="h-11 border-slate-200 pr-11 focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 transition hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="h-11 w-full text-base font-semibold shadow-md shadow-primary/20 transition hover:opacity-90"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  "Log in"
                )}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/ui/signup"
              className="font-semibold text-emerald-700 underline underline-offset-4 hover:text-emerald-800 dark:text-emerald-400"
            >
              Sign up
            </Link>
          </p>
        </div>
      </main>

      {/* RIGHT: Visual panel */}
      <aside className="relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 px-12 py-12 lg:flex">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-lime-300/10 blur-2xl" />
          <div className="absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="absolute right-12 top-12 h-36 w-36 rounded-full border border-white/10" />
          <div className="absolute right-24 top-24 h-16 w-16 rounded-full border border-white/10" />
        </div>

        <div className="relative z-10 w-full max-w-md text-white">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-300" />
            Turf Management System
          </p>
          <h2 className="mt-4 text-4xl font-bold leading-[1.15] tracking-tight">
            Run your turf <span className="text-lime-300">smarter.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-emerald-100/75">
            Manage booking slots, track expenses and see how your business is
            performing — all in one place.
          </p>

          <ul className="mt-8 space-y-3">
            {FEATURES.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2.5 text-sm text-emerald-50/90"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime-300/15 text-lime-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
