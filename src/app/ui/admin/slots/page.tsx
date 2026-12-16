"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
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

interface BookingSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  isPeak: boolean;
  status: "available" | "booked" | "blocked" | string;
  createdAt: string | null;
}

const today = () => new Date().toISOString().slice(0, 10);

const formatTime = (time: string) => {
  const [hourStr, minute] = time.split(":");
  const hour = Number(hourStr);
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
    weekday: "short",
  });
};

export default function BookingSlotsPage() {
  const [slots, setSlots] = useState<BookingSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [date, setDate] = useState(today());
  const [startTime, setStartTime] = useState("06:00");
  const [endTime, setEndTime] = useState("07:00");
  const [price, setPrice] = useState("750");
  const [isPeak, setIsPeak] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [filterDate, setFilterDate] = useState("");
  const [search, setSearch] = useState("");

  async function loadSlots() {
    try {
      setError("");
      const res = await fetch("/api/admin/slots");
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch booking slots");
      }

      setSlots(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSlots();
  }, []);

  async function handleCreateSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          startTime,
          endTime,
          price: Number(price),
          isPeak,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || "Failed to create booking slot");
        return;
      }

      setSlots((prev) =>
        [...prev, data].sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            a.startTime.localeCompare(b.startTime)
        )
      );
      setStartTime("");
      setEndTime("");
      setPrice("");
      setIsPeak(false);
    } catch {
      setFormError("Could not connect to the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(slot: BookingSlot) {
    const nextStatus = slot.status === "booked" ? "available" : "booked";

    try {
      const res = await fetch(`/api/admin/slots/${slot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Failed to update slot");
        return;
      }

      setSlots((prev) =>
        prev.map((item) => (item.id === slot.id ? data : item))
      );
    } catch {
      alert("Could not connect to the server to update the slot.");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this slot?")) return;

    try {
      const res = await fetch(`/api/admin/slots/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to delete slot");
        return;
      }

      setSlots((prev) => prev.filter((slot) => slot.id !== id));
    } catch {
      alert("Could not connect to the server to delete the slot.");
    }
  }

  const filteredSlots = useMemo(() => {
    const query = search.trim().toLowerCase();
    return slots.filter((slot) => {
      if (filterDate && slot.date !== filterDate) return false;
      if (!query) return true;
      return (
        slot.date.includes(query) ||
        slot.startTime.includes(query) ||
        slot.endTime.includes(query) ||
        slot.status.toLowerCase().includes(query)
      );
    });
  }, [slots, filterDate, search]);

  const availableCount = slots.filter((s) => s.status === "available").length;
  const bookedCount = slots.filter((s) => s.status === "booked").length;

  return (
    <>
      <Header title="Booking Slots" />
      <div className="min-h-screen bg-muted/40 p-6 md:p-10">
        <div className="max-w-5xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Booking Slots
            </h1>
            <p className="text-sm text-muted-foreground">
              Add and manage hourly turf slots for your customers.
            </p>
          </div>

          {/* Add slot form */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Add a new slot</CardTitle>
              <CardDescription>
                Choose a date, an hour range and the slot price.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateSlot} className="space-y-4">
                {formError && (
                  <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="space-y-2">
                    <Label htmlFor="slot-date">Date</Label>
                    <Input
                      id="slot-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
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
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="slot-peak">Slot type</Label>
                    <label
                      htmlFor="slot-peak"
                      className="flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm"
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

                <div className="flex justify-end">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    {submitting ? "Adding..." : "Add Slot"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Slot list */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-lg">All Slots</CardTitle>
                  <CardDescription>
                    {filteredSlots.length} slot(s) shown · {availableCount}{" "}
                    available · {bookedCount} booked
                  </CardDescription>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="w-full sm:w-44"
                    aria-label="Filter by date"
                  />
                  <Input
                    placeholder="Search slots..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full sm:w-56"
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
                      <TableHead className="w-[80px]">ID</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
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
                            Loading booking slots...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredSlots.length > 0 ? (
                      filteredSlots.map((slot) => (
                        <TableRow key={slot.id}>
                          <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                            {slot.id}
                          </TableCell>
                          <TableCell className="font-medium text-foreground">
                            {formatDate(slot.date)}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatTime(slot.startTime)} –{" "}
                            {formatTime(slot.endTime)}
                          </TableCell>
                          <TableCell className="font-medium">
                            ₹{slot.price.toLocaleString("en-IN")}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={slot.isPeak ? "default" : "secondary"}
                            >
                              {slot.isPeak ? "Peak" : "Off-peak"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                slot.status === "available"
                                  ? "border-green-500/50 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30 capitalize"
                                  : slot.status === "booked"
                                    ? "border-blue-500/50 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 capitalize"
                                    : "border-muted-foreground/30 text-muted-foreground capitalize"
                              }
                            >
                              {slot.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStatusChange(slot)}
                            >
                              {slot.status === "booked"
                                ? "Mark Available"
                                : "Mark Booked"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => handleDelete(slot.id)}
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
                          No booking slots found. Add your first slot above.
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
