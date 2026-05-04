import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { json, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const s = await getSession();
    const onlyPublic = s.role !== "dm";
    const grouped = await prisma.entry.groupBy({
      by: ["kind"],
      _count: { _all: true },
      where: onlyPublic ? { isPublic: true } : undefined,
    });
    const totalAll = await prisma.entry.count();
    const totalPublic = await prisma.entry.count({ where: { isPublic: true } });
    const byKind: Record<string, number> = {};
    for (const g of grouped) byKind[g.kind] = g._count._all;
    return json({ totalAll, totalPublic, byKind });
  } catch (e) {
    return asResponse(e);
  }
}
