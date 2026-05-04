import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireDm();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, username: true, role: true, createdAt: true },
    });
    return json(users);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const b = (await req.json()) as Partial<{
      username: string; password: string; role: string;
    }>;
    const username = (b.username ?? "").trim();
    const password = b.password ?? "";
    const role = b.role === "dm" ? "dm" : "player";
    if (!username || password.length < 6)
      return err("username + password (6+ chars) required");
    const exists = await prisma.user.findUnique({ where: { username } });
    if (exists) return err("Username already taken", 409);
    const passwordHash = await bcrypt.hash(password, 10);
    const u = await prisma.user.create({
      data: { username, passwordHash, role },
      select: { id: true, username: true, role: true, createdAt: true },
    });
    return json(u, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
