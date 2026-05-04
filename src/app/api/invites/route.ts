import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireDm();
    const invites = await prisma.inviteCode.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        campaign: { select: { id: true, name: true } },
        usedBy: { select: { id: true, username: true } },
      },
    });
    return json(invites);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const body = (await req.json()) as {
      campaignId?: string;
      role?: string;
      expiresAt?: string;
    };
    const invite = await prisma.inviteCode.create({
      data: {
        campaignId: body.campaignId || null,
        role: body.role === "dm" ? "dm" : "player",
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      },
      include: {
        campaign: { select: { id: true, name: true } },
      },
    });
    return json(invite, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
