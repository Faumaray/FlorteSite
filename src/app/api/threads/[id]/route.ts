import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    const b = (await req.json()) as Partial<{ text: string; who: string; primary: boolean; resolved: boolean }>;
    const t = await prisma.thread.update({
      where: { id },
      data: { text: b.text, who: b.who, primary: b.primary, resolved: b.resolved },
    });
    return json(t);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    await prisma.thread.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
