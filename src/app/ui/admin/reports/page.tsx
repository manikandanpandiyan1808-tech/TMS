"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  IndianRupee,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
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
import { Label } from "@/components/ui/label";
import Header from "@/components/global/header";
import {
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
}

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  note: string;
}

interface PeriodSummary {
  key: string;
  label: string;
  total: number;
  booked: number;
  paymentReceived: number;
  cancelled: number;
  peak: number;
  revenue: number;
  expenses: number;
}

type ReportPeriod = "daily" | "weekly" | "monthly";
type DatePreset = "all" | "today" | "7d" | "month";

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

const toIsoDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const parseIsoDate = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const getPresetRange = (preset: DatePreset): { from: string; to: string } => {
  if (preset === "all") return { from: "", to: "" };
  const today = new Date();
  const end = toIsoDate(today);
  if (preset === "today") return { from: end, to: end };
  if (preset === "7d") {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { from: toIsoDate(start), to: end };
  }
  return { from: `${end.slice(0, 7)}-01`, to: end };
};

const CATEGORY_BAR_COLORS: Record<string, string> = {
  "Turf Rent": "bg-purple-500",
  Electricity: "bg-amber-500",
  "Sports Equipment (Balls)": "bg-blue-500",
  Maintenance: "bg-rose-500",
  Water: "bg-cyan-500",
  "Staff Salary": "bg-emerald-500",
  Cleaning: "bg-teal-500",
  Other: "bg-slate-400",
};

/** Monday of the week for a YYYY-MM-DD date. */
const getWeekStart = (date: string) => {
  const parsed = parseIsoDate(date);
  const day = parsed.getDay(); // 0 = Sunday
  const diff = (day + 6) % 7; // days since Monday
  parsed.setDate(parsed.getDate() - diff);
  return toIsoDate(parsed);
};

const getWeekEnd = (weekStart: string) => {
  const parsed = parseIsoDate(weekStart);
  parsed.setDate(parsed.getDate() + 6);
  return toIsoDate(parsed);
};

