import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, asResponse } from "@/lib/api";
import { getOrCreateWorld } from "@/lib/world";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getSession();
    const world = await getOrCreateWorld();
    return json(world);
  } catch (e) {
    return asResponse(e);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireDm();
    const body = (await req.json()) as Partial<{
      name: string; tagline: string; era: string;
      theme: string; accent: string; showFog: boolean;
    }>;
    await getOrCreateWorld();
    const updated = await prisma.world.update({
      where: { id: 1 },
      data: {
        name: body.name,
        tagline: body.tagline,
        era: body.era,
        theme: body.theme,
        accent: body.accent,
        showFog: body.showFog,
      },
    });
    return json(updated);
  } catch (e) {
    return asResponse(e);
  }
}
