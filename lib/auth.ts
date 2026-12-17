import { SignJWT, jwtVerify } from "jose";

export const AUTH_COOKIE_NAME = "tms_token";
export const SESSION_DURATION_SECONDS = 24 * 60 * 60; // 24 hours

export interface AuthTokenPayload {
  userId: number;
  name: string;
  email: string;
  role: string;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "tms-development-secret-change-me-in-production"
      : "");

  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not set.");
  }

  return new TextEncoder().encode(secret);
}

export async function signAuthToken(
  payload: AuthTokenPayload
): Promise<{ token: string; expiresAt: string }> {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + SESSION_DURATION_SECONDS;

  const token = await new SignJWT({
    userId: payload.userId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .sign(getSecretKey());

  return {
    token,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export async function verifyAuthToken(
  token: string | undefined | null
): Promise<(AuthTokenPayload & { exp?: number }) | null> {
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });

    const userId = Number(payload.userId);
    if (
      !Number.isInteger(userId) ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }

    return {
      userId,
      name: typeof payload.name === "string" ? payload.name : payload.email,
      email: payload.email,
      role: payload.role,
      exp: typeof payload.exp === "number" ? payload.exp : undefined,
    };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  return cookieHeader.split(";").reduce<Record<string, string>>((acc, part) => {
    const index = part.indexOf("=");
    if (index === -1) return acc;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) acc[key] = decodeURIComponent(value);
    return acc;
  }, {});
}

export function getTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const cookies = parseCookies(request.headers.get("cookie"));
  return cookies[AUTH_COOKIE_NAME] || null;
}

export async function getAuthUser(
  request: Request
): Promise<(AuthTokenPayload & { exp?: number }) | null> {
  const token = getTokenFromRequest(request);
  return verifyAuthToken(token);
}
