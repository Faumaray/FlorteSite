import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";
import { entryToDTO } from "@/lib/serialize";
import { syncLinks } from "@/lib/links";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const s = await getSession();
    const { slug } = await ctx.params;
    const entry = await prisma.entry.findUnique({
      where: { slug },
      include: { reveals: { select: { campaignId: true } } },
    });
    if (!entry) return err("Not found", 404);

    if (!entry.isPublic && s.role !== "dm") {
      // Check campaign reveals
      if (!s.userId) return err("Not found", 404);
      const campaignIds = (
        await prisma.campaignMember.findMany({
          where: { userId: s.userId },
          select: { campaignId: true },
        })
      ).map((m) => m.campaignId);
      const isRevealed = entry.reveals.some((r) =>
        campaignIds.includes(r.campaignId)
      );
      if (!isRevealed) return err("Not found", 404);
    }

    // Backlinks: who links TO this entry
    const incoming = await prisma.link.findMany({
      where: { toId: entry.id },
      include: { from: { include: { reveals: { select: { campaignId: true } } } } },
    });

    let playerCampaignIds: string[] = [];
    if (s.role !== "dm" && s.userId) {
      const memberships = await prisma.campaignMember.findMany({
        where: { userId: s.userId },
        select: { campaignId: true },
      });
      playerCampaignIds = memberships.map((m) => m.campaignId);
    }

    const visibleIncoming = incoming
      .filter((l) => {
        if (s.role === "dm") return true;
        if (l.from.isPublic) return true;
        return l.from.reveals.some((r) => playerCampaignIds.includes(r.campaignId));
      })
      .map((l) => ({
        slug: l.from.slug,
        title: l.from.title,
        kind: l.from.kind,
      }));

    return json({ entry: entryToDTO(entry), backlinks: visibleIncoming });
  } catch (e) {
    return asResponse(e);
  }
}

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { slug } = await ctx.params;
    const existing = await prisma.entry.findUnique({ where: { slug } });
    if (!existing) return err("Not found", 404);
    const body = (await req.json()) as Partial<{
      kind: string;
      title: string;
      subtitle: string;
      summary: string;
      body: string;
      fields: Record<string, string>;
      tags: string[];
      isPublic: boolean;
      stats: Record<string, string | number>;
      abilities: { name: string; text: string }[];
    }>;

    const updated = await prisma.entry.update({
      where: { slug },
      data: {
        kind: body.kind,
        title: body.title,
        subtitle: body.subtitle,
        summary: body.summary,
        body: body.body,
        fields: body.fields !== undefined ? JSON.stringify(body.fields) : undefined,
        tags: body.tags !== undefined ? JSON.stringify(body.tags) : undefined,
        isPublic: body.isPublic,
        stats: body.stats !== undefined ? JSON.stringify(body.stats) : undefined,
        abilities:
          body.abilities !== undefined ? JSON.stringify(body.abilities) : undefined,
      },
    });

    if (body.body !== undefined) await syncLinks(updated.id, body.body);
    return json(entryToDTO(updated));
  } catch (e) {
    return asResponse(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { slug } = await ctx.params;
    const existing = await prisma.entry.findUnique({ where: { slug } });
    if (!existing) return err("Not found", 404);
    await prisma.entry.delete({ where: { slug } });
    return json({ ok: true });
  } catch (e) {
    return asResponse(e);
  }
}
