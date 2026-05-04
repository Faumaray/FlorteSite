import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

// GET /api/reveals?entryId=xxx   → list campaigns this entry is revealed to
export async function GET(req: Request) {
  try {
    await requireDm();
    const { searchParams } = new URL(req.url);
    const entryId = searchParams.get("entryId");
    if (!entryId) return err("entryId required");
    const reveals = await prisma.entryReveal.findMany({
      where: { entryId },
      include: { campaign: { select: { id: true, name: true } } },
    });
    return json(reveals);
  } catch (e) {
    return asResponse(e);
  }
}

// POST /api/reveals   { entryId, campaignId } → reveal
export async function POST(req: Request) {
  try {
    await requireDm();
    const body = (await req.json()) as { entryId?: string; campaignId?: string };
    if (!body.entryId || !body.campaignId) return err("entryId and campaignId required");

    const reveal = await prisma.entryReveal.upsert({
      where: { entryId_campaignId: { entryId: body.entryId, campaignId: body.campaignId } },
      create: { entryId: body.entryId, campaignId: body.campaignId },
      update: {},
    });
    return json(reveal, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}

// DELETE /api/reveals   { entryId, campaignId } → hide
export async function DELETE(req: Request) {
  try {
    await requireDm();
    const body = (await req.json()) as { entryId?: string; campaignId?: string };
    if (!body.entryId || !body.campaignId) return err("entryId and campaignId required");

    await prisma.entryReveal.deleteMany({
      where: { entryId: body.entryId, campaignId: body.campaignId },
    });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
