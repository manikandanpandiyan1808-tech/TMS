"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Header from "@/components/global/header";

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

const formatDate = (value: string) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "?";

export default function StaffListPage() {
  const [search, setSearch] = useState("");
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;

    async function loadStaff() {
      try {
        const res = await fetch("/api/auth/signup");
        const data = await res.json();

        if (!isMounted) return;

        if (!res.ok) {
          throw new Error(data.error || "Failed to fetch staff members");
        }

        setStaffList(data);
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "An unexpected error occurred"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadStaff();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return staffList;
    return staffList.filter(
      (staff) =>
        staff.name.toLowerCase().includes(query) ||
        staff.email.toLowerCase().includes(query)
    );
  }, [staffList, search]);

  const stats = useMemo(() => {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
    const addedThisMonth = staffList.filter((s) =>
      s.createdAt.startsWith(monthKey)
    ).length;
    return { total: staffList.length, addedThisMonth };
  }, [staffList]);

  const statCards = [
    {
      label: "Total Accounts",
      value: stats.total,
      sub: "All registered accounts",
      icon: Users,
      iconClass:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
    },
    {
      label: "Added This Month",
      value: stats.addedThisMonth,
      sub: "New accounts this month",
      icon: CalendarDays,
      iconClass:
        "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400",
    },
  ];

  // Delete user from DB and local state
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this staff member?")) return;

    try {
      const res = await fetch(`/api/auth/signup?id=${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to delete member");
        return;
      }

      setStaffList((prev) => prev.filter((staff) => staff.id !== id));
    } catch {
      alert("Could not connect to the server to delete staff member.");
    }
  };

  return (
    <>
      <Header
        title="Staff"
        actionLabel="Add New Staff"
        actionIcon={<Plus className="h-4 w-4" />}
        onActionClick={() => router.push("/ui/admin/staff/staff-form")}
      />
      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-6xl min-w-0 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Staff Management
            </h1>
            <p className="text-sm text-muted-foreground">
              View, search, and manage registered staff members.
            </p>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {statCards.map((stat) => (
              <Card
                key={stat.label}
                className="shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wider">
                      {stat.label}
                    </CardDescription>
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${stat.iconClass}`}
                    >
                      <stat.icon className="h-5 w-5" />
                    </span>
                  </div>
                  <CardTitle className="text-2xl font-bold leading-tight tracking-tight">
                    {stat.value}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {stat.sub}
                </CardContent>
              </Card>
            ))}
          </div>

          {error && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* Card & Table */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <Users className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle className="text-base font-semibold">
                      Staff Members
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {filteredStaff.length} member(s) found
                    </CardDescription>
                  </div>
                </div>

                <div className="relative w-full xl:w-64">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 w-full pl-8"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <div className="hidden overflow-x-auto rounded-xl border lg:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 dark:bg-slate-900/60 dark:hover:bg-slate-900/60">
                      <TableHead className="w-[70px] text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        ID
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Name
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Email
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Created Date
                      </TableHead>
                      <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="h-40 text-center text-muted-foreground"
                        >
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Loading staff members...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredStaff.length > 0 ? (
                      filteredStaff.map((staff) => (
                        <TableRow
                          key={staff.id}
                          className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                        >
                          <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                            {staff.id}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                {getInitials(staff.name)}
                              </span>
                              <span className="whitespace-nowrap font-medium text-foreground">
                                {staff.name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {staff.email}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {formatDate(staff.createdAt)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Edit staff member"
                                aria-label={`Edit staff member ${staff.id}`}
                                onClick={() =>
                                  router.push(
                                    `/ui/admin/staff/staff-form?id=${staff.id}`
                                  )
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Delete staff member"
                                aria-label={`Delete staff member ${staff.id}`}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => handleDelete(staff.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="h-48 text-center">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                              <Users className="h-5 w-5" />
                            </span>
                            <p className="text-sm font-medium">
                              No staff members found
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Try adjusting your search or add a new staff
                              member.
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile / tablet staff cards */}
              <div className="lg:hidden">
                {loading ? (
                  <div className="flex h-40 items-center justify-center gap-2 rounded-xl border text-sm text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Loading staff members...
                  </div>
                ) : filteredStaff.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border px-4 text-center">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Users className="h-5 w-5" />
                    </span>
                    <p className="text-sm font-medium">
                      No staff members found
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Try adjusting your search or add a new staff member.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredStaff.map((staff) => (
                      <div
                        key={staff.id}
                        className="rounded-xl border bg-card p-4 shadow-xs"
                      >
                        <div className="flex items-start gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            {getInitials(staff.name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {staff.name}
                            </p>
                            <p className="break-all text-xs text-muted-foreground">
                              {staff.email}
                            </p>
                          </div>
                          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                            #{staff.id}
                          </span>
                        </div>

                        <p className="mt-3 text-[11px] font-medium text-muted-foreground">
                          Joined {formatDate(staff.createdAt)}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5 border-t pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            title="Edit staff member"
                            aria-label={`Edit staff member ${staff.id}`}
                            className="h-8 gap-1.5"
                            onClick={() =>
                              router.push(
                                `/ui/admin/staff/staff-form?id=${staff.id}`
                              )
                            }
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Delete staff member"
                            aria-label={`Delete staff member ${staff.id}`}
                            className="h-8 gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleDelete(staff.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
