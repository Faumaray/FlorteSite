import type { Entry } from "@prisma/client";

export type EntryDTO = {
  id: string;
  slug: string;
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
  createdAt: string;
  updatedAt: string;
};

export function entryToDTO(e: Entry): EntryDTO {
  return {
    id: e.id,
    slug: e.slug,
    kind: e.kind,
    title: e.title,
    subtitle: e.subtitle,
    summary: e.summary,
    body: e.body,
    fields: parseJSON(e.fields, {}),
    tags: parseJSON(e.tags, []),
    isPublic: e.isPublic,
    stats: parseJSON(e.stats, {}),
    abilities: parseJSON(e.abilities, []),
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

export function parseJSON<T>(s: string, fallback: T): T {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function extractWikilinks(body: string): string[] {
  const out = new Set<string>();
  const re = /\[\[([^\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) out.add(m[1].trim());
  return [...out];
}
