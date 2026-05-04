import { prisma } from "@/lib/db";
import { getSession, requireDm } from "@/lib/session";
import { json, err, asResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getSession();
    const layers = await prisma.mapLayer.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        width: true,
        height: true,
        isDefault: true,
        order: true,
        // imageData omitted from list (huge); fetch per-layer
      },
    });
    return json(layers);
  } catch (e) {
    return asResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    await requireDm();
    const b = (await req.json()) as Partial<{
      name: string;
      imageData: string;
      width: number;
      height: number;
      isDefault: boolean;
    }>;
    const name = (b.name ?? "").trim();
    if (!name) return err("Name required");
    const imageData = (b.imageData ?? "").trim();
    if (imageData && !/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/.test(imageData)) {
      return err("imageData must be a data: URL of an image");
    }
    if (imageData.length > 6_000_000)
      return err("Image too large (max ~4.5MB encoded)", 413);
    if (b.isDefault) {
      await prisma.mapLayer.updateMany({ data: { isDefault: false } });
    }
    const last = await prisma.mapLayer.findFirst({ orderBy: { order: "desc" } });
    const created = await prisma.mapLayer.create({
      data: {
        name,
        imageData,
        width: b.width ?? 1000,
        height: b.height ?? 700,
        isDefault: b.isDefault ?? false,
        order: (last?.order ?? -1) + 1,
      },
      select: {
        id: true, name: true, width: true, height: true, isDefault: true, order: true,
      },
    });
    return json(created, { status: 201 });
  } catch (e) {
    return asResponse(e);
  }
}
