import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { json, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireAuth();
    const { id } = await ctx.params;
    await prisma.journalEntry.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
