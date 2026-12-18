import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";

import { getSlotStatusLabel, SLOT_STATUS_VALUES } from "@/lib/slot-status";

const ALLOWED_STATUSES = SLOT_STATUS_VALUES;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const slots = await prisma.bookingSlot.findMany({
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
    });

    return NextResponse.json(
      slots.map((slot) => ({
        id: String(slot.id),
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        price: slot.price,
        isPeak: slot.isPeak,
        status: slot.status,
        createdBy: slot.createdBy,
        createdAt: slot.createdAt ? new Date(slot.createdAt).toISOString() : null,
      }))
    );
  } catch (error) {
    console.error("GET_SLOTS_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to fetch booking slots" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    const { date, startTime, endTime, price, isPeak, status, createdBy } = body;

    if (!date || !startTime || !endTime || price === undefined || price === null) {
      return NextResponse.json(
        { error: "Date, start time, end time and price are required." },
        { status: 400 }
      );
    }

    if (typeof date !== "string" || !DATE_PATTERN.test(date)) {
      return NextResponse.json(
        { error: "Date must be in YYYY-MM-DD format." },
        { status: 400 }
      );
    }

    if (
      typeof startTime !== "string" ||
      typeof endTime !== "string" ||
      !TIME_PATTERN.test(startTime) ||
      !TIME_PATTERN.test(endTime)
    ) {
      return NextResponse.json(
        { error: "Start time and end time must be in HH:mm format." },
        { status: 400 }
      );
    }

    if (endTime <= startTime) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return NextResponse.json(
        { error: "Price must be a valid positive number." },
        { status: 400 }
      );
    }

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !ALLOWED_STATUSES.includes(status as (typeof ALLOWED_STATUSES)[number]))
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

    const existing = await prisma.bookingSlot.findUnique({
      where: {
        date_startTime: {
          date,
          startTime,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A slot with this date and start time already exists." },
        { status: 409 }
      );
    }

    const slot = await prisma.bookingSlot.create({
      data: {
        date,
        startTime,
        endTime,
        price: Math.round(numericPrice),
        isPeak: Boolean(isPeak),
        status: typeof status === "string" ? status : "booked",
        createdBy:
          typeof createdBy === "string" && createdBy.trim()
            ? createdBy.trim()
            : "Admin",
      },
    });

    return NextResponse.json(
      {
        id: String(slot.id),
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        price: slot.price,
        isPeak: slot.isPeak,
        status: slot.status,
        createdBy: slot.createdBy,
        createdAt: slot.createdAt ? new Date(slot.createdAt).toISOString() : null,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === "P2002") {
      return NextResponse.json(
        { error: "A slot with this date and start time already exists." },
        { status: 409 }
      );
    }
    console.error("CREATE_SLOT_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to create booking slot" },
      { status: 500 }
    );
  }
}
