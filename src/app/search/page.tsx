"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RequireRole } from "@/components/RequireRole";
import { KindPill, VisibilityBadge } from "@/components/Pills";
import { api } from "@/lib/client";
import { KIND_ORDER, KINDS } from "@/lib/kinds";
import type { EntryDTO } from "@/lib/serialize";

export default function Page() {
  return (
    <RequireRole>
      <Suspense fallback={null}>
        <SearchScreen />
      </Suspense>
    </RequireRole>
  );
}

type Sort = "recent" | "alpha" | "linked";

function SearchScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const initialKind = params?.get("kind") ?? "all";
  const [kind, setKind] = useState<string>(initialKind);
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<EntryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<Sort>("recent");

  useEffect(() => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (kind && kind !== "all") sp.set("kind", kind);
    if (q.trim()) sp.set("q", q.trim());
    api<EntryDTO[]>("/api/entries?" + sp.toString())
      .then((r) => setRows(r))
      .finally(() => setLoading(false));
  }, [kind, q]);

  // Update URL when kind changes (preserve shareable filter URLs)
  useEffect(() => {
    const sp = new URLSearchParams(params?.toString() ?? "");
    if (kind === "all") sp.delete("kind");
    else sp.set("kind", kind);
    const next = "/search" + (sp.toString() ? `?${sp.toString()}` : "");
    if (typeof window !== "undefined" && window.location.search !== `?${sp.toString()}`) {
      router.replace(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const sorted = useMemo(() => {
    const xs = rows.slice();
    if (sort === "alpha") xs.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === "recent")
      xs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return xs;
  }, [rows, sort]);

  const tabs: [string, string][] = [
    ["all", "All"],
    ...KIND_ORDER.map((k) => [k, KINDS[k].label] as [string, string]),
  ];

  return (
    <div className="flo-screen flo-search">
      <div className="flo-search-bar">
        <span className="flo-search-glyph">⌕</span>
        <input
          autoFocus
          className="flo-search-input"
          placeholder="Search the codex…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {q && (
          <button className="flo-search-clear" onClick={() => setQ("")}>
            clear
          </button>
        )}
      </div>

      <div className="flo-kind-tabs">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            className={"flo-kind-tab" + (kind === k ? " is-active" : "")}
            onClick={() => setKind(k)}
          >
            {k !== "all" && (
              <span className="flo-glyph" style={{ color: KINDS[k as keyof typeof KINDS].color }}>
                {KINDS[k as keyof typeof KINDS].glyph}
              </span>
            )}
            {label}
          </button>
        ))}
      </div>

      <div className="flo-search-meta">
        <span className="flo-mono">
          {sorted.length} result{sorted.length === 1 ? "" : "s"}
        </span>
        <div className="flo-search-sort">
          <span>Sort:</span>
          <button
            className={"flo-chip" + (sort === "recent" ? " is-active" : "")}
            onClick={() => setSort("recent")}
          >
            Recent
          </button>
          <button
            className={"flo-chip" + (sort === "alpha" ? " is-active" : "")}
            onClick={() => setSort("alpha")}
          >
            Alphabetical
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flo-empty">Reading the stacks…</div>
      ) : sorted.length === 0 ? (
        <div className="flo-empty">
          No inscriptions match. <Link href="/editor" className="flo-link">Inscribe one →</Link>
        </div>
      ) : (
        <div className="flo-results">
          {sorted.map((e) => (
            <Link key={e.slug} className="flo-result" href={`/article/${e.slug}`}>
              <div className="flo-result-head">
                <KindPill kind={e.kind} small />
                <VisibilityBadge isPublic={e.isPublic} />
              </div>
              <div className="flo-result-title">{e.title}</div>
              {e.subtitle && <div className="flo-result-sub">{e.subtitle}</div>}
              {e.summary && <div className="flo-result-summary">{e.summary}</div>}
              {e.tags.length > 0 && (
                <div className="flo-result-tags">
                  {e.tags.slice(0, 3).map((t) => (
                    <span key={t} className="flo-tag-sm">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
