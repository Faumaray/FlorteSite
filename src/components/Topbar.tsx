"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFlorte } from "./ClientProviders";
import type { Dict } from "@/lib/i18n";

type TitleEntry = { match: RegExp | string; key: keyof Dict };

const TITLES: TitleEntry[] = [
  { match: /^\/$/, key: "topbar_title_home" },
  { match: /^\/search/, key: "topbar_title_search" },
  { match: /^\/map/, key: "topbar_title_map" },
  { match: /^\/timeline/, key: "topbar_title_timeline" },
  { match: /^\/article\//, key: "topbar_title_article" },
  { match: /^\/editor\/.+/, key: "topbar_title_edit" },
  { match: /^\/editor\/?$/, key: "topbar_title_new" },
  { match: /^\/bestiary/, key: "topbar_title_bestiary" },
  { match: /^\/sessions\//, key: "topbar_title_session" },
  { match: /^\/portal/, key: "topbar_title_portal" },
  { match: /^\/settings/, key: "topbar_title_settings" },
];

function titleKeyFor(pathname: string): keyof Dict {
  for (const entry of TITLES) {
    if (typeof entry.match === "string") {
      if (pathname === entry.match) return entry.key;
    } else if (entry.match.test(pathname)) return entry.key;
  }
  return "topbar_title_codex";
}

export function Topbar({
  onToggleSidebar,
}: {
  onToggleSidebar: () => void;
}) {
  const { world, session, t, lang, setLang } = useFlorte();
  const pathname = usePathname() || "/";
  const titleKey = titleKeyFor(pathname);

  return (
    <div className="flo-topbar">
      <button className="flo-icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        ☰
      </button>
      <div className="flo-crumbs">
        <span className="flo-crumb">{world.name || "Florthoritania"}</span>
        <span className="flo-crumb-sep">›</span>
        <span className="flo-crumb is-current">{t(titleKey)}</span>
      </div>
      <div className="flo-topbar-spacer" />
      <Link href="/search" className="flo-btn flo-btn-ghost">
        <span className="flo-glyph">⌕</span>
        <span>{t("topbar_search_placeholder")}</span>
        <span className="flo-kbd">/</span>
      </Link>
      {session.role === "dm" && (
        <Link href="/editor" className="flo-btn">
          <span className="flo-glyph">✎</span> {t("topbar_new_entry")}
        </Link>
      )}
      <div className="flo-theme-row" style={{ marginLeft: 4 }}>
        <button
          className={"flo-theme-pill" + (lang === "en" ? " is-active" : "")}
          onClick={() => setLang("en")}
          title={t("lang_en")}
        >
          EN
        </button>
        <button
          className={"flo-theme-pill" + (lang === "ru" ? " is-active" : "")}
          onClick={() => setLang("ru")}
          title={t("lang_ru")}
        >
          RU
        </button>
      </div>
    </div>
  );
}
