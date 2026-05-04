import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const s = await getSession();
    const url = new URL(req.url);
    const layerId = url.searchParams.get("layerId");
    const where: { layerId?: string | null } = {};
    if (layerId === "null" || layerId === "") where.layerId = null;
    else if (layerId) where.layerId = layerId;
    const pins = await prisma.mapPin.findMany({
      where,
      include: { entry: { select: { slug: true, isPublic: true, title: true, kind: true } } },
    });
    const visible =
      s.role === "dm" ? pins : pins.filter((p) => !p.entry || p.entry.isPublic);
    return json(
      visible.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        label: p.label,
        kind: p.entry?.kind ?? p.kind,
        entrySlug: p.entry?.slug ?? null,
        layerId: p.layerId ?? null,
      }))
    );
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const b = (await req.json()) as {
      x?: number; y?: number; label?: string; kind?: string;
      entrySlug?: string | null; layerId?: string | null;
    };
    if (
      typeof b.x !== "number" ||
      typeof b.y !== "number" ||
      !b.label ||
      b.x < 0 || b.x > 1 || b.y < 0 || b.y > 1
    ) {
      return err("x, y (0..1) and label required");
    }
    let entryId: string | undefined;
    if (b.entrySlug) {
      const e = await prisma.entry.findUnique({ where: { slug: b.entrySlug } });
      if (!e) return err("Linked entry not found", 404);
      entryId = e.id;
    }
    const pin = await prisma.mapPin.create({
      data: {
        x: b.x,
        y: b.y,
        label: b.label,
        kind: b.kind ?? "location",
        entryId,
        layerId: b.layerId ?? null,
      },
    });
    return json(pin, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
