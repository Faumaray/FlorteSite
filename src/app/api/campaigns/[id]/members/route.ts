import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireDm();
    const body = (await req.json()) as { userId?: string };
    const userId = (body.userId ?? "").trim();
    if (!userId) return err("userId required");

    const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
    if (!campaign) return err("Campaign not found", 404);

    const member = await prisma.campaignMember.upsert({
      where: { userId_campaignId: { userId, campaignId: params.id } },
      create: { userId, campaignId: params.id },
      update: {},
    });
    return json(member, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireDm();
    const { userId } = (await req.json()) as { userId?: string };
    if (!userId) return err("userId required");
    await prisma.campaignMember.delete({
      where: { userId_campaignId: { userId, campaignId: params.id } },
    });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
