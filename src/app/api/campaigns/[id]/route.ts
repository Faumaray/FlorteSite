import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireDm();
    const body = (await req.json()) as { name?: string };
    const name = (body.name ?? "").trim();
    if (!name) return err("Campaign name required");
    const campaign = await prisma.campaign.update({
      where: { id: params.id },
      data: { name },
    });
    return json(campaign);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireDm();
    await prisma.campaign.delete({ where: { id: params.id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
