import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    const b = (await req.json()) as Partial<{ time: string; title: string; text: string; flag: string; order: number }>;
    const beat = await prisma.sessionBeat.update({
      where: { id },
      data: { time: b.time, title: b.title, text: b.text, flag: b.flag, order: b.order },
    });
    return json(beat);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    await prisma.sessionBeat.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
