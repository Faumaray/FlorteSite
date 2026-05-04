import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    const b = (await req.json()) as Partial<{
      name: string; klass: string; hpCur: number; hpMax: number; color: string; order: number;
    }>;
    const m = await prisma.partyMember.update({
      where: { id },
      data: { name: b.name, klass: b.klass, hpCur: b.hpCur, hpMax: b.hpMax, color: b.color, order: b.order },
    });
    return json(m);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    await prisma.partyMember.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
