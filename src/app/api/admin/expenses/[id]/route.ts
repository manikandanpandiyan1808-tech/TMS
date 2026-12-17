import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";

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
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
    }

    const body = await request.json();
    const { title, category, amount, date, note } = body;

    if (!title || !category || amount === undefined || amount === null || !date) {
      return NextResponse.json(
        { error: "Title, category, amount and date are required." },
        { status: 400 }
      );
    }

    if (typeof date !== "string" || !DATE_PATTERN.test(date)) {
      return NextResponse.json(
        { error: "Date must be in YYYY-MM-DD format." },
        { status: 400 }
      );
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a valid positive number." },
        { status: 400 }
      );
    }

    const expense = await prisma.expense.update({
      where: { id: numericId },
      data: {
        title: String(title).trim(),
        category: String(category).trim(),
        amount: Math.round(numericAmount),
        date,
        note: typeof note === "string" && note.trim() ? note.trim() : null,
      },
    });

    return NextResponse.json({
      id: String(expense.id),
      title: expense.title,
      category: expense.category,
      amount: expense.amount,
      date: expense.date,
      note: expense.note ?? "",
      createdAt: expense.createdAt
        ? new Date(expense.createdAt).toISOString()
        : null,
    });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }
    console.error("UPDATE_EXPENSE_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to update expense" },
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
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
    }

    await prisma.expense.delete({ where: { id: numericId } });

    return NextResponse.json({ message: "Expense deleted successfully" });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }
    console.error("DELETE_EXPENSE_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to delete expense" },
      { status: 500 }
    );
  }
}
