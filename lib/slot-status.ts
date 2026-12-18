export type SlotStatus = "booked" | "payment_received" | "cancelled";

export const SLOT_STATUS_OPTIONS: {
  value: SlotStatus;
  label: string;
  description: string;
}[] = [
  {
    value: "booked",
    label: "Booked",
    description: "Booking confirmed, payment pending",
  },
  {
    value: "payment_received",
    label: "Payment Received",
    description: "Booking confirmed and payment collected",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    description: "Booking cancelled",
  },
];

export const SLOT_STATUS_VALUES: SlotStatus[] = SLOT_STATUS_OPTIONS.map(
  (option) => option.value
);

export const getSlotStatusLabel = (status: string) =>
  SLOT_STATUS_OPTIONS.find((option) => option.value === status)?.label ??
  status;

/** Booked and payment received both hold the slot; cancelled does not. */
export const isActiveSlotStatus = (status: string) =>
  status === "booked" || status === "payment_received";

/** Revenue is counted for active bookings (booked + payment received). */
export const isRevenueSlotStatus = isActiveSlotStatus;

export const slotStatusBadgeClass = (status: string) =>
  status === "payment_received"
    ? "border-emerald-500/50 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
    : status === "booked"
      ? "border-blue-500/50 bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400"
      : status === "cancelled"
        ? "border-rose-500/50 bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
        : "border-muted-foreground/30 text-muted-foreground";
