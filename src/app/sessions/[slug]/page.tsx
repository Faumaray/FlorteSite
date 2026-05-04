"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { RequireRole } from "@/components/RequireRole";
import { KindPill, VisibilityBadge } from "@/components/Pills";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";
import type { EntryDTO } from "@/lib/serialize";

type Beat = {
  id: string;
  time: string;
  title: string;
  text: string;
  flag: string;
  order: number;
};
type ApiResp = {
  entry: EntryDTO;
  backlinks: { slug: string; title: string; kind: string }[];
};

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <RequireRole>
      <SessionScreen slug={slug} />
    </RequireRole>
  );
}

function SessionScreen({ slug }: { slug: string }) {
  const { session } = useFlorte();
  const [data, setData] = useState<ApiResp | null>(null);
  const [beats, setBeats] = useState<Beat[]>([]);
  const [draft, setDraft] = useState({ time: "", title: "", text: "", flag: "" });
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    const [d, b] = await Promise.all([
      api<ApiResp>(`/api/entries/${encodeURIComponent(slug)}`),
      api<Beat[]>(`/api/sessions/${encodeURIComponent(slug)}/beats`),
    ]);
    setData(d);
    setBeats(b);
  };
  useEffect(() => {
    reload().catch(() => {});
  }, [slug]);

  if (!data) return <div className="flo-screen" />;
  const e = data.entry;

  const addBeat = async () => {
    if (!draft.title.trim()) return;
    setBusy(true);
    try {
      await api(`/api/sessions/${encodeURIComponent(slug)}/beats`, {
        method: "POST",
        body: JSON.stringify(draft),
      });
      setDraft({ time: "", title: "", text: "", flag: "" });
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const removeBeat = async (id: string) => {
    if (!confirm("Delete this beat?")) return;
    await api(`/api/beats/${id}`, { method: "DELETE" });
    await reload();
  };

  return (
    <div className="flo-screen flo-session">
      <header className="flo-session-head">
        <div className="flo-session-eyebrow">
          <KindPill kind="session" /> <VisibilityBadge isPublic={e.isPublic} />
          <span className="flo-mono flo-mono-dim">
            {new Date(e.createdAt).toLocaleString()}
          </span>
        </div>
        <h1>{e.title}</h1>
        {e.subtitle && <p className="flo-session-sub">{e.subtitle}</p>}
      </header>

      <div className="flo-session-grid">
        <section className="flo-session-main">
          {e.summary && (
            <div className="flo-article-summary">
              <span className="flo-pull-quote">“</span>
              {e.summary}
            </div>
          )}

          {beats.length === 0 ? (
            <div className="flo-empty-card">
              No beats recorded yet.
              {session.role === "dm" && " Add the first one below."}
            </div>
          ) : (
            <ol className="flo-beats">
              {beats.map((b, i) => (
                <li
                  key={b.id}
                  className={"flo-beat" + (b.flag ? " is-flag-" + b.flag : "")}
                >
                  <div className="flo-beat-time flo-mono">{b.time || "—"}</div>
                  <div className="flo-beat-marker">
                    <span className="flo-beat-dot" />
                    {i < beats.length - 1 && <span className="flo-beat-line" />}
                  </div>
                  <div className="flo-beat-body">
                    <div className="flo-beat-head">
                      <h3>{b.title}</h3>
                      {b.flag === "key" && <span className="flo-tag">key beat</span>}
                      {b.flag === "fight" && <span className="flo-tag is-fight">combat</span>}
                      {b.flag === "rp" && <span className="flo-tag is-rp">roleplay</span>}
                      {session.role === "dm" && (
                        <button
                          className="flo-link is-danger"
                          style={{ fontSize: 12 }}
                          onClick={() => removeBeat(b.id)}
                        >
                          delete
                        </button>
                      )}
                    </div>
                    {b.text && (
                      <p>
                        {renderInline(b.text)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {session.role === "dm" && (
            <div className="flo-side-section" style={{ marginTop: 24 }}>
              <h3>Add beat</h3>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    className="flo-input flo-input-mono"
                    style={{ width: 120 }}
                    placeholder="00:00"
                    value={draft.time}
                    onChange={(ev) => setDraft({ ...draft, time: ev.target.value })}
                  />
                  <input
                    className="flo-input"
                    placeholder="Beat title"
                    value={draft.title}
                    onChange={(ev) => setDraft({ ...draft, title: ev.target.value })}
                    style={{ flex: 1 }}
                  />
                  <select
                    className="flo-select"
                    value={draft.flag}
                    onChange={(ev) => setDraft({ ...draft, flag: ev.target.value })}
                  >
                    <option value="">no flag</option>
                    <option value="rp">roleplay</option>
                    <option value="key">key beat</option>
                    <option value="fight">combat</option>
                  </select>
                </div>
                <textarea
                  className="flo-textarea"
                  placeholder="What happened. Use [[wikilinks]] freely."
                  value={draft.text}
                  onChange={(ev) => setDraft({ ...draft, text: ev.target.value })}
                />
                <div>
                  <button className="flo-btn" onClick={addBeat} disabled={busy}>
                    Add beat
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        <aside className="flo-session-side">
          {data.backlinks.length > 0 && (
            <div className="flo-side-section">
              <h3>Linked entries</h3>
              <ul className="flo-side-list">
                {data.backlinks.map((b) => (
                  <li key={b.slug}>
                    <Link href={`/article/${b.slug}`} className="flo-backlink">
                      <KindPill kind={b.kind} small />
                      <span>{b.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {session.role === "dm" && (
            <div className="flo-side-section">
              <h3>Manage</h3>
              <Link href={`/editor/${e.slug}`} className="flo-btn flo-btn-ghost">
                Edit session metadata
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function renderInline(text: string) {
  const parts: (string | React.ReactNode)[] = [];
  const re = /\[\[([^\]]+)\]\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const target = m[1].trim();
    const slug = target
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    parts.push(
      <Link key={m.index} href={`/article/${slug}`} className="flo-wikilink">
        {target}
      </Link>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
