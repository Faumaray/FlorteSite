export type KindId =
  | "location" | "npc" | "pc" | "faction" | "item" | "lore"
  | "session" | "beast" | "deity" | "rule" | "quest" | "culture";

export const KINDS: Record<KindId, { label: string; glyph: string; color: string }> = {
  location: { label: "Location",  glyph: "✦", color: "#8aa9d6" },
  npc:      { label: "Character", glyph: "❖", color: "#d9b46a" },
  pc:       { label: "Player",    glyph: "✶", color: "#c08ad6" },
  faction:  { label: "Faction",   glyph: "⚜", color: "#e09a6b" },
  item:     { label: "Item",      glyph: "✜", color: "#9ad6b8" },
  lore:     { label: "Lore",      glyph: "☽", color: "#b9b3d6" },
  session:  { label: "Session",   glyph: "§", color: "#d6a5a5" },
  beast:    { label: "Bestiary",  glyph: "✺", color: "#d68a8a" },
  deity:    { label: "Deity",     glyph: "✷", color: "#e6c878" },
  rule:     { label: "Rule",      glyph: "▲", color: "#a5b8d6" },
  quest:    { label: "Quest",     glyph: "◈", color: "#d6c08a" },
  culture:  { label: "Culture",   glyph: "✿", color: "#a5d6c0" },
};

export const KIND_ORDER: KindId[] = [
  "location", "npc", "pc", "faction", "item", "lore",
  "session", "beast", "deity", "rule", "quest", "culture",
];

export function isKind(s: string): s is KindId {
  return s in KINDS;
}
