import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const s = await getSession();
    const events = await prisma.timelineEvent.findMany({
      orderBy: { year: "asc" },
      include: { entry: { select: { isPublic: true, slug: true, title: true } } },
    });
    const visible =
      s.role === "dm"
        ? events
        : events.filter((e) => !e.entry || e.entry.isPublic);
    return json(
      visible.map((e) => ({
        id: e.id,
        year: e.year,
        era: e.era,
        label: e.label,
        text: e.text,
        kind: e.kind,
        entrySlug: e.entry?.slug ?? null,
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
      year?: number;
      era?: string;
      label?: string;
      text?: string;
      kind?: string;
      entrySlug?: string | null;
    };
    if (typeof b.year !== "number" || !b.label) return err("year and label required");
    let entryId: string | undefined;
    if (b.entrySlug) {
      const e = await prisma.entry.findUnique({ where: { slug: b.entrySlug } });
      if (!e) return err("Linked entry not found", 404);
      entryId = e.id;
    }
    const ev = await prisma.timelineEvent.create({
      data: {
        year: b.year,
        era: b.era ?? "",
        label: b.label,
        text: b.text ?? "",
        kind: b.kind ?? "lore",
        entryId,
      },
    });
    return json(ev, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
