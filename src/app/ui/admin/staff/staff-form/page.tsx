"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Save,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Header from "@/components/global/header";

interface StaffMember {
  id: string;
  name: string;
  email: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function StaffForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loadingStaff, setLoadingStaff] = useState(Boolean(editId));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editId) return;

    let isMounted = true;

    async function loadStaff() {
      try {
        const res = await fetch("/api/auth/signup");
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to load staff member");
        }

        const staff: StaffMember | undefined = data.find(
          (item: StaffMember) => item.id === editId
        );

        if (!staff) {
          throw new Error("Staff member not found");
        }

        if (!isMounted) return;

        setName(staff.name);
        setEmail(staff.email);
        setPassword("");
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load staff member"
          );
        }
      } finally {
        if (isMounted) {
          setLoadingStaff(false);
        }
      }
    }

    loadStaff();

    return () => {
      isMounted = false;
    };
  }, [editId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!editId && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (editId && password && password.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: editId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editId
            ? {
                id: editId,
                name: trimmedName,
                email: trimmedEmail,
                ...(password ? { password } : {}),
              }
            : {
                name: trimmedName,
                email: trimmedEmail,
                password,
              }
        ),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error ||
            (editId
              ? "Failed to update staff member"
              : "Failed to create staff member")
        );
        return;
      }

      if (editId) {
        // If the logged-in account was edited, keep the saved session in sync
        // so the sidebar and "Created By" show the updated name/email.
        try {
          const stored = localStorage.getItem("tms_user");
          if (stored) {
            const currentUser = JSON.parse(stored);
            if (String(currentUser?.id) === String(editId)) {
              localStorage.setItem(
                "tms_user",
                JSON.stringify({
                  ...currentUser,
                  name: trimmedName,
                  email: trimmedEmail,
                })
              );
              window.dispatchEvent(new Event("tms_user_updated"));
            }
          }
        } catch {
          // ignore invalid stored user
        }

        router.push("/ui/admin/staff");
        router.refresh();
      } else {
        alert("Staff member created successfully!");
        setName("");
        setEmail("");
        setPassword("");
      }
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header title={editId ? "Edit Staff" : "Staff"} />
      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-3xl min-w-0 space-y-4">
          <Link
            href="/ui/admin/staff"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Staff
          </Link>

          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                  {editId ? (
                    <Pencil className="h-4 w-4" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-base font-semibold">
                    {editId ? "Edit Staff" : "Create Staff"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {editId
                      ? "Update the staff member's details and save your changes. Leave password blank to keep the current password."
                      : "Enter the details below to add a new staff member."}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {error && (
                <div className="mb-4 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              {loadingStaff ? (
                <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                  Loading staff member...
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="staff-name">Full Name</Label>
                      <Input
                        id="staff-name"
                        name="name"
                        placeholder="John Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="staff-email">Email</Label>
                      <Input
                        id="staff-email"
                        name="email"
                        type="email"
                        placeholder="john.doe@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="staff-password">
                        {editId ? "New Password (optional)" : "Password"}
                      </Label>
                      <div className="relative">
                        <Input
                          id="staff-password"
                          name="new_password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder={
                            editId
                              ? "Leave blank to keep current password"
                              : "••••••••"
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="h-9 pr-9"
                          required={!editId}
                          minLength={editId ? undefined : 6}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((visible) => !visible)
                          }
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground transition hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                      {editId && (
                        <p className="text-xs text-muted-foreground">
                          Enter a new password to update it, or leave blank to
                          keep the current password.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => router.push("/ui/admin/staff")}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto sm:min-w-[140px]"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : editId ? (
                        <Save className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      {submitting
                        ? "Saving..."
                        : editId
                          ? "Update Staff"
                          : "Create Staff"}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function StaffFormPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100svh-4rem)] items-center justify-center gap-2 bg-slate-50 text-muted-foreground dark:bg-slate-950">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading...
        </div>
      }
    >
      <StaffForm />
    </Suspense>
  );
}
