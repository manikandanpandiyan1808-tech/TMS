"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarX,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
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

interface BookingSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  isPeak: boolean;
  status: "available" | "booked" | "blocked" | string;
  createdBy: string;
  createdAt: string | null;
}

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
    weekday: "short",
  });
};

const inr = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

const statusBadgeClass = (status: string) =>
  status === "available"
    ? "border-green-500/50 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-950/30 capitalize"
    : status === "booked"
      ? "border-blue-500/50 text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 capitalize"
      : "border-muted-foreground/30 text-muted-foreground capitalize";

async function fetchSlots(): Promise<BookingSlot[]> {
  const res = await fetch("/api/admin/slots");
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Failed to fetch booking slots");
  }

  return data;
}

export default function BookingSlotsPage() {
  const [slots, setSlots] = useState<BookingSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filterDate, setFilterDate] = useState("");
  const [search, setSearch] = useState("");
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    fetchSlots()
      .then((data) => {
        if (!cancelled) setSlots(data);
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
        slot.status.toLowerCase().includes(query) ||
        (slot.createdBy || "").toLowerCase().includes(query)
      );
    });
  }, [slots, filterDate, search]);

  const stats = useMemo(() => {
    const available = slots.filter((s) => s.status === "available").length;
    const booked = slots.filter((s) => s.status === "booked").length;
    const blocked = slots.filter((s) => s.status === "blocked").length;
    return {
      total: slots.length,
      available,
      booked,
      blocked,
    };
  }, [slots]);

  const statCards = [
    {
      label: "Total Slots",
      value: stats.total,
      sub: "All booking slots",
      icon: CalendarDays,
      iconClass:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
    },
    {
      label: "Available",
      value: stats.available,
      sub: "Ready to book",
      icon: CheckCircle2,
      iconClass:
        "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400",
    },
    {
      label: "Booked",
      value: stats.booked,
      sub: "Confirmed bookings",
      icon: CalendarClock,
      iconClass:
        "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
    },
    {
      label: "Blocked",
      value: stats.blocked,
      sub: "Unavailable slots",
      icon: Ban,
      iconClass:
        "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    },
  ];

  return (
    <>
      <Header
        title="Booking Slots"
        actionLabel="Add New Slot"
        actionIcon={<Plus className="h-4 w-4" />}
        onActionClick={() => router.push("/ui/admin/slots/slot-form")}
      />
      <div className="min-h-screen bg-slate-50 p-5 dark:bg-slate-950 md:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Booking Slots
            </h1>
            <p className="text-sm text-muted-foreground">
              Add and manage hourly turf slots for your customers.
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
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${stat.iconClass}`}
                    >
                      <stat.icon className="h-4 w-4" />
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

          {/* Slot list */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                  <div>
                    <CardTitle className="text-base font-semibold">
                      All Slots
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {filteredSlots.length} slot(s) shown · {stats.available}{" "}
                      available · {stats.booked} booked
                    </CardDescription>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="h-9 w-full sm:w-40"
                    aria-label="Filter by date"
                  />
                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search slots..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-9 w-full pl-8"
                    />
                  </div>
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
                        Date
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Time
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Price
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Type
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Created By
                      </TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Status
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
                          colSpan={8}
                          className="h-40 text-center text-muted-foreground"
                        >
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Loading booking slots...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredSlots.length > 0 ? (
                      filteredSlots.map((slot) => (
                        <TableRow
                          key={slot.id}
                          className="transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                        >
                          <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                            {slot.id}
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-medium text-foreground">
                            {formatDate(slot.date)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {formatTime(slot.startTime)} –{" "}
                            {formatTime(slot.endTime)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-semibold">
                            {inr(slot.price)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                slot.isPeak
                                  ? "border-amber-500/50 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                                  : "border-slate-300/70 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                              }
                            >
                              {slot.isPeak ? "Peak" : "Off-peak"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                {(slot.createdBy || "A")
                                  .charAt(0)
                                  .toUpperCase()}
                              </span>
                              <span className="whitespace-nowrap text-sm text-muted-foreground">
                                {slot.createdBy || "—"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={statusBadgeClass(slot.status)}
                            >
                              {slot.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Edit slot"
                                aria-label={`Edit slot ${slot.id}`}
                                onClick={() =>
                                  router.push(
                                    `/ui/admin/slots/slot-form?id=${slot.id}`
                                  )
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title={
                                  slot.status === "booked"
                                    ? "Mark available"
                                    : "Mark booked"
                                }
                                aria-label={
                                  slot.status === "booked"
                                    ? "Mark slot available"
                                    : "Mark slot booked"
                                }
                                onClick={() => handleStatusChange(slot)}
                              >
                                {slot.status === "booked" ? (
                                  <CalendarX className="h-3.5 w-3.5" />
                                ) : (
                                  <CalendarCheck className="h-3.5 w-3.5" />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Delete slot"
                                aria-label={`Delete slot ${slot.id}`}
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => handleDelete(slot.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="h-48 text-center"
                        >
                          <div className="flex flex-col items-center justify-center gap-2">
                            <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                              <CalendarDays className="h-5 w-5" />
                            </span>
                            <p className="text-sm font-medium">
                              No booking slots found
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Try adjusting your filters or add your first slot.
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
