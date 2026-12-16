import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

const ALLOWED_STATUSES = ["available", "booked", "blocked"];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = Number(id);

    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "Invalid slot ID" }, { status: 400 });
    }

    const body = await request.json();
    const { status } = body;

    if (typeof status !== "string" || !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Status must be one of: available, booked, blocked." },
        { status: 400 }
      );
    }

    const slot = await prisma.bookingSlot.update({
      where: { id: numericId },
      data: { status },
    });

    return NextResponse.json({
      id: String(slot.id),
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      price: slot.price,
      isPeak: slot.isPeak,
      status: slot.status,
      createdAt: slot.createdAt ? new Date(slot.createdAt).toISOString() : null,
    });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    }
    console.error("UPDATE_SLOT_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to update booking slot" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = Number(id);

    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "Invalid slot ID" }, { status: 400 });
    }

    await prisma.bookingSlot.delete({ where: { id: numericId } });

    return NextResponse.json({ message: "Slot deleted successfully" });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Slot not found" }, { status: 404 });
    }
    console.error("DELETE_SLOT_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to delete booking slot" },
      { status: 500 }
    );
  }
}
