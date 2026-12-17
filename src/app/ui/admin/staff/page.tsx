"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  User,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Header from "@/components/global/header";

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role?: string;
  status: "active" | "inactive";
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

const roleBadgeClass = (role?: string) =>
  role?.toLowerCase() === "admin"
    ? "border-emerald-500/50 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
    : "border-sky-500/50 bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-400";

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
        staff.email.toLowerCase().includes(query) ||
        (staff.role || "").toLowerCase().includes(query)
    );
  }, [staffList, search]);

  const stats = useMemo(() => {
    const admins = staffList.filter(
      (s) => s.role?.toLowerCase() === "admin"
    ).length;
    const customers = staffList.filter(
      (s) => s.role?.toLowerCase() === "customer"
    ).length;
    const active = staffList.filter((s) => s.status === "active").length;
    return { total: staffList.length, admins, customers, active };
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
      label: "Staff / Admins",
      value: stats.admins,
      sub: "Admin access accounts",
      icon: ShieldCheck,
      iconClass:
        "bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400",
    },
    {
      label: "Customers",
      value: stats.customers,
      sub: "Customer accounts",
      icon: User,
      iconClass:
        "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400",
    },
    {
      label: "Active",
      value: stats.active,
      sub: "Currently active accounts",
      icon: CheckCircle2,
      iconClass:
        "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400",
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
      <div className="min-h-screen bg-slate-50 p-5 dark:bg-slate-950 md:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Staff Management
            </h1>
            <p className="text-sm text-muted-foreground">
              View, search, and manage registered staff members.
            </p>
          </div>

          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                  <CardTitle className="text-2xl font-bold tracking-tight">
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
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <Users className="h-4 w-4" />
                  </span>
                  <div>
                    <CardTitle className="text-base font-semibold">
                      Staff Members
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {filteredStaff.length} member(s) found
                    </CardDescription>
                  </div>
                </div>

                <div className="relative w-full sm:w-64">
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
              <div className="overflow-x-auto rounded-xl border">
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
                        Role
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Status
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
                          colSpan={7}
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
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`capitalize ${roleBadgeClass(
                                staff.role
                              )}`}
                            >
                              {staff.role || "customer"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                staff.status === "active"
                                  ? "border-green-500/50 bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-400 capitalize"
                                  : "border-muted-foreground/30 text-muted-foreground capitalize"
                              }
                            >
                              {staff.status}
                            </Badge>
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
                        <TableCell colSpan={7} className="h-48 text-center">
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
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
