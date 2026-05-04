import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = (body.username ?? "").trim();
    const password = body.password ?? "";
    if (!username || !password) return err("Username and password required");

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) return err("Invalid credentials", 401);
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return err("Invalid credentials", 401);

    const session = await getSession();
    session.userId = user.id;
    session.username = user.username;
    session.role = user.role as "dm" | "player";
    await session.save();
    return json({ ok: true, role: user.role });
  } catch (e) {
    return asResponse(e);
  }
}
