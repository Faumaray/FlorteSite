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
      title: string; meta: string; priority: string; status: string; isPublic: boolean;
    }>;
    const q = await prisma.quest.update({
      where: { id },
      data: {
        title: b.title,
        meta: b.meta,
        priority: b.priority,
        status: b.status,
        isPublic: b.isPublic,
      },
    });
    return json(q);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    await prisma.quest.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
