import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const s = await getSession();
    const where = s.role === "dm" ? undefined : { isPublic: true };
    const rows = await prisma.quest.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });
    return json(rows);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const b = (await req.json()) as Partial<{
      title: string; meta: string; priority: string; isPublic: boolean;
    }>;
    if (!b.title) return err("Title required");
    const q = await prisma.quest.create({
      data: {
        title: b.title,
        meta: b.meta ?? "",
        priority: b.priority === "critical" ? "critical" : "normal",
        isPublic: b.isPublic ?? true,
      },
    });
    return json(q, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