const formatMonth = (monthKey: string) => {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const inr = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

const emptySummary = (key: string, label: string): PeriodSummary => ({
  key,
  label,
  total: 0,
  booked: 0,
  paymentReceived: 0,
  cancelled: 0,
  peak: 0,
  revenue: 0,
  expenses: 0,
});

async function fetchReportsData(): Promise<{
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

export default function ReportsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [slots, setSlots] = useState<BookingSlot[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<ReportPeriod>("daily");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const hasDateFilter = Boolean(fromDate || toDate);

  function handleFromChange(value: string) {
    setFromDate(value);
    if (value && toDate && value > toDate) {
      setToDate(value);
    }
  }

  function handleToChange(value: string) {
    setToDate(value);
    if (value && fromDate && value < fromDate) {
      setFromDate(value);
    }
  }

  function clearDateFilter() {
    setFromDate("");
    setToDate("");
  }

  function applyPreset(preset: DatePreset) {
    const range = getPresetRange(preset);
    setFromDate(range.from);
    setToDate(range.to);
  }

  useEffect(() => {
    let cancelled = false;

    fetchReportsData()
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

  async function loadReports() {
    try {
      setLoading(true);
      setError("");
      const data = await fetchReportsData();
      setUsers(data.users);
      setSlots(data.slots);
      setExpenses(data.expenses);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredSlots = useMemo(
    () =>
      slots.filter((slot) => {
        if (fromDate && slot.date < fromDate) return false;
        if (toDate && slot.date > toDate) return false;
        return true;
      }),
    [slots, fromDate, toDate]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter((expense) => {
        if (fromDate && expense.date < fromDate) return false;
        if (toDate && expense.date > toDate) return false;
        return true;
      }),
    [expenses, fromDate, toDate]
  );

  const stats = useMemo(() => {
    const booked = filteredSlots.filter((s) => s.status === "booked").length;
    const paymentReceived = filteredSlots.filter(
      (s) => s.status === "payment_received"
    ).length;
    const cancelled = filteredSlots.filter(
      (s) => s.status === "cancelled"
    ).length;
    const activeBookings = booked + paymentReceived;

    const bookedRevenue = filteredSlots
      .filter((s) => isRevenueSlotStatus(s.status))
      .reduce((sum, s) => sum + s.price, 0);
    const potentialRevenue = filteredSlots.reduce((sum, s) => sum + s.price, 0);

    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthExpenses = filteredExpenses
      .filter((e) => e.date.startsWith(currentMonth))
      .reduce((sum, e) => sum + e.amount, 0);
    const netIncome = bookedRevenue - totalExpenses;

    const peakSlots = filteredSlots.filter((s) => s.isPeak).length;
    const offPeakSlots = filteredSlots.length - peakSlots;

    const expenseByCategory = new Map<string, number>();
    for (const expense of filteredExpenses) {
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
      totalUsers: users.length,
      totalSlots: filteredSlots.length,
      booked,
      paymentReceived,
      cancelled,
      activeBookings,
      bookedRevenue,
      potentialRevenue,
      totalExpenses,
      monthExpenses,
      netIncome,
      peakSlots,
      offPeakSlots,
      categoryTotals,
    };
  }, [users, filteredSlots, filteredExpenses]);

  const periodSummaries = useMemo<PeriodSummary[]>(() => {
    // First aggregate raw daily totals
    const dailyMap = new Map<string, PeriodSummary>();

    for (const slot of filteredSlots) {
      let current = dailyMap.get(slot.date);
      if (!current) {
        current = emptySummary(slot.date, formatDate(slot.date));
        dailyMap.set(slot.date, current);
      }
      current.total += 1;
      if (slot.status === "booked") current.booked += 1;
      else if (slot.status === "payment_received") current.paymentReceived += 1;
      else if (slot.status === "cancelled") current.cancelled += 1;
      if (isRevenueSlotStatus(slot.status)) current.revenue += slot.price;
      if (slot.isPeak) current.peak += 1;
    }

    for (const expense of filteredExpenses) {
      let current = dailyMap.get(expense.date);
      if (!current) {
        current = emptySummary(expense.date, formatDate(expense.date));
        dailyMap.set(expense.date, current);
      }
      current.expenses += expense.amount;
    }

    const days = Array.from(dailyMap.values());

    if (period === "daily") {
      return days.sort((a, b) => b.key.localeCompare(a.key));
    }

    const grouped = new Map<string, PeriodSummary>();

    for (const day of days) {
      const key =
        period === "weekly" ? getWeekStart(day.key) : day.key.slice(0, 7);
      const label =
        period === "weekly"
          ? `${formatDate(key)} – ${formatDate(getWeekEnd(key))}`
          : formatMonth(key);

      let target = grouped.get(key);
      if (!target) {
        target = emptySummary(key, label);
        grouped.set(key, target);
      }

      target.total += day.total;
      target.booked += day.booked;
      target.paymentReceived += day.paymentReceived;
      target.cancelled += day.cancelled;
      target.peak += day.peak;
      target.revenue += day.revenue;
      target.expenses += day.expenses;
    }

    return Array.from(grouped.values()).sort((a, b) =>
      b.key.localeCompare(a.key)
    );
  }, [filteredSlots, filteredExpenses, period]);

  const periodTotals = useMemo(() => {
    return periodSummaries.reduce(
      (acc, row) => ({
        total: acc.total + row.total,
        booked: acc.booked + row.booked,
        paymentReceived: acc.paymentReceived + row.paymentReceived,
        cancelled: acc.cancelled + row.cancelled,
        revenue: acc.revenue + row.revenue,
        expenses: acc.expenses + row.expenses,
      }),
      {
        total: 0,
        booked: 0,
        paymentReceived: 0,
        cancelled: 0,
        revenue: 0,
        expenses: 0,
      }
    );
  }, [periodSummaries]);

  const periodLabels: Record<ReportPeriod, string> = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
  };

  const occupancyRate =
    stats.totalSlots > 0
      ? Math.round((stats.activeBookings / stats.totalSlots) * 100)
      : 0;

  const rangeLabel = hasDateFilter
    ? `${fromDate ? formatDate(fromDate) : "Start"} – ${
        toDate ? formatDate(toDate) : "Latest"
      }`
    : "All time";

  const datePresets: { key: DatePreset; label: string }[] = [
    { key: "all", label: "All time" },
    { key: "today", label: "Today" },
    { key: "7d", label: "Last 7 days" },
    { key: "month", label: "This month" },
  ];

  const kpis = [
    {
      label: "Total Users",
      value: String(stats.totalUsers),
      sub: "All registered accounts",
      icon: Users,
      iconClass:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
      valueClass: "text-slate-900 dark:text-white",
    },
    {
      label: "Total Slots",
      value: String(stats.totalSlots),
      sub: `${stats.peakSlots} peak · ${stats.offPeakSlots} off-peak`,
      icon: CalendarDays,
      iconClass:
        "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400",
      valueClass: "text-slate-900 dark:text-white",
    },
    {
      label: "Occupancy",
      value: `${occupancyRate}%`,
      sub: `${stats.booked} booked · ${stats.paymentReceived} payment received · ${stats.cancelled} cancelled`,
      icon: Activity,
      iconClass:
        "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
      valueClass: "text-slate-900 dark:text-white",
    },
    {
      label: "Booking Revenue",
      value: inr(stats.bookedRevenue),
      sub: `${inr(stats.potentialRevenue)} total slot value`,
      icon: IndianRupee,
      iconClass:
        "bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400",
      valueClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Total Expenses",
      value: inr(stats.totalExpenses),
      sub: `${inr(stats.monthExpenses)} this month · ${filteredExpenses.length} expense(s)`,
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

  const periodNet = periodTotals.revenue - periodTotals.expenses;
  const topCategory = stats.categoryTotals[0];
  const statusBreakdown = (
    [
      {
        label: "Booked",
        value: stats.booked,
        tileClass: "border-blue-500/20 bg-blue-50/80 dark:bg-blue-950/25",
        valueClass: "text-blue-700 dark:text-blue-400",
      },
      {
        label: "Payment Received",
        value: stats.paymentReceived,
        tileClass:
          "border-emerald-500/20 bg-emerald-50/80 dark:bg-emerald-950/25",
        valueClass: "text-emerald-700 dark:text-emerald-400",
      },
      {
        label: "Cancelled",
        value: stats.cancelled,
        tileClass: "border-rose-500/20 bg-rose-50/80 dark:bg-rose-950/25",
        valueClass: "text-rose-700 dark:text-rose-400",
      },
    ] as const
  ).map((row) => ({
    ...row,
    percent:
      stats.totalSlots > 0
        ? Math.round((row.value / stats.totalSlots) * 100)
        : 0,
  }));

  return (
    <>
      <Header title="Reports">
        <Button
          variant="outline"
          size="sm"
          onClick={loadReports}
          disabled={loading}
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </Header>
      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-6xl min-w-0 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
            <p className="text-sm text-muted-foreground">
              Overview of users, booking slots, revenue and expenses.
            </p>
          </div>

          {/* Report period & custom date range */}
          <Card className="shadow-sm">
            <CardContent className="space-y-4 px-4 py-4 sm:px-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <CalendarRange className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      Report period &amp; date range
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Choose a grouping and narrow by custom dates
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-500/20 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
                    <CalendarDays className="h-3 w-3 shrink-0" />
                    {rangeLabel}
                  </span>
                  {hasDateFilter && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearDateFilter}
                      className="h-8 shrink-0 px-2 text-xs"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t pt-4 2xl:flex-row 2xl:items-end 2xl:justify-between">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end 2xl:shrink-0">
                  <div className="w-full space-y-1.5 sm:w-auto">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Group by
                    </Label>
                    <div className="flex h-9 w-full items-center gap-1 rounded-lg border bg-muted/40 p-1 sm:w-fit">
                      {(["daily", "weekly", "monthly"] as ReportPeriod[]).map(
                        (item) => {
                          const Icon =
                            item === "daily"
                              ? CalendarDays
                              : item === "weekly"
                                ? CalendarRange
                                : CalendarClock;
                          return (
                            <Button
                              key={item}
                              type="button"
                              size="sm"
                              variant={period === item ? "default" : "ghost"}
                              onClick={() => setPeriod(item)}
                              className="h-7 flex-1 gap-1.5 px-2.5 text-xs sm:flex-none"
                            >
                              <Icon className="h-3.5 w-3.5" />
                              {periodLabels[item]}
                            </Button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="report-from"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        From date
                      </Label>
                      <Input
                        id="report-from"
                        type="date"
                        value={fromDate}
                        onChange={(e) => handleFromChange(e.target.value)}
                        className="h-9 w-full sm:w-36"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="report-to"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        To date
                      </Label>
                      <Input
                        id="report-to"
                        type="date"
                        value={toDate}
                        onChange={(e) => handleToChange(e.target.value)}
                        className="h-9 w-full sm:w-36"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 2xl:shrink-0 2xl:flex-nowrap">
                  <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Quick select
                  </span>
                  {datePresets.map((preset) => {
                    const range = getPresetRange(preset.key);
                    const active =
                      fromDate === range.from && toDate === range.to;
                    return (
                      <Button
                        key={preset.key}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        onClick={() => applyPreset(preset.key)}
                        className="h-8 whitespace-nowrap rounded-full px-3 text-xs"
                      >
                        {preset.label}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {error && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-32 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800"
                  />
                ))}
              </div>
              <div className="h-96 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800" />
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="h-64 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800" />
                <div className="h-64 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800" />
              </div>
            </div>
          ) : (
            <>
              {/* Overall Summary Cards */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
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
                        className={`break-words text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${kpi.valueClass}`}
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

              {/* Daily / Weekly / Monthly Report */}
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                      <CalendarDays className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="text-base font-semibold">
                        {periodLabels[period]} Report
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Slot, revenue and expense summary grouped by{" "}
                        {period === "daily"
                          ? "day"
                          : period === "weekly"
                            ? "week (Mon – Sun)"
                            : "month"}
                        .
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Period Totals */}
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-xl border bg-slate-50/60 px-3 py-2.5 dark:bg-slate-900/40">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Slots / Active
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums">
                        {periodTotals.total} /{" "}
                        {periodTotals.booked + periodTotals.paymentReceived}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/70 px-3 py-2.5 dark:bg-emerald-950/25">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Revenue
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {inr(periodTotals.revenue)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-rose-500/20 bg-rose-50/70 px-3 py-2.5 dark:bg-rose-950/25">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Expenses
                      </p>
                      <p className="mt-1 text-xl font-bold tabular-nums text-rose-700 dark:text-rose-400">
                        {inr(periodTotals.expenses)}
                      </p>
                    </div>
                    <div
                      className={`rounded-xl border px-3 py-2.5 ${
                        periodNet >= 0
                          ? "border-violet-500/20 bg-violet-50/70 dark:bg-violet-950/25"
                          : "border-rose-500/20 bg-rose-50/70 dark:bg-rose-950/25"
                      }`}
                    >
                      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Net
                      </p>
                      <p
                        className={`mt-1 text-xl font-bold tabular-nums ${
                          periodNet >= 0
                            ? "text-violet-700 dark:text-violet-400"
                            : "text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {inr(periodNet)}
                      </p>
                    </div>
                  </div>

                  <div className="hidden overflow-x-auto rounded-xl border lg:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 dark:bg-slate-900/60 dark:hover:bg-slate-900/60">
                          <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {periodLabels[period]}
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Total
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Booked
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Payment Received
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Cancelled
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Peak
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Revenue
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Expenses
                          </TableHead>
                          <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Net
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {periodSummaries.length > 0 ? (
                          periodSummaries.map((summary) => {
                            const net = summary.revenue - summary.expenses;
                            return (
                              <TableRow
                                key={summary.key}
                                className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                              >
                                <TableCell className="whitespace-nowrap font-medium">
                                  {summary.label}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {summary.total}
                                </TableCell>
                                <TableCell className="text-right">
                                  <Badge
                                    variant="outline"
                                    className={`tabular-nums ${slotStatusBadgeClass(
                                      "booked"
                                    )}`}
                                  >
                                    {summary.booked}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Badge
                                    variant="outline"
                                    className={`tabular-nums ${slotStatusBadgeClass(
                                      "payment_received"
                                    )}`}
                                  >
                                    {summary.paymentReceived}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Badge
                                    variant="outline"
                                    className={`tabular-nums ${slotStatusBadgeClass(
                                      "cancelled"
                                    )}`}
                                  >
                                    {summary.cancelled}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right tabular-nums">
                                  {summary.peak}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                                  {inr(summary.revenue)}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-right tabular-nums text-rose-600 dark:text-rose-400">
                                  {inr(summary.expenses)}
                                </TableCell>
                                <TableCell
                                  className={`whitespace-nowrap text-right font-medium tabular-nums ${
                                    net >= 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                  }`}
                                >
                                  {inr(net)}
                                </TableCell>
                              </TableRow>
                            );
                          })
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={9}
                              className="h-48 text-center"
                            >
                              <div className="flex flex-col items-center justify-center gap-2">
                                <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                                  <CalendarDays className="h-5 w-5" />
                                </span>
                                <p className="text-sm font-medium">
                                  {hasDateFilter
                                    ? "No report data for this date range"
                                    : "No report data available"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {hasDateFilter
                                    ? "Try selecting a different date range or clear the filter."
                                    : "Add booking slots or expenses to see reports here."}
                                </p>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                      {periodSummaries.length > 0 && (
                        <TableFooter>
                          <TableRow className="bg-slate-50/80 font-semibold hover:bg-slate-50/80 dark:bg-slate-900/60 dark:hover:bg-slate-900/60">
                            <TableCell>Total</TableCell>
                            <TableCell className="text-right tabular-nums">
                              {periodTotals.total}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {periodTotals.booked}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {periodTotals.paymentReceived}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {periodTotals.cancelled}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {periodSummaries.reduce(
                                (sum, row) => sum + row.peak,
                                0
                              )}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                              {inr(periodTotals.revenue)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-rose-600 dark:text-rose-400">
                              {inr(periodTotals.expenses)}
                            </TableCell>
                            <TableCell
                              className={`text-right tabular-nums ${
                                periodNet >= 0
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              }`}
                            >
                              {inr(periodNet)}
                            </TableCell>
                          </TableRow>
                        </TableFooter>
                      )}
                    </Table>
                  </div>

                  {/* Mobile / tablet period summary cards */}
                  <div className="space-y-3 lg:hidden">
                    {periodSummaries.length === 0 ? (
                      <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border px-4 text-center">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                          <CalendarDays className="h-5 w-5" />
                        </span>
                        <p className="text-sm font-medium">
                          {hasDateFilter
                            ? "No report data for this date range"
                            : "No report data available"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {hasDateFilter
                            ? "Try selecting a different date range or clear the filter."
                            : "Add booking slots or expenses to see reports here."}
                        </p>
                      </div>
                    ) : (
                      periodSummaries.map((summary) => {
                        const net = summary.revenue - summary.expenses;
                        return (
                          <div
                            key={summary.key}
                            className="rounded-xl border bg-card p-4 shadow-xs"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="min-w-0 break-words text-sm font-semibold text-foreground">
                                {summary.label}
                              </p>
                              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                {summary.total} total · {summary.peak} peak
                              </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant="outline"
                                className={slotStatusBadgeClass("booked")}
                              >
                                {summary.booked} Booked
                              </Badge>
                              <Badge
                                variant="outline"
                                className={slotStatusBadgeClass(
                                  "payment_received"
                                )}
                              >
                                {summary.paymentReceived} Payment Received
                              </Badge>
                              <Badge
                                variant="outline"
                                className={slotStatusBadgeClass("cancelled")}
                              >
                                {summary.cancelled} Cancelled
                              </Badge>
                            </div>

                            <div className="mt-3 grid grid-cols-3 gap-2 border-t pt-3">
                              <div className="min-w-0">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                  Revenue
                                </p>
                                <p className="mt-0.5 break-words text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                  {inr(summary.revenue)}
                                </p>
                              </div>
                              <div className="min-w-0">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                  Expenses
                                </p>
                                <p className="mt-0.5 break-words text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                                  {inr(summary.expenses)}
                                </p>
                              </div>
                              <div className="min-w-0">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                  Net
                                </p>
                                <p
                                  className={`mt-0.5 break-words text-sm font-bold tabular-nums ${
                                    net >= 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                  }`}
                                >
                                  {inr(net)}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Breakdowns */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Slot Status Breakdown */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                          <CalendarDays className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <CardTitle className="text-base font-semibold">
                            Slot Status Breakdown
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Distribution of booking slots by status
                          </CardDescription>
                        </div>
                      </div>
                      {stats.totalSlots > 0 && (
                        <span className="shrink-0 rounded-full border border-blue-500/20 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-blue-700 dark:bg-blue-950/30 dark:text-blue-400">
                          {stats.totalSlots} total
                        </span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {stats.totalSlots === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-center">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                          <CalendarDays className="h-5 w-5" />
                        </span>
                        <p className="text-sm font-medium">
                          No booking slots yet
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {hasDateFilter
                            ? "No slots in the selected date range."
                            : "Add slots from the Booking Slots page to see reports."}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <div className="flex items-end justify-between gap-2">
                            <div>
                              <p className="text-3xl font-bold tracking-tight tabular-nums">
                                {occupancyRate}%
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                Active occupancy
                              </p>
                            </div>
                            <p className="pb-1 text-xs text-muted-foreground tabular-nums">
                              {stats.activeBookings} of {stats.totalSlots}{" "}
                              slot(s) active
                            </p>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-blue-500 transition-all"
                              style={{ width: `${occupancyRate}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {statusBreakdown.map((row) => (
                            <div
                              key={row.label}
                              className={`rounded-xl border px-3 py-2.5 ${row.tileClass}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <p
                                  className={`text-lg font-bold leading-none tabular-nums ${row.valueClass}`}
                                >
                                  {row.value}
                                </p>
                                <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
                                  {row.percent}%
                                </span>
                              </div>
                              <p className="mt-1.5 text-[11px] text-muted-foreground">
                                {row.label}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                          <span>{stats.peakSlots} peak slot(s)</span>
                          <span>{stats.offPeakSlots} off-peak slot(s)</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Expense Breakdown */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                          <BarChart3 className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <CardTitle className="text-base font-semibold">
                            Expense Breakdown
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Total expenses by category
                          </CardDescription>
                        </div>
                      </div>
                      {topCategory && (
                        <span className="hidden shrink-0 rounded-full border border-amber-500/20 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 sm:inline-flex dark:bg-amber-950/30 dark:text-amber-400">
                          Top: {topCategory.name}
                        </span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {stats.categoryTotals.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-center">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                          <Wallet className="h-5 w-5" />
                        </span>
                        <p className="text-sm font-medium">
                          No expenses recorded
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {hasDateFilter
                            ? "No expenses in the selected date range."
                            : "Add expenses from the Expenses page to see them here."}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <p className="text-2xl font-bold tracking-tight tabular-nums text-rose-600 dark:text-rose-400">
                            {inr(stats.totalExpenses)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Across {stats.categoryTotals.length} category(ies)
                          </p>
                        </div>

                        <div className="space-y-3.5">
                          {stats.categoryTotals.map((row) => {
                            const barClass =
                              CATEGORY_BAR_COLORS[row.name] || "bg-rose-500";
                            return (
                              <div key={row.name} className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2 text-sm">
                                  <span className="flex min-w-0 items-center gap-2 font-medium">
                                    <span
                                      className={`h-2 w-2 shrink-0 rounded-full ${barClass}`}
                                    />
                                    <span className="truncate">{row.name}</span>
                                  </span>
                                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                    {inr(row.amount)} · {row.percent}%
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                  <div
                                    className={`h-full rounded-full ${barClass}`}
                                    style={{ width: `${row.percent}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
