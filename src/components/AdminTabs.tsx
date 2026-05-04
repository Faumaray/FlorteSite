"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: { href: string; label: string; match: RegExp | string }[] = [
  { href: "/admin", label: "World", match: /^\/admin\/?$/ },
  { href: "/admin/users", label: "Users", match: /^\/admin\/users/ },
  { href: "/admin/campaigns", label: "Campaigns", match: /^\/admin\/campaigns/ },
  { href: "/admin/party", label: "Party", match: /^\/admin\/party/ },
  { href: "/admin/quests", label: "Quests", match: /^\/admin\/quests/ },
  { href: "/admin/maps", label: "Maps", match: /^\/admin\/maps/ },
  { href: "/admin/import", label: "Import", match: /^\/admin\/import/ },
  { href: "/admin/api", label: "API", match: /^\/admin\/api/ },
];

export function AdminTabs() {
  const pathname = usePathname() || "/admin";
  return (
    <div className="flo-session-tabs" style={{ marginBottom: 28 }}>
      {TABS.map((t) => {
        const active =
          typeof t.match === "string" ? pathname === t.match : t.match.test(pathname);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={"flo-tab" + (active ? " is-active" : "")}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
