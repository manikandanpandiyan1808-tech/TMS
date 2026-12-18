"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CalendarX,
  Check,
  Loader2,
  MoreHorizontal,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Header from "@/components/global/header";
import {
  getSlotStatusLabel,
  SLOT_STATUS_OPTIONS,
  slotStatusBadgeClass,
  type SlotStatus,
} from "@/lib/slot-status";

interface BookingSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  isPeak: boolean;
  status: SlotStatus | string;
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
  const [filterStatus, setFilterStatus] = useState("");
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

  async function handleStatusChange(slot: BookingSlot, nextStatus: SlotStatus) {
    if (slot.status === nextStatus) return;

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
      if (filterStatus && slot.status !== filterStatus) return false;
      if (!query) return true;
      return (
        slot.date.includes(query) ||
        slot.startTime.includes(query) ||
        slot.endTime.includes(query) ||
        slot.status.toLowerCase().includes(query) ||
        getSlotStatusLabel(slot.status).toLowerCase().includes(query) ||
        (slot.createdBy || "").toLowerCase().includes(query)
      );
    });
  }, [slots, filterDate, filterStatus, search]);

  const stats = useMemo(() => {
    const booked = slots.filter((s) => s.status === "booked").length;
    const paymentReceived = slots.filter(
      (s) => s.status === "payment_received"
    ).length;
    const cancelled = slots.filter((s) => s.status === "cancelled").length;
    return {
      total: slots.length,
      booked,
      paymentReceived,
      cancelled,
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
      label: "Booked",
      value: stats.booked,
      sub: "Payment pending",
      icon: CalendarClock,
      iconClass:
        "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
    },
    {
      label: "Payment Received",
      value: stats.paymentReceived,
      sub: "Payment collected",
      icon: BadgeCheck,
      iconClass:
        "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400",
    },
    {
      label: "Cancelled",
      value: stats.cancelled,
      sub: "Cancelled bookings",
      icon: CalendarX,
      iconClass:
        "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400",
    },
  ];

  function renderStatusMenu(
    slot: BookingSlot,
    variant: "icon" | "labeled" = "icon"
  ) {
    const isLabeled = variant === "labeled";
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant={isLabeled ? "outline" : "ghost"}
              size={isLabeled ? "sm" : "icon-sm"}
              title="Change status"
              aria-label={`Change status for slot ${slot.id}`}
              className={isLabeled ? "h-8 gap-1.5" : undefined}
            />
          }
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
          {isLabeled && <span>Status</span>}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Update status</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            {SLOT_STATUS_OPTIONS.map((option) => {
              const Icon =
                option.value === "booked"
                  ? CalendarClock
                  : option.value === "payment_received"
                    ? BadgeCheck
                    : CalendarX;
              const isCurrent = slot.status === option.value;
              return (
                <DropdownMenuItem
                  key={option.value}
                  onClick={() => handleStatusChange(slot, option.value)}
                  className="cursor-pointer"
                >
                  <Icon className="h-4 w-4" />
                  <span className="flex-1">{option.label}</span>
                  {isCurrent && <Check className="h-4 w-4 text-emerald-600" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <>
      <Header
        title="Booking Slots"
        actionLabel="Add New Slot"
        actionIcon={<Plus className="h-4 w-4" />}
        onActionClick={() => router.push("/ui/admin/slots/slot-form")}
      />
      <div className="min-h-[calc(100svh-4rem)] bg-slate-50 p-4 dark:bg-slate-950 sm:p-5 md:p-8">
        <div className="mx-auto max-w-6xl min-w-0 space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Booking Slots
            </h1>
            <p className="text-sm text-muted-foreground">
              Add and manage hourly turf slots for your customers.
            </p>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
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
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle className="text-base font-semibold">
                      All Slots
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {filteredSlots.length} slot(s) shown · {stats.booked}{" "}
                      booked · {stats.paymentReceived} payment received
                    </CardDescription>
                  </div>
                </div>

                <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:w-auto xl:items-center">
                  <Input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="h-9 w-full xl:w-40"
                    aria-label="Filter by date"
                  />
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 xl:w-44"
                    aria-label="Filter by status"
                  >
                    <option value="">All statuses</option>
                    {SLOT_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <div className="relative w-full sm:col-span-2 xl:col-span-1 xl:w-56">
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
                              className={slotStatusBadgeClass(slot.status)}
                            >
                              {getSlotStatusLabel(slot.status)}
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
                              {renderStatusMenu(slot)}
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

              {/* Mobile / tablet slot cards */}
              <div className="lg:hidden">
                {loading ? (
                  <div className="flex h-40 items-center justify-center gap-2 rounded-xl border text-sm text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Loading booking slots...
                  </div>
                ) : filteredSlots.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border px-4 text-center">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <CalendarDays className="h-5 w-5" />
                    </span>
                    <p className="text-sm font-medium">No booking slots found</p>
                    <p className="text-xs text-muted-foreground">
                      Try adjusting your filters or add your first slot.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="rounded-xl border bg-card p-4 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">
                              {formatDate(slot.date)}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {formatTime(slot.startTime)} –{" "}
                              {formatTime(slot.endTime)}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold">
                            {inr(slot.price)}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={slotStatusBadgeClass(slot.status)}
                          >
                            {getSlotStatusLabel(slot.status)}
                          </Badge>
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
                          <span className="ml-auto text-[11px] font-medium text-muted-foreground">
                            #{slot.id}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                          <div className="mr-auto flex min-w-0 items-center gap-2">
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-50 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                              {(slot.createdBy || "A")
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                              {slot.createdBy || "—"}
                            </span>
                          </div>
                          <div className="ml-auto flex flex-wrap items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              title="Edit slot"
                              aria-label={`Edit slot ${slot.id}`}
                              className="h-8 gap-1.5"
                              onClick={() =>
                                router.push(
                                  `/ui/admin/slots/slot-form?id=${slot.id}`
                                )
                              }
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            {renderStatusMenu(slot, "labeled")}
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Delete slot"
                              aria-label={`Delete slot ${slot.id}`}
                              className="h-8 gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => handleDelete(slot.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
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
