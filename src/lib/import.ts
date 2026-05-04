// Parsers and importers for external generators.
//
// Every parser returns a normalized "import plan" — a flat list of entries to
// create, plus optional pins. The /api/import/* routes preview or commit the
// plan in a single transaction.

import { prisma } from "./db";
import { slugify } from "./serialize";
import { syncLinks } from "./links";
import type { KindId } from "./kinds";

export type PlanEntry = {
  kind: KindId;
  title: string;
  subtitle?: string;
  summary?: string;
  body?: string;
  fields?: Record<string, string>;
  tags?: string[];
  isPublic?: boolean;
  stats?: Record<string, string | number>;
  abilities?: { name: string; text: string }[];
};

export type PlanPin = {
  x: number; // 0..1
  y: number; // 0..1
  label: string;
  kind?: KindId;
  /** Index into plan.entries[] to link to (preferred). */
  entryIndex?: number;
  /** Or an explicit slug if importing pins for already-existing entries. */
  entrySlug?: string;
};

export type ImportPlan = {
  source: "donjon" | "azgaar" | "fantasytown";
  entries: PlanEntry[];
  pins?: PlanPin[];
  layerName?: string;
  warnings?: string[];
};

// ── Apply a plan ───────────────────────────────────────────────────────────

// SQLite/Prisma rejects strings containing lone surrogates (U+D800–U+DFFF).
// Azgaar JSONs sometimes embed them in place-name text. Strip them.
function sanitize(s: string): string {
  return s.replace(/[\uD800-\uDFFF]/g, "�");
}

export async function applyPlan(plan: ImportPlan, opts: { layerId?: string | null }) {
  const created: { slug: string; title: string; kind: string }[] = [];
  const idByIndex: Record<number, string> = {};

  for (let i = 0; i < plan.entries.length; i++) {
    const e = plan.entries[i];
    const slug = await uniqueSlug(slugify(sanitize(e.title)));
    const row = await prisma.entry.create({
      data: {
        slug,
        kind: e.kind,
        title: sanitize(e.title),
        subtitle: sanitize(e.subtitle ?? ""),
        summary: sanitize(e.summary ?? ""),
        body: sanitize(e.body ?? ""),
        fields: JSON.stringify(e.fields ?? {}),
        tags: JSON.stringify(e.tags ?? []),
        isPublic: !!e.isPublic,
        stats: JSON.stringify(e.stats ?? {}),
        abilities: JSON.stringify(e.abilities ?? []),
      },
    });
    created.push({ slug: row.slug, title: row.title, kind: row.kind });
    idByIndex[i] = row.id;
  }

  // Re-sync links across all imported entries (for [[wikilink]]s in bodies)
  for (let i = 0; i < plan.entries.length; i++) {
    const id = idByIndex[i];
    if (!id) continue;
    await syncLinks(id, plan.entries[i].body ?? "");
  }

  let pinsCreated = 0;
  for (const pin of plan.pins ?? []) {
    let entryId: string | undefined;
    if (pin.entryIndex !== undefined && idByIndex[pin.entryIndex]) {
      entryId = idByIndex[pin.entryIndex];
    } else if (pin.entrySlug) {
      const e = await prisma.entry.findUnique({ where: { slug: pin.entrySlug } });
      if (e) entryId = e.id;
    }
    if (
      typeof pin.x !== "number" || typeof pin.y !== "number" ||
      pin.x < 0 || pin.x > 1 || pin.y < 0 || pin.y > 1
    ) continue;
    await prisma.mapPin.create({
      data: {
        x: pin.x,
        y: pin.y,
        label: sanitize(pin.label),
        kind: pin.kind ?? "location",
        entryId,
        layerId: opts.layerId ?? null,
      },
    });
    pinsCreated++;
  }

  return { entriesCreated: created.length, pinsCreated, created };
}

