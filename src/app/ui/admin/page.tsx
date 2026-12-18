"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  IndianRupee,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Wallet,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Header from "@/components/global/header";
import {
  getSlotStatusLabel,
  isRevenueSlotStatus,
  slotStatusBadgeClass,
} from "@/lib/slot-status";

interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface BookingSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  isPeak: boolean;
  status: string;
  createdBy: string;
  createdAt: string | null;
}

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  note: string;
  createdAt: string | null;
}

const CATEGORY_STYLES: Record<string, string> = {
  "Turf Rent":
    "border-purple-500/50 text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/30",
  Electricity:
    "border-amber-500/50 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30",
  "Sports Equipment (Balls)":
    "border-blue-500/50 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30",
  Maintenance:
    "border-rose-500/50 text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30",
  Water:
    "border-cyan-500/50 text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/30",
  "Staff Salary":
    "border-emerald-500/50 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30",
  Cleaning:
    "border-teal-500/50 text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/30",
};

const toIsoDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatTime = (time: string) => {
  const [hourStr, minute] = time.split(":");
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return time;
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute} ${suffix}`;
};

const formatDate = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  const parsed = new Date(y, (m || 1) - 1, d || 1);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getDateParts = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  const parsed = new Date(y, (m || 1) - 1, d || 1);
  if (Number.isNaN(parsed.getTime())) {
    return { day: "--", month: "" };
  }
  return {
    day: String(parsed.getDate()),
    month: parsed.toLocaleDateString("en-IN", { month: "short" }),
  };
};

const inr = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

async function fetchDashboardData(): Promise<{
  users: User[];
  slots: BookingSlot[];
  expenses: Expense[];
}> {
  const [usersRes, slotsRes, expensesRes] = await Promise.all([
    fetch("/api/auth/signup"),
    fetch("/api/admin/slots"),
    fetch("/api/admin/expenses"),
  ]);

  const [usersData, slotsData, expensesData] = await Promise.all([
    usersRes.json(),
    slotsRes.json(),
    expensesRes.json(),
  ]);

  if (!usersRes.ok) {
    throw new Error(usersData.error || "Failed to load users");
  }
  if (!slotsRes.ok) {
    throw new Error(slotsData.error || "Failed to load booking slots");
  }
  if (!expensesRes.ok) {
    throw new Error(expensesData.error || "Failed to load expenses");
  }

  return {
    users: usersData,
    slots: slotsData,
    expenses: expensesData,
  };
}

export default function DashboardPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [slots, setSlots] = useState<BookingSlot[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [userName, setUserName] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchDashboardData()
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users);
        setSlots(data.slots);
        setExpenses(data.expenses);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "An unexpected error occurred"
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRefresh() {
    try {
      setRefreshing(true);
      setError("");
      const data = await fetchDashboardData();
      setUsers(data.users);
      setSlots(data.slots);
      setExpenses(data.expenses);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    const syncUser = () => {
      try {
        const stored = localStorage.getItem("tms_user");
        if (stored) {
          const parsed = JSON.parse(stored);
          setUserName(parsed.name || parsed.email || "");
        }
      } catch {
        // ignore invalid stored user
      }
    };

    syncUser();
    window.addEventListener("tms_user_updated", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("tms_user_updated", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const stats = useMemo(() => {
    const todayKey = toIsoDate(new Date());
    const currentMonth = todayKey.slice(0, 7);

    const todaySlots = slots.filter((slot) => slot.date === todayKey);
    const todayBooked = todaySlots.filter(
      (slot) => slot.status === "booked"
    ).length;
    const todayPaid = todaySlots.filter(
      (slot) => slot.status === "payment_received"
    ).length;
    const todayCancelled = todaySlots.filter(
      (slot) => slot.status === "cancelled"
    ).length;

    const booked = slots.filter((s) => s.status === "booked").length;
    const paymentReceived = slots.filter(
      (s) => s.status === "payment_received"
    ).length;
    const cancelled = slots.filter((s) => s.status === "cancelled").length;
    const activeBookings = booked + paymentReceived;

    const bookedRevenue = slots
      .filter((s) => isRevenueSlotStatus(s.status))
      .reduce((sum, s) => sum + s.price, 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const monthExpenses = expenses
      .filter((e) => e.date.startsWith(currentMonth))
      .reduce((sum, e) => sum + e.amount, 0);

    const netIncome = bookedRevenue - totalExpenses;
    const occupancy =
      slots.length > 0 ? Math.round((activeBookings / slots.length) * 100) : 0;

    const upcomingCount = slots.filter((s) => s.date >= todayKey).length;

    const expenseByCategory = new Map<string, number>();
    for (const expense of expenses) {
      expenseByCategory.set(
        expense.category,
        (expenseByCategory.get(expense.category) || 0) + expense.amount
      );
    }
    const categoryTotals = Array.from(expenseByCategory.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percent:
          totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      todaySlots: todaySlots.length,
      todayBooked,
      todayPaid,
      todayCancelled,
      totalSlots: slots.length,
      booked,
      paymentReceived,
      cancelled,
      activeBookings,
      bookedRevenue,
      totalExpenses,
      monthExpenses,
      netIncome,
      occupancy,
      totalUsers: users.length,
      upcomingCount,
      categoryTotals,
    };
  }, [users, slots, expenses]);

  const last7Days = useMemo(() => {
    const days: {
      key: string;
      label: string;
      revenue: number;
      expenses: number;
    }[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - i
      );
      const key = toIsoDate(date);
      const revenue = slots
        .filter((slot) => slot.date === key && isRevenueSlotStatus(slot.status))
        .reduce((sum, slot) => sum + slot.price, 0);
      const dayExpenses = expenses
        .filter((expense) => expense.date === key)
        .reduce((sum, expense) => sum + expense.amount, 0);

      days.push({
        key,
        label: date.toLocaleDateString("en-IN", { weekday: "short" }),
        revenue,
        expenses: dayExpenses,
      });
    }

    return days;
  }, [slots, expenses]);

  const chartMax = useMemo(
    () =>
      Math.max(
        1,
        ...last7Days.flatMap((day) => [day.revenue, day.expenses])
      ),
    [last7Days]
  );

  const weekRevenue = last7Days.reduce((sum, day) => sum + day.revenue, 0);
  const weekExpenses = last7Days.reduce((sum, day) => sum + day.expenses, 0);

  const upcomingSlots = useMemo(() => {
    const todayKey = toIsoDate(new Date());
    return slots
      .filter((slot) => slot.date >= todayKey)
      .slice()
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.startTime.localeCompare(b.startTime)
      )
      .slice(0, 6);
  }, [slots]);

  const recentExpenses = useMemo(() => {
    return expenses
      .slice()
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || Number(b.id) - Number(a.id)
      )
      .slice(0, 5);
  }, [expenses]);

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const kpis = [
    {
      label: "Today's Slots",
      value: String(stats.todaySlots),
      sub: `${stats.todayBooked} booked · ${stats.todayPaid} payment received · ${stats.todayCancelled} cancelled`,
      icon: CalendarClock,
      iconClass:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
      valueClass: "text-slate-900 dark:text-white",
    },
    {
      label: "Booking Revenue",
      value: inr(stats.bookedRevenue),
      sub: `From ${stats.activeBookings} active booking(s)`,
      icon: IndianRupee,
      iconClass:
        "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400",
      valueClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Total Expenses",
      value: inr(stats.totalExpenses),
      sub: `${inr(stats.monthExpenses)} this month · ${expenses.length} expense(s)`,
      icon: Wallet,
      iconClass:
        "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400",
      valueClass: "text-rose-600 dark:text-rose-400",
    },
    {
      label: "Net Income",
      value: inr(stats.netIncome),
      sub: "Booking revenue − total expenses",
      icon: stats.netIncome >= 0 ? TrendingUp : TrendingDown,
      iconClass:
        stats.netIncome >= 0
          ? "bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400"
          : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400",
      valueClass:
        stats.netIncome >= 0
          ? "text-violet-600 dark:text-violet-400"
          : "text-rose-600 dark:text-rose-400",
    },
  ];

  const statusRows = [
    {
      label: "Booked",
      value: stats.booked,
      tileClass: "bg-blue-50/80 dark:bg-blue-950/25 border-blue-500/20",
      valueClass: "text-blue-700 dark:text-blue-400",
    },
    {
      label: "Payment Received",
      value: stats.paymentReceived,
      tileClass:
        "bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-500/20",
      valueClass: "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Cancelled",
      value: stats.cancelled,
      tileClass: "bg-rose-50/80 dark:bg-rose-950/25 border-rose-500/20",
      valueClass: "text-rose-700 dark:text-rose-400",
    },
  ];

  return (
    <>
      <Header title="Dashboard">
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading || refreshing}
        >
          <RefreshCw
            className={`h-4 w-4 ${
              loading || refreshing ? "animate-spin" : ""
            }`}
          />
          Refresh
        </Button>
      </Header>

      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-6xl min-w-0 space-y-6">
          {error && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-32 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800"
                  />
                ))}
              </div>
              <div className="grid gap-6 lg:grid-cols-5">
                <div className="h-72 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800 lg:col-span-3" />
                <div className="h-72 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800 lg:col-span-2" />
              </div>
            </div>
          ) : (
            <>
              {/* Hero */}
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 p-5 text-white shadow-lg shadow-emerald-950/10 sm:p-8">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0"
                >
                  <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-lime-300/10 blur-2xl" />
                  <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />
                  <div className="absolute right-10 top-10 hidden h-32 w-32 rounded-full border border-white/10 sm:block" />
                  <div className="absolute right-20 top-20 hidden h-16 w-16 rounded-full border border-white/10 sm:block" />
                </div>

                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-xl">
                    <p className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-lime-300" />
                      Admin overview
                    </p>
                    <h1 className="mt-3 text-xl font-bold tracking-tight sm:text-3xl">
                      {userName ? `Welcome back, ${userName}` : "Welcome back"}
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-emerald-100/75">
                      {todayLabel} · {stats.todaySlots} slot(s) today and{" "}
                      {stats.upcomingCount} upcoming.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    <Link
                      href="/ui/admin/slots/slot-form"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-lime-300 px-3 text-sm font-bold text-emerald-950 shadow-sm transition hover:bg-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/70 sm:px-4"
                    >
                      <CalendarPlus className="h-4 w-4 shrink-0" />
                      Add Slot
                    </Link>
                    <Link
                      href="/ui/admin/expenses/expense-form"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:px-4"
                    >
                      <Wallet className="h-4 w-4 shrink-0" />
                      Add Expense
                    </Link>
                    <Link
                      href="/ui/admin/reports"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 px-3 text-sm font-semibold text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:px-4"
                    >
                      <BarChart3 className="h-4 w-4 shrink-0" />
                      Reports
                    </Link>
                    <Link
                      href="/ui/admin/staff"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 px-3 text-sm font-semibold text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:px-4"
                    >
                      <UserPlus className="h-4 w-4 shrink-0" />
                      Staff
                    </Link>
                  </div>
                </div>
              </section>

              {/* KPI cards */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {kpis.map((kpi) => (
                  <Card
                    key={kpi.label}
                    className="shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <CardDescription className="text-xs font-medium uppercase tracking-wider">
                          {kpi.label}
                        </CardDescription>
                        <span
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${kpi.iconClass}`}
                        >
                          <kpi.icon className="h-5 w-5" />
                        </span>
                      </div>
                      <CardTitle
                        className={`break-words text-xl font-bold tracking-tight sm:text-2xl ${kpi.valueClass}`}
                      >
                        {kpi.value}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs text-muted-foreground">
                      {kpi.sub}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Chart + slot status */}
              <div className="grid gap-6 lg:grid-cols-5">
                <Card className="shadow-sm lg:col-span-3">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                        <TrendingUp className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <CardTitle className="text-base font-semibold">
                          Revenue &amp; Expenses
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Last 7 days performance
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-baseline gap-6">
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            Revenue
                          </p>
                          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {inr(weekRevenue)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            Expenses
                          </p>
                          <p className="text-lg font-bold text-rose-600 dark:text-rose-400">
                            {inr(weekExpenses)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          Revenue
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-rose-400" />
                          Expenses
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex h-44 items-end gap-2 sm:gap-4">
                      {last7Days.map((day) => (
                        <div
                          key={day.key}
                          className="flex h-full flex-1 flex-col items-center gap-2"
                        >
                          <div className="relative flex h-36 w-full items-end justify-center gap-1">
                            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-slate-200/70 dark:border-slate-800" />
                            <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200/70 dark:border-slate-800" />
                            <div
                              className="relative w-2.5 rounded-t-md bg-emerald-500 transition-all sm:w-3"
                              style={{
                                height: `${
                                  day.revenue > 0
                                    ? Math.max(
                                        (day.revenue / chartMax) * 100,
                                        4
                                      )
                                    : 0
                                }%`,
                              }}
                              title={`${day.label} revenue: ${inr(day.revenue)}`}
                            />
                            <div
                              className="relative w-2.5 rounded-t-md bg-rose-400 transition-all sm:w-3"
                              style={{
                                height: `${
                                  day.expenses > 0
                                    ? Math.max(
                                        (day.expenses / chartMax) * 100,
                                        4
                                      )
                                    : 0
                                }%`,
                              }}
                              title={`${day.label} expenses: ${inr(
                                day.expenses
                              )}`}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-muted-foreground">
                            {day.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-sm lg:col-span-2">
                  <CardHeader className="pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                        <CalendarDays className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <CardTitle className="text-base font-semibold">
                          Slot Status
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Occupancy across all slots
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-end justify-between gap-2">
                        <p className="text-3xl font-bold tracking-tight">
                          {stats.occupancy}%
                        </p>
                        <p className="pb-1 text-xs text-muted-foreground">
                          {stats.activeBookings} of {stats.totalSlots} slot(s)
                          active
                        </p>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${stats.occupancy}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {statusRows.map((row) => (
                        <div
                          key={row.label}
                          className={`rounded-xl border px-3 py-2.5 ${row.tileClass}`}
                        >
                          <p
                            className={`text-lg font-bold leading-none ${row.valueClass}`}
                          >
                            {row.value}
                          </p>
                          <p className="mt-1.5 text-[11px] text-muted-foreground">
                            {row.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                      <span>{stats.totalSlots} total slot(s)</span>
                      <span>{stats.totalUsers} account(s)</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Schedule + recent expenses */}
              <div className="grid gap-6 lg:grid-cols-5">
                <Card className="shadow-sm lg:col-span-3">
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                          <CalendarClock className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <CardTitle className="text-base font-semibold">
                            Upcoming Schedule
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Next booking slots from today onwards
                          </CardDescription>
                        </div>
                      </div>
                      <Link
                        href="/ui/admin/slots"
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400"
                      >
                        View all
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {upcomingSlots.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                          <CalendarClock className="h-5 w-5" />
                        </span>
                        <p className="text-sm font-medium">
                          No upcoming slots
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Add slots from the Booking Slots page to see them
                          here.
                        </p>
                        <Link
                          href="/ui/admin/slots/slot-form"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
                        >
                          Add a slot
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {upcomingSlots.map((slot) => {
                          const parts = getDateParts(slot.date);
                          return (
                            <li
                              key={slot.id}
                              className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                            >
                              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                <span className="text-sm font-bold leading-none">
                                  {parts.day}
                                </span>
                                <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide">
                                  {parts.month}
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="min-w-0 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {formatTime(slot.startTime)} –{" "}
                                    {formatTime(slot.endTime)}
                                  </p>
                                  <span className="shrink-0 text-sm font-semibold">
                                    {inr(slot.price)}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                  {slot.isPeak ? "Peak" : "Off-peak"}
                                  {slot.createdBy
                                    ? ` · by ${slot.createdBy}`
                                    : ""}
                                </p>
                                <div className="mt-1.5">
                                  <Badge
                                    variant="outline"
                                    className={slotStatusBadgeClass(
                                      slot.status
                                    )}
                                  >
                                    {getSlotStatusLabel(slot.status)}
                                  </Badge>
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                <Card className="shadow-sm lg:col-span-2">
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                          <Wallet className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <CardTitle className="text-base font-semibold">
                            Recent Expenses
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Latest recorded expenses
                          </CardDescription>
                        </div>
                      </div>
                      <Link
                        href="/ui/admin/expenses"
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400"
                      >
                        View all
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {recentExpenses.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                          <Wallet className="h-5 w-5" />
                        </span>
                        <p className="text-sm font-medium">
                          No expenses recorded
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Add expenses from the Expenses page.
                        </p>
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {recentExpenses.map((expense) => (
                          <li
                            key={expense.id}
                            className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                {expense.title}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] ${
                                    CATEGORY_STYLES[expense.category] ||
                                    "border-muted-foreground/30 text-muted-foreground"
                                  }`}
                                >
                                  {expense.category}
                                </Badge>
                                <span className="text-[11px] text-muted-foreground">
                                  {formatDate(expense.date)}
                                </span>
                              </div>
                            </div>
                            <span className="shrink-0 text-sm font-semibold text-rose-600 dark:text-rose-400">
                              {inr(expense.amount)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Top expense categories */}
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                      <BarChart3 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="text-base font-semibold">
                        Top Expense Categories
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Where the money is going across all expenses
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {stats.categoryTotals.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      No expenses recorded yet. Add expenses from the Expenses
                      page.
                    </p>
                  ) : (
                    <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                      {stats.categoryTotals.slice(0, 6).map((row) => (
                        <div key={row.name} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="truncate font-medium">
                              {row.name}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {inr(row.amount)} · {row.percent}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-rose-500"
                              style={{ width: `${row.percent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
}
