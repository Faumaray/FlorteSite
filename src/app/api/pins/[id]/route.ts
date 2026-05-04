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
      x: number; y: number; label: string; kind: string;
      entrySlug: string | null; layerId: string | null;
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
    const pin = await prisma.mapPin.update({
      where: { id },
      data: {
        x: b.x,
        y: b.y,
        label: b.label,
        kind: b.kind,
        entryId,
        layerId: b.layerId === undefined ? undefined : b.layerId,
      },
    });
    return json(pin);
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { id } = await ctx.params;
    await prisma.mapPin.delete({ where: { id } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
