import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getSession();
    const rows = await prisma.partyMember.findMany({ orderBy: { order: "asc" } });
    return json(rows);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const b = (await req.json()) as Partial<{
      name: string; klass: string; hpCur: number; hpMax: number; color: string; order: number;
    }>;
    if (!b.name) return err("Name required");
    const m = await prisma.partyMember.create({
      data: {
        name: b.name,
        klass: b.klass ?? "",
        hpCur: b.hpCur ?? 0,
        hpMax: b.hpMax ?? 0,
        color: b.color ?? "#d9b46a",
        order: b.order ?? 0,
      },
    });
    return json(m, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
