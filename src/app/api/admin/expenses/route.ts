import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const expenses = await prisma.expense.findMany({
      orderBy: [{ date: "desc" }, { id: "desc" }],
    });

    return NextResponse.json(
      expenses.map((expense) => ({
        id: String(expense.id),
        title: expense.title,
        category: expense.category,
        amount: expense.amount,
        date: expense.date,
        note: expense.note ?? "",
        createdAt: expense.createdAt
          ? new Date(expense.createdAt).toISOString()
          : null,
      }))
    );
  } catch (error) {
    console.error("GET_EXPENSES_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to fetch expenses" },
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
    const { title, category, amount, date, note } = body;

    if (!title || !category || amount === undefined || amount === null || !date) {
      return NextResponse.json(
        { error: "Title, category, amount and date are required." },
        { status: 400 }
      );
    }

    if (typeof title !== "string" || title.trim().length < 2) {
      return NextResponse.json(
        { error: "Title must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (typeof category !== "string" || !category.trim()) {
      return NextResponse.json(
        { error: "Category is required." },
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

    const expense = await prisma.expense.create({
      data: {
        title: title.trim(),
        category: category.trim(),
        amount: Math.round(numericAmount),
        date,
        note: typeof note === "string" && note.trim() ? note.trim() : null,
      },
    });

    return NextResponse.json(
      {
        id: String(expense.id),
        title: expense.title,
        category: expense.category,
        amount: expense.amount,
        date: expense.date,
        note: expense.note ?? "",
        createdAt: expense.createdAt
          ? new Date(expense.createdAt).toISOString()
          : null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CREATE_EXPENSE_ERROR:", error);
    return NextResponse.json(
      { error: "Failed to create expense" },
      { status: 500 }
    );
  }
}
