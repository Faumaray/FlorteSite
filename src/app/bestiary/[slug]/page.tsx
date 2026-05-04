"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RequireRole } from "@/components/RequireRole";
import { KindPill, VisibilityBadge } from "@/components/Pills";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";
import type { EntryDTO } from "@/lib/serialize";

type ApiResp = {
  entry: EntryDTO;
  backlinks: { slug: string; title: string; kind: string }[];
};

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <RequireRole>
      <BestiaryDetail slug={slug} />
    </RequireRole>
  );
}

function BestiaryDetail({ slug }: { slug: string }) {
  const router = useRouter();
  const { session } = useFlorte();
  const [list, setList] = useState<EntryDTO[]>([]);
  const [data, setData] = useState<ApiResp | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    api<EntryDTO[]>("/api/entries?kind=beast").then(setList);
  }, []);
  useEffect(() => {
    api<ApiResp>(`/api/entries/${encodeURIComponent(slug)}`).then(setData).catch(() => router.replace("/bestiary"));
  }, [slug, router]);

  if (!data) return <div className="flo-screen" />;
  const e = data.entry;
  const stats = e.stats as Record<string, string | number>;
  const filtered = q
    ? list.filter((r) => (r.title + r.subtitle).toLowerCase().includes(q.toLowerCase()))
    : list;

  const abilityMod = (n: unknown) => {
    const v = typeof n === "number" ? n : parseInt(String(n ?? ""), 10);
    if (Number.isNaN(v)) return "";
    const m = Math.floor((v - 10) / 2);
    return (m >= 0 ? "+" : "") + m;
  };

  return (
    <div className="flo-screen flo-bestiary">
      <div className="flo-bestiary-grid">
        <aside className="flo-bestiary-list">
          <div className="flo-bestiary-search">
            <span className="flo-search-glyph">⌕</span>
            <input
              placeholder={`Search ${list.length} beasts…`}
              value={q}
              onChange={(ev) => setQ(ev.target.value)}
            />
          </div>
          <ul className="flo-bestiary-rows">
            {filtered.map((b) => (
              <li
                key={b.slug}
                className={"flo-bestiary-row" + (b.slug === slug ? " is-active" : "")}
                onClick={() => router.push(`/bestiary/${b.slug}`)}
              >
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

        <div className="flo-statblock-wrap">
          <article className="flo-statblock">
            <header className="flo-sb-head">
              <div className="flo-sb-eyebrow">
                <KindPill kind="beast" small />
                <VisibilityBadge isPublic={e.isPublic} />
              </div>
              <h1 className="flo-sb-title">{e.title}</h1>
              {e.subtitle && (
                <p className="flo-sb-sub">
                  <em>{e.subtitle}</em>
                </p>
              )}
              <div className="flo-sb-rule" />
            </header>

            {(stats.AC || stats.HP || stats.Speed) && (
              <>
                <dl className="flo-sb-top">
                  {stats.AC != null && (
                    <div>
                      <dt>Armor Class</dt>
                      <dd>{String(stats.AC)}</dd>
                    </div>
                  )}
                  {stats.HP != null && (
                    <div>
                      <dt>Hit Points</dt>
                      <dd>{String(stats.HP)}</dd>
                    </div>
                  )}
                  {stats.Speed != null && (
                    <div>
                      <dt>Speed</dt>
                      <dd>{String(stats.Speed)}</dd>
                    </div>
                  )}
                </dl>
                <div className="flo-sb-rule" />
              </>
            )}

            {(["STR", "DEX", "CON", "INT", "WIS", "CHA"].some((k) => stats[k] != null)) && (
              <>
                <div className="flo-sb-abilities">
                  {(["STR", "DEX", "CON", "INT", "WIS", "CHA"] as const).map((k) => (
                    <div key={k} className="flo-sb-ab">
                      <div className="flo-sb-ab-key">{k}</div>
                      <div className="flo-sb-ab-val">{String(stats[k] ?? "—")}</div>
                      <div className="flo-sb-ab-mod flo-mono">
                        {stats[k] != null ? abilityMod(stats[k]) : ""}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flo-sb-rule" />
              </>
            )}

            {["Saving Throws", "Damage Resist.", "Condition Imm.", "Senses", "Languages", "Challenge"]
              .some((k) => stats[k] != null) && (
              <dl className="flo-sb-extras">
                {["Saving Throws", "Damage Resist.", "Condition Imm.", "Senses", "Languages", "Challenge"]
                  .filter((k) => stats[k] != null)
                  .map((k) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{String(stats[k])}</dd>
                    </div>
                  ))}
              </dl>
            )}

            {e.abilities.length > 0 && (
              <>
                <div className="flo-sb-rule" />
                <section className="flo-sb-section">
                  <h2>Traits & Actions</h2>
                  {e.abilities.map((a, i) => (
                    <p key={i}>
                      <strong><em>{a.name}.</em></strong> {a.text}
                    </p>
                  ))}
                </section>
              </>
            )}

            {e.body && (
              <>
                <div className="flo-sb-rule" />
                <section className="flo-sb-section">
                  <h2>Notes</h2>
                  <p style={{ whiteSpace: "pre-wrap" }}>{e.body}</p>
                </section>
              </>
            )}
          </article>

          <div className="flo-sb-side">
            {session.role === "dm" && (
              <>
                <Link href={`/editor/${e.slug}`} className="flo-btn">
                  Edit stat block
                </Link>
                <Link href={`/article/${e.slug}`} className="flo-btn flo-btn-ghost">
                  Open article view
                </Link>
              </>
            )}
            {data.backlinks.length > 0 && (
              <div className="flo-sb-side-card">
                <div className="flo-mono flo-mono-dim">Encountered in</div>
                {data.backlinks.map((b) => (
                  <Link key={b.slug} href={`/article/${b.slug}`} className="flo-backlink">
                    <KindPill kind={b.kind} small />
                    <span>{b.title}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
