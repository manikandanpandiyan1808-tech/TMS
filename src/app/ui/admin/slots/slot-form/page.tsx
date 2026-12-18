"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarPlus,
  Loader2,
  Pencil,
  Plus,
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
import { SLOT_STATUS_OPTIONS } from "@/lib/slot-status";

interface BookingSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  isPeak: boolean;
  status: string;
  createdBy: string;
}

const today = () => new Date().toISOString().slice(0, 10);

function SlotForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [date, setDate] = useState(today());
  const [startTime, setStartTime] = useState("06:00");
  const [endTime, setEndTime] = useState("07:00");
  const [price, setPrice] = useState("750");
  const [isPeak, setIsPeak] = useState(false);
  const [status, setStatus] = useState("booked");
  const [createdBy, setCreatedBy] = useState("Admin");

  const [loading, setLoading] = useState(Boolean(editId));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (editId) return;
    const timer = window.setTimeout(() => {
      try {
        const stored = localStorage.getItem("tms_user");
        if (stored) {
          const user = JSON.parse(stored);
          if (user?.name) setCreatedBy(user.name);
        }
      } catch {
        // ignore invalid stored user
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [editId]);

  useEffect(() => {
    if (!editId) return;

    let isMounted = true;

    async function loadSlot() {
      try {
        const res = await fetch("/api/admin/slots");
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to load slot");
        }

        const slot: BookingSlot | undefined = data.find(
          (item: BookingSlot) => item.id === editId
        );

        if (!slot) {
          throw new Error("Slot not found");
        }

        if (!isMounted) return;

        setDate(slot.date);
        setStartTime(slot.startTime);
        setEndTime(slot.endTime);
        setPrice(String(slot.price));
        setIsPeak(slot.isPeak);
        setStatus(slot.status);
        setCreatedBy(slot.createdBy || "Admin");
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Failed to load slot"
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadSlot();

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
        editId ? `/api/admin/slots/${editId}` : "/api/admin/slots",
        {
          method: editId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date,
            startTime,
            endTime,
            price: Number(price),
            isPeak,
            status,
            ...(editId ? {} : { createdBy: createdBy.trim() || "Admin" }),
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save slot");
        return;
      }

      router.push("/ui/admin/slots");
      router.refresh();
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header title={editId ? "Edit Slot" : "Add Slot"} />
      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-3xl min-w-0 space-y-4">
          <Link
            href="/ui/admin/slots"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 dark:text-emerald-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Booking Slots
          </Link>

          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                  {editId ? (
                    <Pencil className="h-4 w-4" />
                  ) : (
                    <CalendarPlus className="h-4 w-4" />
                  )}
                </span>
                <div>
                  <CardTitle className="text-base font-semibold">
                    {editId ? "Edit booking slot" : "Create booking slot"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {editId
                      ? "Update the slot details and save your changes."
                      : "Enter the date, time, price, type and status of the slot."}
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
                  Loading slot...
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="slot-date">Date</Label>
                      <Input
                        id="slot-date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="slot-price">Price (₹)</Label>
                      <Input
                        id="slot-price"
                        type="number"
                        min={0}
                        step={1}
                        placeholder="750"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="slot-start">Start time</Label>
                      <Input
                        id="slot-start"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="slot-end">End time</Label>
                      <Input
                        id="slot-end"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="h-9"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="slot-status">Status</Label>
                      <select
                        id="slot-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {SLOT_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="slot-created-by">Created By</Label>
                      <Input
                        id="slot-created-by"
                        value={createdBy}
                        readOnly
                        disabled
                        className="h-9 bg-slate-50 text-muted-foreground dark:bg-slate-900/60"
                      />
                      <p className="text-xs text-muted-foreground">
                        Taken from your logged-in account name (e.g. mani).
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="slot-peak">Slot type</Label>
                      <label
                        htmlFor="slot-peak"
                        className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/40"
                      >
                        <input
                          id="slot-peak"
                          type="checkbox"
                          checked={isPeak}
                          onChange={(e) => setIsPeak(e.target.checked)}
                          className="h-4 w-4 accent-emerald-600"
                        />
                        Peak hour
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => router.push("/ui/admin/slots")}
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
                          ? "Update Slot"
                          : "Create Slot"}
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

export default function SlotFormPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100svh-4rem)] items-center justify-center gap-2 bg-slate-50 text-muted-foreground dark:bg-slate-950">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading...
        </div>
      }
    >
      <SlotForm />
    </Suspense>
  );
}
