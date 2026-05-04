import { prisma } from "@/lib/db";
import { getSession, requireAuth } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getSession();
    const rows = await prisma.journalEntry.findMany({
      orderBy: { createdAt: "desc" },
    });
    return json(rows);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth();
    const b = (await req.json()) as Partial<{ who: string; color: string; text: string }>;
    if (!b.who || !b.text) return err("who and text required");
    const e = await prisma.journalEntry.create({
      data: { who: b.who, text: b.text, color: b.color ?? "#d9b46a" },
    });
    return json(e, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
