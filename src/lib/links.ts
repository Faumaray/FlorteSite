import { prisma } from "./db";
import { extractWikilinks } from "./serialize";

function slugifyBasic(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function syncLinks(fromId: string, body: string) {
  const titles = extractWikilinks(body);
  await prisma.link.deleteMany({ where: { fromId } });
  if (titles.length === 0) return;
  const targets = await prisma.entry.findMany({
    where: {
      OR: titles.flatMap((t) => [
        { title: { equals: t } },
        { slug: { equals: slugifyBasic(t) } },
      ]),
    },
    select: { id: true },
  });
  const seen = new Set<string>();
  for (const t of targets) {
    if (t.id === fromId) continue;
    if (seen.has(t.id)) continue;
    seen.add(t.id);
    await prisma.link.upsert({
      where: { fromId_toId: { fromId, toId: t.id } },
      update: {},
      create: { fromId, toId: t.id },
    });
  }
}
