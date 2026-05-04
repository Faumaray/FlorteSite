import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";
import { entryToDTO, slugify } from "@/lib/serialize";
import { isKind } from "@/lib/kinds";
import { syncLinks } from "@/lib/links";

export const dynamic = "force-dynamic";

async function getPlayerCampaignIds(userId: string): Promise<string[]> {
  const memberships = await prisma.campaignMember.findMany({
    where: { userId },
    select: { campaignId: true },
  });
  return memberships.map((m) => m.campaignId);
}

export async function GET(req: Request) {
  try {
    const s = await getSession();
    const url = new URL(req.url);
    const kind = url.searchParams.get("kind") || undefined;
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const onlyPublic = s.role !== "dm";

    let where: Record<string, unknown> = {};
    if (kind && kind !== "all") where.kind = kind;

    if (onlyPublic) {
      const campaignIds = s.userId ? await getPlayerCampaignIds(s.userId) : [];
      where.OR = [
        { isPublic: true },
        ...(campaignIds.length > 0
          ? [{ reveals: { some: { campaignId: { in: campaignIds } } } }]
          : []),
      ];
    }

    const rows = await prisma.entry.findMany({
      where,
      orderBy: { updatedAt: "desc" },
    });
    const dtos = rows.map(entryToDTO);
    const filtered = q
      ? dtos.filter((e) =>
          (e.title + " " + e.subtitle + " " + e.summary + " " + e.body)
            .toLowerCase()
            .includes(q)
        )
      : dtos;
    return json(filtered);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const body = (await req.json()) as {
      kind?: string;
      title?: string;
      slug?: string;
      subtitle?: string;
      summary?: string;
      body?: string;
      fields?: Record<string, string>;
      tags?: string[];
      isPublic?: boolean;
      stats?: Record<string, string | number>;
      abilities?: { name: string; text: string }[];
    };
    const title = (body.title ?? "").trim();
    if (!title) return err("Title required");
    const kind = body.kind ?? "lore";
    if (!isKind(kind)) return err("Unknown kind");

    let slug = (body.slug?.trim() || slugify(title)).toLowerCase();
    if (!slug) return err("Could not derive slug");

    let n = 0;
    let candidate = slug;
    while (true) {
      const exists = await prisma.entry.findUnique({ where: { slug: candidate } });
      if (!exists) break;
      n += 1;
      candidate = `${slug}-${n}`;
    }
    slug = candidate;

    const entry = await prisma.entry.create({
      data: {
        slug,
        kind,
        title,
        subtitle: body.subtitle?.trim() ?? "",
        summary: body.summary?.trim() ?? "",
        body: body.body ?? "",
        fields: JSON.stringify(body.fields ?? {}),
        tags: JSON.stringify(body.tags ?? []),
        isPublic: !!body.isPublic,
        stats: JSON.stringify(body.stats ?? {}),
        abilities: JSON.stringify(body.abilities ?? []),
      },
    });

    await syncLinks(entry.id, body.body ?? "");
    return json(entryToDTO(entry), { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
