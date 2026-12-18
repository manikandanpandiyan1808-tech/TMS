"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  Wallet,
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

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  note: string;
  createdAt: string | null;
}

const CATEGORIES = [
  "Turf Rent",
  "Electricity",
  "Sports Equipment (Balls)",
  "Maintenance",
  "Water",
  "Staff Salary",
  "Cleaning",
  "Other",
] as const;

const today = () => new Date().toISOString().slice(0, 10);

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

const inr = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

async function fetchExpenses(): Promise<Expense[]> {
  const res = await fetch("/api/admin/expenses");
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Failed to fetch expenses");
  }

  return data;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filterCategory, setFilterCategory] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [search, setSearch] = useState("");
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    fetchExpenses()
      .then((data) => {
        if (!cancelled) setExpenses(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "An unexpected error occurred"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(expense: Expense) {
    if (!confirm(`Delete "${expense.title}"?`)) return;

    try {
      const res = await fetch(`/api/admin/expenses/${expense.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to delete expense");
        return;
      }

      setExpenses((prev) => prev.filter((item) => item.id !== expense.id));
    } catch {
      alert("Could not connect to the server to delete the expense.");
    }
  }

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return expenses.filter((expense) => {
      if (filterCategory && expense.category !== filterCategory) return false;
      if (filterMonth && !expense.date.startsWith(filterMonth)) return false;
      if (!query) return true;
      return (
        expense.title.toLowerCase().includes(query) ||
        expense.category.toLowerCase().includes(query) ||
        expense.note.toLowerCase().includes(query)
      );
    });
  }, [expenses, filterCategory, filterMonth, search]);

  const stats = useMemo(() => {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const currentMonth = today().slice(0, 7);
    const monthTotal = expenses
      .filter((e) => e.date.startsWith(currentMonth))
      .reduce((sum, e) => sum + e.amount, 0);
    const filteredTotal = filteredExpenses.reduce(
      (sum, e) => sum + e.amount,
      0
    );

    const byCategory = new Map<string, number>();
    for (const expense of expenses) {
      byCategory.set(
        expense.category,
        (byCategory.get(expense.category) || 0) + expense.amount
      );
    }
    const categoryTotals = Array.from(byCategory.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percent: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return { total, monthTotal, filteredTotal, categoryTotals };
  }, [expenses, filteredExpenses]);

  const topCategory = stats.categoryTotals[0];

  const kpis = [
    {
      label: "Total Expenses",
      value: inr(stats.total),
      sub: `${expenses.length} expense(s) recorded`,
      icon: Wallet,
      iconClass:
        "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400",
      valueClass: "text-rose-600 dark:text-rose-400",
    },
    {
      label: "This Month",
      value: inr(stats.monthTotal),
      sub: new Date().toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      }),
      icon: CalendarDays,
      iconClass:
        "bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400",
      valueClass: "text-slate-900 dark:text-white",
    },
    {
      label: "Filtered Total",
      value: inr(stats.filteredTotal),
      sub: `${filteredExpenses.length} expense(s) shown`,
      icon: TrendingDown,
      iconClass:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
      valueClass: "text-slate-900 dark:text-white",
    },
    {
      label: "Top Category",
      value: topCategory ? topCategory.name : "—",
      sub: topCategory
        ? `${inr(topCategory.amount)} · ${topCategory.percent}% of total`
        : "No expenses recorded yet",
      icon: BarChart3,
      iconClass:
        "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400",
      valueClass: "text-slate-900 dark:text-white text-base leading-snug sm:text-xl",
    },
  ];

  return (
    <>
      <Header
        title="Expenses"
        actionLabel="Add New Expense"
        actionIcon={<Plus className="h-4 w-4" />}
        onActionClick={() => router.push("/ui/admin/expenses/expense-form")}
      />
      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-6xl min-w-0 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
            <p className="text-sm text-muted-foreground">
              Track turf rent, electricity, balls and other turf expenses.
            </p>
          </div>

          {/* Summary cards */}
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
                    className={`break-words text-2xl font-bold leading-tight tracking-tight ${kpi.valueClass}`}
                    title={kpi.value}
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

          {error && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* Category breakdown */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                  <BarChart3 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-base font-semibold">
                    Category Breakdown
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Where the money is going across all expenses
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {stats.categoryTotals.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-center">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-medium">No expenses recorded</p>
                  <p className="text-xs text-muted-foreground">
                    Add an expense to see the category breakdown.
                  </p>
                </div>
              ) : (
                <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {stats.categoryTotals.map((row) => (
                    <div key={row.name} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-medium">{row.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {inr(row.amount)} · {row.percent}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${
                            CATEGORY_BAR_COLORS[row.name] || "bg-rose-500"
                          }`}
                          style={{ width: `${row.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Expense list */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                    <Wallet className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle className="text-base font-semibold">
                      All Expenses
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {filteredExpenses.length} expense(s) found ·{" "}
                      {inr(stats.filteredTotal)} total
                    </CardDescription>
                  </div>
                </div>

                <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:w-auto xl:flex-wrap xl:items-center">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 xl:w-44"
                    aria-label="Filter by category"
                  >
                    <option value="">All categories</option>
                    {CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="month"
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    className="h-9 w-full xl:w-40"
                    aria-label="Filter by month"
                  />
                  <div className="relative w-full sm:col-span-2 xl:col-span-1 xl:w-52">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search expenses..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-9 w-full pl-8"
                    />
                  </div>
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
                        Date
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Title
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Category
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Amount
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Note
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
                            Loading expenses...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredExpenses.length > 0 ? (
                      filteredExpenses.map((expense) => (
                        <TableRow
                          key={expense.id}
                          className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                        >
                          <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                            {expense.id}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {formatDate(expense.date)}
                          </TableCell>
                          <TableCell className="font-medium text-foreground">
                            {expense.title}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                CATEGORY_STYLES[expense.category] ??
                                "border-muted-foreground/30 text-muted-foreground"
                              }
                            >
                              {expense.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-semibold text-rose-600 dark:text-rose-400">
                            {inr(expense.amount)}
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
                            {expense.note || "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Edit expense"
                                aria-label={`Edit expense ${expense.id}`}
                                onClick={() =>
                                  router.push(
                                    `/ui/admin/expenses/expense-form?id=${expense.id}`
                                  )
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Delete expense"
                                aria-label={`Delete expense ${expense.id}`}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => handleDelete(expense)}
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
                              <Wallet className="h-5 w-5" />
                            </span>
                            <p className="text-sm font-medium">
                              No expenses found
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Try adjusting your filters or add your first
                              expense.
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile / tablet expense cards */}
              <div className="lg:hidden">
                {loading ? (
                  <div className="flex h-40 items-center justify-center gap-2 rounded-xl border text-sm text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Loading expenses...
                  </div>
                ) : filteredExpenses.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border px-4 text-center">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Wallet className="h-5 w-5" />
                    </span>
                    <p className="text-sm font-medium">No expenses found</p>
                    <p className="text-xs text-muted-foreground">
                      Try adjusting your filters or add your first expense.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredExpenses.map((expense) => (
                      <div
                        key={expense.id}
                        className="rounded-xl border bg-card p-4 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-semibold text-foreground">
                              {expense.title}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {formatDate(expense.date)}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-rose-600 dark:text-rose-400">
                            {inr(expense.amount)}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={
                              CATEGORY_STYLES[expense.category] ??
                              "border-muted-foreground/30 text-muted-foreground"
                            }
                          >
                            {expense.category}
                          </Badge>
                          <span className="ml-auto text-[11px] font-medium text-muted-foreground">
                            #{expense.id}
                          </span>
                        </div>

                        {expense.note && (
                          <p className="mt-2.5 break-words rounded-lg bg-muted/50 px-2.5 py-2 text-xs text-muted-foreground">
                            {expense.note}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            title="Edit expense"
                            aria-label={`Edit expense ${expense.id}`}
                            className="h-8 gap-1.5"
                            onClick={() =>
                              router.push(
                                `/ui/admin/expenses/expense-form?id=${expense.id}`
                              )
                            }
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Delete expense"
                            aria-label={`Delete expense ${expense.id}`}
                            className="h-8 gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleDelete(expense)}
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
