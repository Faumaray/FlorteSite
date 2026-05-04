import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const me = await requireDm();
    const { id } = await ctx.params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return err("Not found", 404);
    const b = (await req.json()) as Partial<{
      username: string; password: string; role: string;
    }>;

    const data: {
      username?: string;
      role?: string;
      passwordHash?: string;
    } = {};

    if (b.username !== undefined) {
      const u = b.username.trim();
      if (!u) return err("Username cannot be empty");
      if (u !== target.username) {
        const dup = await prisma.user.findUnique({ where: { username: u } });
        if (dup) return err("Username already taken", 409);
      }
      data.username = u;
    }

    if (b.password !== undefined) {
      if (b.password.length < 6) return err("Password must be 6+ chars");
      data.passwordHash = await bcrypt.hash(b.password, 10);
    }

    if (b.role !== undefined) {
      const role = b.role === "dm" ? "dm" : "player";
      if (target.role === "dm" && role !== "dm") {
        const dms = await prisma.user.count({ where: { role: "dm" } });
        if (dms <= 1) return err("Cannot demote the last DM", 400);
      }
      data.role = role;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, username: true, role: true, createdAt: true },
    });
    return json(updated);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const me = await requireDm();
    const { id } = await ctx.params;
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return err("Not found", 404);
    if (target.role === "dm") {
      const dms = await prisma.user.count({ where: { role: "dm" } });
      if (dms <= 1) return err("Cannot delete the last DM", 400);
    }
    if (target.id === me.userId) {
      return err("Use another DM to delete your own account", 400);
    }
    await prisma.user.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
