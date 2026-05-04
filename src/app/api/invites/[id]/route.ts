import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireDm();
    const invite = await prisma.inviteCode.findUnique({
      where: { id: params.id },
    });
    if (!invite) return err("Not found", 404);
    if (invite.usedById) return err("Cannot revoke a used invite", 409);
    await prisma.inviteCode.delete({ where: { id: params.id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
