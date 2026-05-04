import { cookies } from "next/headers";
import { getIronSession, type SessionOptions } from "iron-session";

export type Role = "dm" | "player";

export interface SessionData {
  userId?: string;
  username?: string;
  role?: Role;
}

const password = process.env.SESSION_SECRET;
if (!password || password.length < 32) {
  throw new Error(
    "SESSION_SECRET env var must be set and at least 32 characters long"
  );
}

export const sessionOptions: SessionOptions = {
  password,
  cookieName: "florthoritania_session",
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  },
};

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function requireDm() {
  const s = await getSession();
  if (s.role !== "dm") {
    throw new Response("Forbidden", { status: 403 });
  }
  return s;
}

export async function requireAuth() {
  const s = await getSession();
  if (!s.userId || !s.role) {
    throw new Response("Unauthorized", { status: 401 });
  }
  return s;
}
