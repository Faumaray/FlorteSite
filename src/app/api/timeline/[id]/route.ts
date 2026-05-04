import { prisma } from "@/lib/db";
import { requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    const b = (await req.json()) as Partial<{
      year: number; era: string; label: string; text: string; kind: string; entrySlug: string | null;
    }>;
    let entryId: string | null | undefined = undefined;
    if (b.entrySlug !== undefined) {
      if (b.entrySlug === null) entryId = null;
      else {
        const e = await prisma.entry.findUnique({ where: { slug: b.entrySlug } });
        if (!e) return err("Linked entry not found", 404);
        entryId = e.id;
      }
    }
    const ev = await prisma.timelineEvent.update({
      where: { id },
      data: { year: b.year, era: b.era, label: b.label, text: b.text, kind: b.kind, entryId },
    });
    return json(ev);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    await prisma.timelineEvent.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
