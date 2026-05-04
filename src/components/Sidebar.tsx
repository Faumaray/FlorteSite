"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useFlorte } from "./ClientProviders";
import type { Dict } from "@/lib/i18n";

type Item = {
  href: string;
  nameKey: keyof Dict;
  glyph: string;
  matchPrefix?: string;
  exact?: boolean;
};
type Section = { labelKey: keyof Dict; items: Item[] };

const DM_NAV: Section[] = [
  {
    labelKey: "nav_compendium",
    items: [
      { href: "/", nameKey: "nav_codex_home", glyph: "❦" },
      { href: "/search", nameKey: "nav_browse_search", glyph: "⌕" },
      { href: "/map", nameKey: "nav_world_map", glyph: "✦" },
      { href: "/timeline", nameKey: "nav_timeline", glyph: "⌖" },
    ],
  },
  {
    labelKey: "nav_volumes",
    items: [
      { href: "/search?kind=npc", nameKey: "nav_characters", glyph: "❖" },
      { href: "/search?kind=location", nameKey: "nav_locations", glyph: "✦" },
      { href: "/search?kind=faction", nameKey: "nav_factions", glyph: "⚜" },
      { href: "/search?kind=item", nameKey: "nav_items", glyph: "✜" },
      { href: "/bestiary", nameKey: "nav_bestiary", glyph: "✺", matchPrefix: "/bestiary" },
      { href: "/search?kind=lore", nameKey: "nav_lore", glyph: "☽" },
      { href: "/search?kind=deity", nameKey: "nav_pantheon", glyph: "✷" },
    ],
  },
  {
    labelKey: "nav_table",
    items: [
      { href: "/search?kind=session", nameKey: "nav_session_logs", glyph: "§" },
      { href: "/editor", nameKey: "nav_new_entry", glyph: "✎" },
      { href: "/portal", nameKey: "nav_player_portal", glyph: "◐" },
    ],
  },
  {
    labelKey: "nav_admin",
    items: [
      { href: "/admin", nameKey: "nav_world_settings", glyph: "⚙", exact: true },
      { href: "/admin/users", nameKey: "nav_users", glyph: "☉" },
      { href: "/admin/maps", nameKey: "nav_map_layers", glyph: "▤" },
      { href: "/admin/import", nameKey: "nav_import", glyph: "⤓" },
      { href: "/admin/api", nameKey: "nav_api_docs", glyph: "{ }" },
    ],
  },
];

const PLAYER_NAV: Section[] = [
  {
    labelKey: "nav_compendium",
    items: [
      { href: "/portal", nameKey: "nav_player_portal", glyph: "◐" },
      { href: "/search", nameKey: "nav_browse_search", glyph: "⌕" },
      { href: "/map", nameKey: "nav_world_map", glyph: "✦" },
      { href: "/timeline", nameKey: "nav_timeline", glyph: "⌖" },
    ],
  },
];

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const { world, session, t } = useFlorte();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const sections = session.role === "player" ? PLAYER_NAV : DM_NAV;

  const isActive = (it: Item) => {
    if (it.matchPrefix && pathname.startsWith(it.matchPrefix)) return true;
    if (it.href === "/" && pathname === "/") return true;
    if (it.exact) return pathname === it.href.split("?")[0];
    if (it.href !== "/" && pathname.startsWith(it.href.split("?")[0])) return true;
    return false;
  };

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const roleLabel =
    session.role === "dm"
      ? t("user_owner_all")
      : session.role === "player"
        ? t("user_player_revealed")
        : t("user_not_signed_in");

  return (
    <aside className={"flo-sidebar" + (collapsed ? " is-collapsed" : "")}>
      <div className="flo-brand">
        <div className="flo-brand-mark">
          <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
            <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth=".7" opacity=".4" />
            <circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" strokeWidth=".7" opacity=".55" />
            <circle cx="20" cy="20" r="3" fill="currentColor" opacity=".9" />
            <line x1="20" y1="2" x2="20" y2="38" stroke="currentColor" strokeWidth=".5" opacity=".25" />
            <line x1="2" y1="20" x2="38" y2="20" stroke="currentColor" strokeWidth=".5" opacity=".25" />
          </svg>
        </div>
        <div className="flo-brand-text">
          <div className="flo-brand-title">Codex of</div>
          <div className="flo-brand-name">{world.name || "Florthoritania"}</div>
        </div>
      </div>

      <nav className="flo-nav">
        {sections.map((sec) => (
          <div key={sec.labelKey} className="flo-nav-section">
            <div className="flo-nav-label">{t(sec.labelKey)}</div>
            {sec.items.map((it) => {
              const active = isActive(it);
              return (
                <Link
                  key={it.href + it.nameKey}
                  href={it.href}
                  className={"flo-nav-item" + (active ? " is-active" : "")}
                >
                  <span className="flo-nav-glyph" aria-hidden="true">
                    {it.glyph}
                  </span>
                  <span className="flo-nav-name">{t(it.nameKey)}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="flo-sidebar-foot">
        <div className="flo-user">
          <div className="flo-avatar" aria-hidden="true">
            {(session.username ?? "?").slice(0, 2).toUpperCase()}
          </div>
          <div className="flo-user-meta">
            <div className="flo-user-name">{session.username ?? "Anonymous"}</div>
            <div className="flo-user-role">{roleLabel}</div>
          </div>
        </div>
        {session.role && (
          <button
            className="flo-link"
            onClick={onLogout}
            style={{ marginTop: 8, fontSize: 13 }}
          >
            {t("auth_sign_out")}
          </button>
        )}
      </div>
    </aside>
  );
}
