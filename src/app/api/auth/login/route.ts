import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import {
  AUTH_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  signAuthToken,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (user && (await bcrypt.compare(password, user.password))) {
      const { token, expiresAt } = await signAuthToken({
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      });

      const response = NextResponse.json({
        success: true,
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token,
        expiresAt,
      });

      response.cookies.set({
        name: AUTH_COOKIE_NAME,
        value: token,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_DURATION_SECONDS,
      });

      return response;
    }

    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  } catch (error) {
    console.error("LOGIN_ERROR:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}