async function uniqueSlug(base: string): Promise<string> {
  const cleaned = base || "entry";
  let candidate = cleaned;
  let n = 0;
  while (await prisma.entry.findUnique({ where: { slug: candidate } })) {
    n++;
    candidate = `${cleaned}-${n}`;
  }
  return candidate;
}

// ── Donjon parser ──────────────────────────────────────────────────────────
// donjon outputs vary by tool. We support two shapes:
//   1) A user-shaped JSON: { entries: [{kind, title, ...}], pins?: [...] }
//   2) Free text — parsed as a single entry with the body kept verbatim.

export function parseDonjon(input: string, opts: { kind?: KindId; title?: string; isPublic?: boolean }): ImportPlan {
  const trimmed = input.trim();
  const warnings: string[] = [];
  if (!trimmed) return { source: "donjon", entries: [], warnings: ["Empty input"] };

  // Try JSON first
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const obj = JSON.parse(trimmed);
      // Shape A: { entries: [...] }
      if (Array.isArray(obj?.entries)) {
        const entries: PlanEntry[] = obj.entries
          .filter((e: unknown) => e && typeof (e as { title?: string }).title === "string")
          .map((e: PlanEntry) => ({
            kind: ((e as PlanEntry).kind ?? "lore") as KindId,
            title: e.title,
            subtitle: e.subtitle ?? "",
            summary: e.summary ?? "",
            body: e.body ?? "",
            fields: e.fields ?? {},
            tags: e.tags ?? [],
            isPublic: e.isPublic ?? !!opts.isPublic,
            stats: e.stats ?? {},
            abilities: e.abilities ?? [],
          }));
        return { source: "donjon", entries, pins: obj.pins ?? [], warnings };
      }
      // Shape B: a single object — coerce
      if (typeof obj === "object" && obj !== null) {
        const title = (obj.title ?? obj.name ?? opts.title ?? "Untitled").toString();
        const summaryParts: string[] = [];
        const fields: Record<string, string> = {};
        for (const [k, v] of Object.entries(obj)) {
          if (["title", "name", "body", "description", "summary"].includes(k)) continue;
          if (v == null) continue;
          if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
            fields[k] = String(v);
          } else {
            summaryParts.push(`${k}: ${JSON.stringify(v)}`);
          }
        }
        const body =
          (obj.body as string | undefined) ??
          (obj.description as string | undefined) ??
          (obj.summary as string | undefined) ??
          summaryParts.join("\n");
        return {
          source: "donjon",
          entries: [{
            kind: opts.kind ?? "lore",
            title,
            subtitle: (obj.subtitle as string | undefined) ?? "",
            summary: (obj.summary as string | undefined) ?? "",
            body,
            fields,
            isPublic: !!opts.isPublic,
          }],
          warnings,
        };
      }
    } catch {
      warnings.push("Looked like JSON but failed to parse — falling back to text");
    }
  }

  // Plain text → one entry
  const title = opts.title?.trim() || firstLine(trimmed) || "Imported note";
  const body = trimmed;
  return {
    source: "donjon",
    entries: [{
      kind: opts.kind ?? "lore",
      title,
      summary: "",
      body,
      isPublic: !!opts.isPublic,
    }],
    warnings,
  };
}

function firstLine(s: string): string {
  const i = s.indexOf("\n");
  return (i === -1 ? s : s.slice(0, i)).slice(0, 80).trim();
}

// ── Azgaar's Fantasy Map Generator parser ───────────────────────────────────
// Azgaar's "save as JSON" exports a large object. We extract the parts that
// map cleanly onto our entity model.
//
// Supported fields (best-effort; missing fields are skipped):
//   states     -> faction
//   provinces  -> location
//   burgs      -> location (+ pin if coords present)
//   religions  -> deity
//   cultures   -> culture
//   markers    -> location (+ pin)
//   notes      -> attached as bodies for matching cells/burgs/states by id

type AzObj = Record<string, unknown>;
type AzMarker = { i?: number; x?: number; y?: number; type?: string; icon?: string };
type AzNote = { id?: string; name?: string; legend?: string };

