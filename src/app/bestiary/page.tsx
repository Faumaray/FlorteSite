"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RequireRole } from "@/components/RequireRole";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";
import type { EntryDTO } from "@/lib/serialize";

export default function Page() {
  return (
    <RequireRole>
      <BestiaryListScreen />
    </RequireRole>
  );
}

function BestiaryListScreen() {
  const router = useRouter();
  const { session } = useFlorte();
  const [rows, setRows] = useState<EntryDTO[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    api<EntryDTO[]>("/api/entries?kind=beast").then(setRows);
  }, []);

  // If we have at least one beast, deep-link to first one (so the list+article
  // pattern from the design works)
  useEffect(() => {
    if (rows.length > 0) {
      router.replace(`/bestiary/${rows[0].slug}`);
    }
  }, [rows, router]);

  const filtered = q
    ? rows.filter((r) =>
        (r.title + r.subtitle + (r.tags || []).join(" ")).toLowerCase().includes(q.toLowerCase())
      )
    : rows;

  if (rows.length === 0) {
    return (
      <div className="flo-screen">
        <div className="flo-empty-card" style={{ padding: 64 }}>
          The bestiary is empty.
          {session.role === "dm" && (
            <>
              {" "}
              <Link className="flo-link" href="/editor">
                Add a beast →
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  // While redirecting, show the list briefly
  return (
    <div className="flo-screen flo-bestiary">
      <div className="flo-bestiary-grid">
        <aside className="flo-bestiary-list">
          <div className="flo-bestiary-search">
            <span className="flo-search-glyph">⌕</span>
            <input
              placeholder={`Search ${rows.length} beasts…`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="flo-mono flo-mono-dim flo-bestiary-meta">
            {filtered.length} entries
          </div>
          <ul className="flo-bestiary-rows">
            {filtered.map((b) => (
              <li key={b.slug} className="flo-bestiary-row" onClick={() => router.push(`/bestiary/${b.slug}`)}>
                <div className="flo-bestiary-row-glyph">✺</div>
                <div className="flo-bestiary-row-body">
                  <div className="flo-bestiary-row-title">{b.title}</div>
                  <div className="flo-bestiary-row-meta flo-mono">
                    {String(b.stats?.["HP"] ?? "—")}
                  </div>
                </div>
                <div className="flo-bestiary-cr">CR {String(b.stats?.["Challenge"] ?? "?")}</div>
              </li>
            ))}
          </ul>
        </aside>
        <div />
      </div>
    </div>
  );
}
