import { prisma } from "./db";

export async function getOrCreateWorld() {
  let w = await prisma.world.findUnique({ where: { id: 1 } });
  if (!w) {
    w = await prisma.world.create({ data: { id: 1 } });
  }
  return w;
}