export function parseAzgaar(
  raw: string,
  opts: { isPublic?: boolean; mapWidth?: number; mapHeight?: number }
): ImportPlan {
  const warnings: string[] = [];
  let json: AzObj;
  try {
    json = JSON.parse(raw);
  } catch (e) {
    return { source: "azgaar", entries: [], warnings: ["Invalid JSON"] };
  }

  // Map width/height (Azgaar maps are usually 1000x1000-ish)
  const info = (json.info as AzObj) ?? {};
  const w = Number(info.width) || opts.mapWidth || 1000;
  const h = Number(info.height) || opts.mapHeight || 1000;

  const entries: PlanEntry[] = [];
  const pins: PlanPin[] = [];

  // Notes index
  const notes: Map<string, AzNote> = new Map();
  for (const n of (json.notes as AzNote[]) ?? []) {
    if (n?.id) notes.set(n.id, n);
  }

  const states = (json.pack as AzObj | undefined)?.states ?? json.states ?? [];
  if (Array.isArray(states)) {
    for (const s of states as AzObj[]) {
      if (!s || s.removed || (s.i === 0 && !s.name)) continue;
      const name = (s.name as string) ?? (s.fullName as string);
      if (!name) continue;
      const note = notes.get(`state${s.i}`);
      entries.push({
        kind: "faction",
        title: String(name),
        subtitle: (s.formName as string) ?? "",
        summary: note?.legend
          ? stripTags(note.legend).slice(0, 240)
          : `Population: ${fmtNum(s.urban)} urban, ${fmtNum(s.rural)} rural`,
        body: note?.legend ? stripTags(note.legend) : "",
        fields: {
          ...(s.color ? { Color: String(s.color) } : {}),
          ...(s.culture != null ? { "Culture id": String(s.culture) } : {}),
          ...(s.expansionism != null ? { Expansionism: String(s.expansionism) } : {}),
          ...(s.area ? { Area: String(s.area) } : {}),
        },
        tags: ["azgaar", "state"],
        isPublic: !!opts.isPublic,
      });
    }
  }

  const provinces = (json.pack as AzObj | undefined)?.provinces ?? json.provinces ?? [];
  if (Array.isArray(provinces)) {
    for (const p of provinces as AzObj[]) {
      if (!p || p.removed) continue;
      const name = p.name as string;
      if (!name) continue;
      const note = notes.get(`province${p.i}`);
      entries.push({
        kind: "location",
        title: name,
        subtitle: (p.formName as string) ?? "Province",
        summary: note?.legend ? stripTags(note.legend).slice(0, 240) : "",
        body: note?.legend ? stripTags(note.legend) : "",
        fields: {
          ...(p.fullName ? { "Full name": String(p.fullName) } : {}),
          ...(p.color ? { Color: String(p.color) } : {}),
          ...(p.area ? { Area: String(p.area) } : {}),
        },
        tags: ["azgaar", "province"],
        isPublic: !!opts.isPublic,
      });
    }
  }

  const burgs = (json.pack as AzObj | undefined)?.burgs ?? json.burgs ?? [];
  if (Array.isArray(burgs)) {
    for (const b of burgs as AzObj[]) {
      if (!b || !b.name || (b as { i?: number }).i === 0 || b.removed) continue;
      const name = b.name as string;
      const note = notes.get(`burg${b.i}`);
      const idx = entries.length;
      entries.push({
        kind: "location",
        title: name,
        subtitle: b.capital ? "Capital city" : "Settlement",
        summary: note?.legend
          ? stripTags(note.legend).slice(0, 240)
          : `Population: ${fmtNum(b.population)}${b.port ? " · port" : ""}${b.capital ? " · capital" : ""}`,
        body: note?.legend ? stripTags(note.legend) : "",
        fields: {
          ...(b.population != null ? { Population: fmtNum(b.population) } : {}),
          ...(b.port ? { Port: "yes" } : {}),
          ...(b.capital ? { Capital: "yes" } : {}),
          ...(b.culture != null ? { "Culture id": String(b.culture) } : {}),
          ...(b.state != null ? { "State id": String(b.state) } : {}),
        },
        tags: ["azgaar", "burg", b.capital ? "capital" : "settlement"].filter(Boolean) as string[],
        isPublic: !!opts.isPublic,
      });
      const x = Number(b.x);
      const y = Number(b.y);
      if (!Number.isNaN(x) && !Number.isNaN(y) && w > 0 && h > 0) {
        pins.push({
          x: clamp01(x / w),
          y: clamp01(y / h),
          label: name,
          kind: "location",
          entryIndex: idx,
        });
      }
    }
  }

  const religions = (json.pack as AzObj | undefined)?.religions ?? json.religions ?? [];
  if (Array.isArray(religions)) {
    for (const r of religions as AzObj[]) {
      if (!r || !r.name || r.removed || (r as { i?: number }).i === 0) continue;
      entries.push({
        kind: "deity",
        title: r.name as string,
        subtitle: (r.type as string) ?? (r.form as string) ?? "Religion",
        summary: r.deity ? `Chief deity: ${r.deity}` : "",
        fields: {
          ...(r.deity ? { Deity: String(r.deity) } : {}),
          ...(r.form ? { Form: String(r.form) } : {}),
          ...(r.expansion ? { Expansion: String(r.expansion) } : {}),
        },
        tags: ["azgaar", "religion"],
        isPublic: !!opts.isPublic,
      });
    }
  }

  const cultures = (json.pack as AzObj | undefined)?.cultures ?? json.cultures ?? [];
  if (Array.isArray(cultures)) {
    for (const c of cultures as AzObj[]) {
      if (!c || !c.name || (c as { i?: number }).i === 0 || c.removed) continue;
      entries.push({
        kind: "culture",
        title: c.name as string,
        subtitle: (c.type as string) ?? "Culture",
        summary: "",
        fields: {
          ...(c.type ? { Type: String(c.type) } : {}),
          ...(c.expansionism ? { Expansionism: String(c.expansionism) } : {}),
        },
        tags: ["azgaar", "culture"],
        isPublic: !!opts.isPublic,
      });
    }
  }

  const markers = (json.pack as AzObj | undefined)?.markers ?? json.markers ?? [];
  if (Array.isArray(markers)) {
    for (const m of markers as AzMarker[]) {
      if (!m || m.x == null || m.y == null) continue;
      const note = notes.get(`marker${m.i}`);
      const title = note?.name ?? `${m.type ?? "Marker"} ${m.i ?? ""}`.trim();
      const idx = entries.length;
      entries.push({
        kind: "lore",
        title,
        subtitle: m.type ?? "Marker",
        summary: note?.legend ? stripTags(note.legend).slice(0, 240) : "",
        body: note?.legend ? stripTags(note.legend) : "",
        tags: ["azgaar", "marker", m.type ?? "marker"].filter(Boolean) as string[],
        isPublic: !!opts.isPublic,
      });
      pins.push({
        x: clamp01(Number(m.x) / w),
        y: clamp01(Number(m.y) / h),
        label: title,
        kind: "lore",
        entryIndex: idx,
      });
    }
  }

  if (entries.length === 0) warnings.push("No recognizable Azgaar fields found");

  return { source: "azgaar", entries, pins, warnings, layerName: "Azgaar import" };
}

