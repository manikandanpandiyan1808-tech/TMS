"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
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
import { Label } from "@/components/ui/label";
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
  "Turf Rent": "border-purple-500/50 text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/30",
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

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Turf Rent");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [filterCategory, setFilterCategory] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [search, setSearch] = useState("");

  async function loadExpenses() {
    try {
      setError("");
      const res = await fetch("/api/admin/expenses");
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch expenses");
      }

      setExpenses(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExpenses();
  }, []);

  function resetForm(keepDate = true) {
    setTitle("");
    setCategory("Turf Rent");
    setAmount("");
    setNote("");
    if (!keepDate) setDate(today());
    setEditingId(null);
    setFormError("");
  }

  function startEdit(expense: Expense) {
    setEditingId(expense.id);
    setTitle(expense.title);
    setCategory(expense.category);
    setAmount(String(expense.amount));
    setDate(expense.date);
    setNote(expense.note);
    setFormError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSubmitting(true);

    try {
      const url = editingId
        ? `/api/admin/expenses/${editingId}`
        : "/api/admin/expenses";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          amount: Number(amount),
          date,
          note,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || "Failed to save expense");
        return;
      }

      if (editingId) {
        setExpenses((prev) =>
          prev
            .map((item) => (item.id === editingId ? data : item))
            .sort(
              (a, b) =>
                b.date.localeCompare(a.date) || Number(b.id) - Number(a.id)
            )
        );
      } else {
        setExpenses((prev) =>
          [data, ...prev].sort(
            (a, b) =>
              b.date.localeCompare(a.date) || Number(b.id) - Number(a.id)
          )
        );
      }

      resetForm();
    } catch {
      setFormError("Could not connect to the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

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
      if (editingId === expense.id) resetForm();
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

  return (
    <>
      <Header title="Expenses" />
      <div className="min-h-screen bg-muted/40 p-6 md:p-10">
        <div className="max-w-5xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
            <p className="text-sm text-muted-foreground">
              Track turf rent, electricity, balls and other turf expenses.
            </p>
          </div>

          {/* Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardDescription>Total Expenses</CardDescription>
                <CardTitle className="text-3xl">{inr(stats.total)}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {expenses.length} expense(s) recorded
              </CardContent>
            </Card>
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardDescription>This Month</CardDescription>
                <CardTitle className="text-3xl">
                  {inr(stats.monthTotal)}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {new Date().toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </CardContent>
            </Card>
            <Card className="shadow-sm">
              <CardHeader className="pb-2">
                <CardDescription>Filtered Total</CardDescription>
                <CardTitle className="text-3xl">
                  {inr(stats.filteredTotal)}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {filteredExpenses.length} expense(s) shown
              </CardContent>
            </Card>
          </div>

          {/* Add / Edit Expense Form */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">
                    {editingId ? "Edit expense" : "Add a new expense"}
                  </CardTitle>
                  <CardDescription>
                    {editingId
                      ? "Update the expense details and save."
                      : "Record a new expense with category, amount and date."}
                  </CardDescription>
                </div>
                {editingId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => resetForm()}
                  >
                    <X className="h-4 w-4" />
                    Cancel
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {formError && (
                  <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="space-y-2 lg:col-span-2">
                    <Label htmlFor="expense-title">Title</Label>
                    <Input
                      id="expense-title"
                      placeholder="e.g. December turf rent"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expense-category">Category</Label>
                    <select
                      id="expense-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      required
                    >
                      {CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expense-amount">Amount (₹)</Label>
                    <Input
                      id="expense-amount"
                      type="number"
                      min={1}
                      step={1}
                      placeholder="5000"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expense-date">Date</Label>
                    <Input
                      id="expense-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expense-note">Note (optional)</Label>
                  <Input
                    id="expense-note"
                    placeholder="Any extra details about this expense..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  {editingId && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => resetForm()}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : editingId ? (
                      <Pencil className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    {submitting
                      ? "Saving..."
                      : editingId
                        ? "Update Expense"
                        : "Add Expense"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Category Breakdown */}
          {stats.categoryTotals.length > 0 && (
            <Card className="shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Category Breakdown</CardTitle>
                <CardDescription>
                  Where the money is going across all expenses.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {stats.categoryTotals.map((row) => (
                  <div key={row.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{row.name}</span>
                      <span className="text-muted-foreground">
                        {inr(row.amount)} · {row.percent}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Expense List */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-lg">All Expenses</CardTitle>
                  <CardDescription>
                    {filteredExpenses.length} expense(s) found.
                  </CardDescription>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-44"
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
                    className="w-full sm:w-40"
                    aria-label="Filter by month"
                  />
                  <Input
                    placeholder="Search expenses..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full sm:w-48"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {error && (
                <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}

              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="w-[70px]">ID</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Note</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="h-32 text-center text-muted-foreground"
                        >
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Loading expenses...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredExpenses.length > 0 ? (
                      filteredExpenses.map((expense) => (
                        <TableRow key={expense.id}>
                          <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                            {expense.id}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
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
                          <TableCell className="font-medium">
                            {inr(expense.amount)}
                          </TableCell>
                          <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
                            {expense.note || "—"}
                          </TableCell>
                          <TableCell className="text-right space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => startEdit(expense)}
                            >
                              <Pencil className="h-4 w-4" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => handleDelete(expense)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No expenses found. Add your first expense above.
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
