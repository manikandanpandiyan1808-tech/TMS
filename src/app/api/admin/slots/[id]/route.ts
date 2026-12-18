import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";

import { getSlotStatusLabel, SLOT_STATUS_VALUES } from "@/lib/slot-status";

const ALLOWED_STATUSES = SLOT_STATUS_VALUES;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const numericId = Number(id);

    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "Invalid slot ID" }, { status: 400 });
    }

    const body = await request.json();
    const { date, startTime, endTime, price, isPeak, status } = body;

    const data: {
      date?: string;
      startTime?: string;
      endTime?: string;
      price?: number;
      isPeak?: boolean;
      status?: string;
    } = {};

    if (status !== undefined) {
      if (
        typeof status !== "string" ||
        !ALLOWED_STATUSES.includes(status as (typeof ALLOWED_STATUSES)[number])
      ) {
        return NextResponse.json(
          {
            error: `Status must be one of: ${ALLOWED_STATUSES.map(
              (value) => getSlotStatusLabel(value)
            ).join(", ")}.`,
          },
          { status: 400 }
        );
      }
      data.status = status;
    }

    if (date !== undefined) {
      if (typeof date !== "string" || !DATE_PATTERN.test(date)) {
        return NextResponse.json(
          { error: "Date must be in YYYY-MM-DD format." },
          { status: 400 }
        );
      }
      data.date = date;
    }

    if (startTime !== undefined) {
      if (typeof startTime !== "string" || !TIME_PATTERN.test(startTime)) {
        return NextResponse.json(
          { error: "Start time must be in HH:mm format." },
          { status: 400 }
        );
      }
      data.startTime = startTime;
    }

    if (endTime !== undefined) {
      if (typeof endTime !== "string" || !TIME_PATTERN.test(endTime)) {
        return NextResponse.json(
          { error: "End time must be in HH:mm format." },
          { status: 400 }
        );
      }
      data.endTime = endTime;
    }

    if (data.startTime && data.endTime && data.endTime <= data.startTime) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return NextResponse.json(
          { error: "Price must be a valid positive number." },
          { status: 400 }
        );
      }
      data.price = Math.round(numericPrice);
    }

    if (isPeak !== undefined) {
      data.isPeak = Boolean(isPeak);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No fields to update." },
        { status: 400 }
      );
    }

    const slot = await prisma.bookingSlot.update({
      where: { id: numericId },
      data,
    });

    return NextResponse.json({
      id: String(slot.id),
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      price: slot.price,
      isPeak: slot.isPeak,
      status: slot.status,
      createdBy: slot.createdBy,
      createdAt: slot.createdAt ? new Date(slot.createdAt).toISOString() : null,
    });
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === "P2025") {
      return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    }
    if (code === "P2002") {
      return NextResponse.json(
        { error: "A slot with this date and start time already exists." },
        { status: 409 }
      );
    }
    console.error("UPDATE_SLOT_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to update booking slot" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const numericId = Number(id);

    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "Invalid slot ID" }, { status: 400 });
    }

    await prisma.bookingSlot.delete({ where: { id: numericId } });

    return NextResponse.json({ message: "Slot deleted successfully" });
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === "P2025") {
      return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    }
    console.error("DELETE_SLOT_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to delete booking slot" },
      { status: 500 }
    );
  }
}
