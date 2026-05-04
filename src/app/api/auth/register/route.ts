import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
      code?: string;
    };
    const username = (body.username ?? "").trim();
    const password = body.password ?? "";
    const code = (body.code ?? "").trim();

    if (!username || !password) return err("Username and password required");
    if (username.length < 2) return err("Username must be at least 2 characters");
    if (password.length < 6) return err("Password must be at least 6 characters");
    if (!code) return err("Invite code required");

    const invite = await prisma.inviteCode.findUnique({
      where: { code },
    });
    if (!invite) return err("Invalid invite code", 404);
    if (invite.usedById) return err("This invite has already been used", 409);
    if (invite.expiresAt && invite.expiresAt < new Date())
      return err("This invite has expired", 410);

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) return err("Username already taken", 409);

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: { username, passwordHash, role: invite.role },
      });
      await tx.inviteCode.update({
        where: { id: invite.id },
        data: { usedById: newUser.id },
      });
      if (invite.campaignId) {
        await tx.campaignMember.create({
          data: { userId: newUser.id, campaignId: invite.campaignId },
        });
      }
      return newUser;
    });

    const session = await getSession();
    session.userId = user.id;
    session.username = user.username;
    session.role = user.role as "dm" | "player";
    await session.save();

    return json({ ok: true, role: user.role }, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
