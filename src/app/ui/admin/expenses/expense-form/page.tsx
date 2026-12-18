"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  Save,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

function ExpenseForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Turf Rent");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(Boolean(editId));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editId) return;

    let isMounted = true;

    async function loadExpense() {
      try {
        const res = await fetch("/api/admin/expenses");
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to load expense");
        }

        const expense: Expense | undefined = data.find(
          (item: Expense) => item.id === editId
        );

        if (!expense) {
          throw new Error("Expense not found");
        }

        if (!isMounted) return;

        setTitle(expense.title);
        setCategory(expense.category);
        setAmount(String(expense.amount));
        setDate(expense.date);
        setNote(expense.note);
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load expense"
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadExpense();

    return () => {
      isMounted = false;
    };
  }, [editId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(
        editId ? `/api/admin/expenses/${editId}` : "/api/admin/expenses",
        {
          method: editId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            category,
            amount: Number(amount),
            date,
            note,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save expense");
        return;
      }

      router.push("/ui/admin/expenses");
      router.refresh();
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header title={editId ? "Edit Expense" : "Add Expense"} />
      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-3xl min-w-0 space-y-4">
          <Link
            href="/ui/admin/expenses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Expenses
          </Link>

          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                  {editId ? (
                    <Pencil className="h-4 w-4" />
                  ) : (
                    <Receipt className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-base font-semibold">
                    {editId ? "Edit expense" : "Create expense"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {editId
                      ? "Update the expense details and save your changes."
                      : "Record a new expense like turf rent, electricity or ball purchase."}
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

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                  Loading expense...
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="expense-title">Title</Label>
                      <Input
                        id="expense-title"
                        placeholder="e.g. December turf rent"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="expense-category">Category</Label>
                      <select
                        id="expense-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
                        className="h-9"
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
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="expense-note">Note (optional)</Label>
                      <Input
                        id="expense-note"
                        placeholder="Any extra details about this expense..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="h-9"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => router.push("/ui/admin/expenses")}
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
                          ? "Update Expense"
                          : "Create Expense"}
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

export default function ExpenseFormPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100svh-4rem)] items-center justify-center gap-2 bg-slate-50 text-muted-foreground dark:bg-slate-950">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading...
        </div>
      }
    >
      <ExpenseForm />
    </Suspense>
  );
}