function fmtNum(n: unknown) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "—";
  return v >= 1000 ? Math.round(v).toLocaleString() : String(v);
}
function stripTags(s: string) {
  return s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
}
function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

// ── Fantasy Town Generator parser ───────────────────────────────────────────
// fantasytowngenerator.com lets you "Save Town" as JSON. The shape varies by
// version, but the most common keys are name, population, race, government,
// economy, military, NPCs (with .name, .race, .occupation, .description),
// and buildings/businesses (with .type, .name, .owner, .description).
//
// We create one Location for the town and one NPC per resident.

type FTGNpc = AzObj & {
  name?: string; race?: string; occupation?: string;
  description?: string; class?: string; gender?: string;
};
type FTGBuilding = AzObj & {
  type?: string; name?: string; owner?: string; description?: string;
};

export function parseFantasyTown(
  raw: string,
  opts: { isPublic?: boolean }
): ImportPlan {
  const warnings: string[] = [];
  let town: AzObj;
  try {
    town = JSON.parse(raw);
  } catch {
    return { source: "fantasytown", entries: [], warnings: ["Invalid JSON"] };
  }

  const name = (town.name as string) || (town.townName as string) || "Untitled town";
  const race = (town.race as string) ?? (town.dominantRace as string) ?? "";
  const government = (town.government as string) ?? "";
  const economy = (town.economy as string) ?? "";
  const wealth = (town.wealth as string) ?? "";
  const population = (town.population as number | string) ?? "";
  const military = (town.military as string) ?? "";
  const walls = (town.walls as string) ?? "";

  const entries: PlanEntry[] = [];

  // 1. The town itself
  const townFields: Record<string, string> = {};
  if (population) townFields.Population = String(population);
  if (race) townFields["Dominant race"] = race;
  if (government) townFields.Government = government;
  if (economy) townFields.Economy = economy;
  if (wealth) townFields.Wealth = wealth;
  if (walls) townFields.Walls = walls;
  if (military) townFields.Military = military;

  const npcs = ((town.npcs as FTGNpc[]) ?? (town.NPCs as FTGNpc[]) ?? []).filter(
    (n) => n && n.name
  );
  const buildings = (
    (town.buildings as FTGBuilding[]) ??
    (town.businesses as FTGBuilding[]) ??
    (town.places as FTGBuilding[]) ??
    []
  ).filter((b) => b && (b.name || b.type));

  const bodyParts: string[] = [];
  if (npcs.length) {
    bodyParts.push("## Notable people");
    bodyParts.push(npcs.slice(0, 12).map((n) => `- [[${n.name}]]${n.occupation ? ` — ${n.occupation}` : ""}`).join("\n"));
  }
  if (buildings.length) {
    bodyParts.push("\n## Buildings");
    bodyParts.push(buildings.slice(0, 24).map((b) => `- ${b.name ?? b.type}${b.owner ? ` (owned by ${b.owner})` : ""}${b.type && b.name ? ` — ${b.type}` : ""}${b.description ? ` — ${b.description.slice(0, 120)}` : ""}`).join("\n"));
  }

  const townIndex = entries.length;
  entries.push({
    kind: "location",
    title: name,
    subtitle: race ? `${race} settlement` : "Town",
    summary:
      [population ? `pop. ${population}` : "", race, government, wealth]
        .filter(Boolean)
        .join(" · "),
    body: bodyParts.join("\n"),
    fields: townFields,
    tags: ["fantasytowngenerator", "town"],
    isPublic: !!opts.isPublic,
  });

  // 2. NPCs as separate entries
  for (const n of npcs) {
    entries.push({
      kind: "npc",
      title: String(n.name),
      subtitle: n.occupation ? String(n.occupation) : (n.race ? `${n.race}` : ""),
      summary: n.description ? String(n.description).slice(0, 240) : "",
      body: n.description ? String(n.description) : "",
      fields: {
        ...(n.race ? { Race: String(n.race) } : {}),
        ...(n.gender ? { Gender: String(n.gender) } : {}),
        ...(n.class ? { Class: String(n.class) } : {}),
        ...(n.occupation ? { Occupation: String(n.occupation) } : {}),
        Hometown: name,
      },
      tags: ["fantasytowngenerator", "resident"],
      isPublic: !!opts.isPublic,
    });
  }

  if (entries.length === 1) warnings.push("Only the town itself was imported (no NPCs or buildings detected)");

  return { source: "fantasytown", entries, warnings };
}
