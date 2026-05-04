import { prisma } from "@/lib/db";
import { requireDm, requireAuth } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAuth();
    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        members: {
          include: { user: { select: { id: true, username: true, role: true } } },
        },
        _count: { select: { reveals: true } },
      },
    });
    return json(campaigns);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const body = (await req.json()) as { name?: string };
    const name = (body.name ?? "").trim();
    if (!name) return err("Campaign name required");
    const campaign = await prisma.campaign.create({ data: { name } });
    return json(campaign, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
