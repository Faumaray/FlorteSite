import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";
import { getOrCreateWorld } from "@/lib/world";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dmCount = await prisma.user.count({ where: { role: "dm" } });
    return json({ needsSetup: dmCount === 0 });
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const dmCount = await prisma.user.count({ where: { role: "dm" } });
    if (dmCount > 0) return err("Setup already completed", 409);

    const body = (await req.json()) as {
      username?: string;
      password?: string;
      worldName?: string;
      tagline?: string;
      era?: string;
      playerPassword?: string;
    };

    const username = (body.username ?? "").trim();
    const password = body.password ?? "";
    if (!username || password.length < 6)
      return err("Username and a password of 6+ chars are required");

    const passwordHash = await bcrypt.hash(password, 10);
    const dm = await prisma.user.create({
      data: { username, passwordHash, role: "dm" },
    });

    if (body.playerPassword && body.playerPassword.length >= 4) {
      const ph = await bcrypt.hash(body.playerPassword, 10);
      await prisma.user.create({
        data: { username: "player", passwordHash: ph, role: "player" },
      });
    }

    await getOrCreateWorld();
    if (body.worldName || body.tagline || body.era) {
      await prisma.world.update({
        where: { id: 1 },
        data: {
          name: body.worldName?.trim() || "My World",
          tagline: body.tagline?.trim() ?? "",
          era: body.era?.trim() ?? "",
        },
      });
    }

    const session = await getSession();
    session.userId = dm.id;
    session.username = dm.username;
    session.role = "dm";
    await session.save();

    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
