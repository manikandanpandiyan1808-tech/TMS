"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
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
import Header from "@/components/global/header";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "customer" | string;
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
  available: number;
  booked: number;
  blocked: number;
  peak: number;
  revenue: number;
  expenses: number;
}

type ReportPeriod = "daily" | "weekly" | "monthly";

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
  available: 0,
  booked: 0,
  blocked: 0,
  peak: 0,
  revenue: 0,
  expenses: 0,
});

export default function ReportsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [slots, setSlots] = useState<BookingSlot[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<ReportPeriod>("daily");

  async function loadReports() {
    try {
      setLoading(true);
      setError("");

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

      setUsers(usersData);
      setSlots(slotsData);
      setExpenses(expensesData);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const stats = useMemo(() => {
    const admins = users.filter((u) => u.role.toLowerCase() === "admin").length;
    const customers = users.filter(
      (u) => u.role.toLowerCase() === "customer"
    ).length;

    const available = slots.filter((s) => s.status === "available").length;
    const booked = slots.filter((s) => s.status === "booked").length;
    const blocked = slots.filter((s) => s.status === "blocked").length;

    const bookedRevenue = slots
      .filter((s) => s.status === "booked")
      .reduce((sum, s) => sum + s.price, 0);
    const potentialRevenue = slots.reduce((sum, s) => sum + s.price, 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthExpenses = expenses
      .filter((e) => e.date.startsWith(currentMonth))
      .reduce((sum, e) => sum + e.amount, 0);
    const netIncome = bookedRevenue - totalExpenses;

    const peakSlots = slots.filter((s) => s.isPeak).length;
    const offPeakSlots = slots.length - peakSlots;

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
        percent: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      totalUsers: users.length,
      admins,
      customers,
      totalSlots: slots.length,
      available,
      booked,
      blocked,
      bookedRevenue,
      potentialRevenue,
      totalExpenses,
      monthExpenses,
      netIncome,
      peakSlots,
      offPeakSlots,
      categoryTotals,
    };
  }, [users, slots, expenses]);

  const periodSummaries = useMemo<PeriodSummary[]>(() => {
    // First aggregate raw daily totals
    const dailyMap = new Map<string, PeriodSummary>();

    for (const slot of slots) {
      let current = dailyMap.get(slot.date);
      if (!current) {
        current = emptySummary(slot.date, formatDate(slot.date));
        dailyMap.set(slot.date, current);
      }
      current.total += 1;
      if (slot.status === "available") current.available += 1;
      else if (slot.status === "booked") {
        current.booked += 1;
        current.revenue += slot.price;
      } else if (slot.status === "blocked") current.blocked += 1;
      if (slot.isPeak) current.peak += 1;
    }

    for (const expense of expenses) {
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
      target.available += day.available;
      target.booked += day.booked;
      target.blocked += day.blocked;
      target.peak += day.peak;
      target.revenue += day.revenue;
      target.expenses += day.expenses;
    }

    return Array.from(grouped.values()).sort((a, b) =>
      b.key.localeCompare(a.key)
    );
  }, [slots, expenses, period]);

  const periodTotals = useMemo(() => {
    return periodSummaries.reduce(
      (acc, row) => ({
        total: acc.total + row.total,
        booked: acc.booked + row.booked,
        revenue: acc.revenue + row.revenue,
        expenses: acc.expenses + row.expenses,
      }),
      { total: 0, booked: 0, revenue: 0, expenses: 0 }
    );
  }, [periodSummaries]);

  const periodLabels: Record<ReportPeriod, string> = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
  };

  const occupancyRate =
    stats.totalSlots > 0
      ? Math.round((stats.booked / stats.totalSlots) * 100)
      : 0;

  return (
    <>
      <Header title="Reports" />
      <div className="min-h-screen bg-muted/40 p-6 md:p-10">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
              <p className="text-sm text-muted-foreground">
                Overview of users, booking slots, revenue and expenses.
              </p>
            </div>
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
          </div>

          {error && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading reports...
            </div>
          ) : (
            <>
              {/* Overall Summary Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <CardDescription>Total Users</CardDescription>
                    <CardTitle className="text-3xl">
                      {stats.totalUsers}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {stats.admins} admin(s) · {stats.customers} customer(s)
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <CardDescription>Total Slots</CardDescription>
                    <CardTitle className="text-3xl">
                      {stats.totalSlots}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {stats.peakSlots} peak · {stats.offPeakSlots} off-peak
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <CardDescription>Occupancy</CardDescription>
                    <CardTitle className="text-3xl">
                      {occupancyRate}%
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {stats.booked} booked · {stats.available} available ·{" "}
                    {stats.blocked} blocked
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <CardDescription>Booked Revenue</CardDescription>
                    <CardTitle className="text-3xl">
                      {inr(stats.bookedRevenue)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {inr(stats.potentialRevenue)} total slot value
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <CardDescription>Total Expenses</CardDescription>
                    <CardTitle className="text-3xl text-rose-600 dark:text-rose-400">
                      {inr(stats.totalExpenses)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {inr(stats.monthExpenses)} this month ·{" "}
                    {expenses.length} expense(s)
                  </CardContent>
                </Card>

                <Card className="shadow-sm">
                  <CardHeader className="pb-2">
                    <CardDescription>Net Income</CardDescription>
                    <CardTitle
                      className={`text-3xl ${
                        stats.netIncome >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {inr(stats.netIncome)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    Booked revenue − total expenses
                  </CardContent>
                </Card>
              </div>

              {/* Daily / Weekly / Monthly Report */}
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        {periodLabels[period]} Report
                      </CardTitle>
                      <CardDescription>
                        Slot, revenue and expense summary grouped by{" "}
                        {period === "daily"
                          ? "day"
                          : period === "weekly"
                            ? "week (Mon – Sun)"
                            : "month"}
                        .
                      </CardDescription>
                    </div>

                    <div className="flex gap-1 rounded-lg border bg-muted/40 p-1">
                      {(["daily", "weekly", "monthly"] as ReportPeriod[]).map(
                        (item) => (
                          <Button
                            key={item}
                            type="button"
                            size="sm"
                            variant={period === item ? "default" : "ghost"}
                            onClick={() => setPeriod(item)}
                          >
                            {periodLabels[item]}
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Period Totals */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">
                        Slots / Booked
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {periodTotals.total} / {periodTotals.booked}
                      </p>
                    </div>
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">Revenue</p>
                      <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                        {inr(periodTotals.revenue)}
                      </p>
                    </div>
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">Expenses</p>
                      <p className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
                        {inr(periodTotals.expenses)}
                      </p>
                    </div>
                    <div className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">Net</p>
                      <p
                        className={`mt-1 text-xl font-bold ${
                          periodTotals.revenue - periodTotals.expenses >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {inr(periodTotals.revenue - periodTotals.expenses)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-md border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead>{periodLabels[period]}</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Available</TableHead>
                          <TableHead>Booked</TableHead>
                          <TableHead>Blocked</TableHead>
                          <TableHead>Peak</TableHead>
                          <TableHead>Revenue</TableHead>
                          <TableHead>Expenses</TableHead>
                          <TableHead>Net</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {periodSummaries.length > 0 ? (
                          periodSummaries.map((summary) => {
                            const net = summary.revenue - summary.expenses;
                            return (
                              <TableRow key={summary.key}>
                                <TableCell className="font-medium">
                                  {summary.label}
                                </TableCell>
                                <TableCell>{summary.total}</TableCell>
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className="border-green-500/50 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30"
                                  >
                                    {summary.available}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className="border-blue-500/50 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30"
                                  >
                                    {summary.booked}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="secondary">
                                    {summary.blocked}
                                  </Badge>
                                </TableCell>
                                <TableCell>{summary.peak}</TableCell>
                                <TableCell className="font-medium">
                                  {inr(summary.revenue)}
                                </TableCell>
                                <TableCell className="text-rose-600 dark:text-rose-400">
                                  {inr(summary.expenses)}
                                </TableCell>
                                <TableCell
                                  className={`font-medium ${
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
                              className="h-32 text-center text-muted-foreground"
                            >
                              No booking slot or expense data available yet.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                      {periodSummaries.length > 0 && (
                        <TableFooter>
                          <TableRow className="bg-muted/50 font-semibold">
                            <TableCell>Total</TableCell>
                            <TableCell>{periodTotals.total}</TableCell>
                            <TableCell>
                              {periodSummaries.reduce(
                                (sum, row) => sum + row.available,
                                0
                              )}
                            </TableCell>
                            <TableCell>{periodTotals.booked}</TableCell>
                            <TableCell>
                              {periodSummaries.reduce(
                                (sum, row) => sum + row.blocked,
                                0
                              )}
                            </TableCell>
                            <TableCell>
                              {periodSummaries.reduce(
                                (sum, row) => sum + row.peak,
                                0
                              )}
                            </TableCell>
                            <TableCell>{inr(periodTotals.revenue)}</TableCell>
                            <TableCell className="text-rose-600 dark:text-rose-400">
                              {inr(periodTotals.expenses)}
                            </TableCell>
                            <TableCell>
                              {inr(
                                periodTotals.revenue - periodTotals.expenses
                              )}
                            </TableCell>
                          </TableRow>
                        </TableFooter>
                      )}
                    </Table>
                  </div>
                </CardContent>
              </Card>

              {/* Slot Status Breakdown */}
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">Slot Status Breakdown</CardTitle>
                  <CardDescription>
                    Distribution of all booking slots by status.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {stats.totalSlots === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No booking slots yet. Add slots from the Booking Slots
                      page to see reports.
                    </p>
                  ) : (
                    (
                      [
                        {
                          label: "Available",
                          value: stats.available,
                          barClass: "bg-green-500",
                        },
                        {
                          label: "Booked",
                          value: stats.booked,
                          barClass: "bg-blue-500",
                        },
                        {
                          label: "Blocked",
                          value: stats.blocked,
                          barClass: "bg-slate-400",
                        },
                      ] as const
                    ).map((row) => {
                      const percent =
                        stats.totalSlots > 0
                          ? Math.round((row.value / stats.totalSlots) * 100)
                          : 0;
                      return (
                        <div key={row.label} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium">{row.label}</span>
                            <span className="text-muted-foreground">
                              {row.value} slot(s) · {percent}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full ${row.barClass}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>

              {/* Expense Breakdown */}
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">Expense Breakdown</CardTitle>
                  <CardDescription>
                    Total expenses by category.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {stats.categoryTotals.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No expenses recorded yet. Add expenses from the Expenses
                      page to see them here.
                    </p>
                  ) : (
                    stats.categoryTotals.map((row) => (
                      <div key={row.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{row.name}</span>
                          <span className="text-muted-foreground">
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
                    ))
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
