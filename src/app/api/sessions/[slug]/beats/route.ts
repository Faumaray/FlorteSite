import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const s = await getSession();
    const { slug } = await ctx.params;
    const session = await prisma.entry.findUnique({ where: { slug } });
    if (!session || session.kind !== "session") return err("Session not found", 404);
    if (!session.isPublic && s.role !== "dm") return err("Not found", 404);
    const beats = await prisma.sessionBeat.findMany({
      where: { entryId: session.id },
      orderBy: { order: "asc" },
    });
    return json(beats);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  try {
    await requireDm();
    const { slug } = await ctx.params;
    const session = await prisma.entry.findUnique({ where: { slug } });
    if (!session || session.kind !== "session") return err("Session not found", 404);
    const b = (await req.json()) as Partial<{
      time: string; title: string; text: string; flag: string; order: number;
    }>;
    if (!b.title) return err("Beat title required");
    const last = await prisma.sessionBeat.findFirst({
      where: { entryId: session.id },
      orderBy: { order: "desc" },
    });
    const beat = await prisma.sessionBeat.create({
      data: {
        entryId: session.id,
        time: b.time ?? "",
        title: b.title,
        text: b.text ?? "",
        flag: b.flag ?? "",
        order: b.order ?? (last?.order ?? -1) + 1,
      },
    });
    return json(beat, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
