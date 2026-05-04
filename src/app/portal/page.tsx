"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RequireRole } from "@/components/RequireRole";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";
import { KINDS, type KindId, isKind } from "@/lib/kinds";
import type { EntryDTO } from "@/lib/serialize";

type Quest = {
  id: string;
  title: string;
  meta: string;
  priority: string;
  status: string;
  isPublic: boolean;
};
type Party = {
  id: string;
  name: string;
  klass: string;
  hpCur: number;
  hpMax: number;
  color: string;
  order: number;
};
type Journal = {
  id: string;
  who: string;
  color: string;
  text: string;
  createdAt: string;
};

export default function Page() {
  return (
    <RequireRole>
      <PortalScreen />
    </RequireRole>
  );
}

function PortalScreen() {
  const router = useRouter();
  const { world, session, refresh } = useFlorte();
  const [revealed, setRevealed] = useState<EntryDTO[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [party, setParty] = useState<Party[]>([]);
  const [journal, setJournal] = useState<Journal[]>([]);
  const [draft, setDraft] = useState({ who: "", text: "", color: "#d9b46a" });
  const [adding, setAdding] = useState(false);

  const reload = async () => {
    const [r, q, p, j] = await Promise.all([
      api<EntryDTO[]>("/api/entries"),
      api<Quest[]>("/api/quests"),
      api<Party[]>("/api/party"),
      api<Journal[]>("/api/journal"),
    ]);
    setRevealed(r.filter((e) => e.isPublic).slice(0, 8));
    setQuests(q.filter((x) => x.status !== "completed"));
    setParty(p);
    setJournal(j.slice(0, 8));
  };

  useEffect(() => {
    reload().catch(() => {});
  }, []);

  const switchToDm = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
    router.push("/login");
  };

  const addJournal = async () => {
    if (!draft.who.trim() || !draft.text.trim()) return;
    setAdding(true);
    try {
      await api("/api/journal", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      setDraft({ who: "", text: "", color: "#d9b46a" });
      await reload();
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="flo-screen flo-player flo-player-portal">
      <div className="flo-player-banner">
        <span className="flo-player-banner-mark">◐</span>
        <div>
          <strong>
            {session.role === "dm" ? "Player view (preview)." : "Player view."}
          </strong>{" "}
          You are seeing the Codex as your party sees it. DM-only material is hidden.
          {session.role === "dm" ? (
            <Link className="flo-link" href="/" style={{ marginLeft: 12 }}>
              Switch back to DM →
            </Link>
          ) : (
            <button className="flo-link" onClick={switchToDm} style={{ marginLeft: 12 }}>
              Sign out →
            </button>
          )}
        </div>
      </div>

      <header className="flo-player-hero">
        <div className="flo-hero-eyebrow">{world.era || "Welcome, party"}</div>
        <h1>
          The Codex of <em>{world.name || "Florthoritania"}</em>
        </h1>
        {world.tagline && <p>{world.tagline}</p>}
      </header>

      <div className="flo-player-grid">
        <section className="flo-card">
          <div className="flo-card-head">
            <h2>Recently revealed</h2>
            <span className="flo-mono flo-mono-dim">{revealed.length} entries</span>
          </div>
          {revealed.length === 0 ? (
            <div className="flo-empty-card">No revealed entries yet.</div>
          ) : (
            <ul className="flo-revealed">
              {revealed.map((e) => (
                <li
                  key={e.slug}
                  className="flo-revealed-row"
                  onClick={() => router.push(`/article/${e.slug}`)}
                >
                  <div className="flo-revealed-mark">
                    <span
                      className="flo-glyph"
                      style={{
                        color: isKind(e.kind) ? KINDS[e.kind as KindId].color : "#aaa",
                      }}
                    >
                      {isKind(e.kind) ? KINDS[e.kind as KindId].glyph : "❖"}
                    </span>
                  </div>
                  <div>
                    <div className="flo-revealed-title">{e.title}</div>
                    {e.summary && <div className="flo-revealed-excerpt">{e.summary}</div>}
                    <div className="flo-mono flo-mono-dim">
                      updated {new Date(e.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flo-card">
          <div className="flo-card-head">
            <h2>The party</h2>
            {session.role === "dm" && (
              <Link href="/settings" className="flo-link">
                Manage →
              </Link>
            )}
          </div>
          {party.length === 0 ? (
            <div className="flo-empty-card">No party members yet.</div>
          ) : (
            <ul className="flo-party">
              {party.map((p) => {
                const pct = p.hpMax > 0 ? Math.max(0, Math.min(100, (p.hpCur / p.hpMax) * 100)) : 0;
                return (
                  <li key={p.id} className="flo-party-row">
                    <div
                      className="flo-party-portrait"
                      style={{ ["--c" as string]: p.color } as React.CSSProperties}
                    >
                      {p.name[0]?.toUpperCase()}
                    </div>
                    <div className="flo-party-body">
                      <div className="flo-party-name">{p.name}</div>
                      <div className="flo-party-cls flo-mono">{p.klass}</div>
                    </div>
                    <div className="flo-party-hp">
                      <div className="flo-mono">
                        HP {p.hpCur}/{p.hpMax}
                      </div>
                      <div className="flo-party-bar">
                        <div style={{ width: `${pct}%`, background: p.color }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="flo-card flo-card-quests">
          <div className="flo-card-head">
            <h2>Active quests</h2>
            <span className="flo-tag">{quests.length} open</span>
          </div>
          {quests.length === 0 ? (
            <div className="flo-empty-card">No active quests.</div>
          ) : (
            <ul className="flo-quests">
              {quests.map((q) => (
                <li key={q.id}>
                  <div className="flo-quest-mark">{q.priority === "critical" ? "★" : "◇"}</div>
                  <div>
                    <div className="flo-quest-title">{q.title}</div>
                    {q.meta && <div className="flo-quest-meta">{q.meta}</div>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flo-card">
          <div className="flo-card-head">
            <h2>Party journal</h2>
          </div>
          <ul className="flo-journal">
            {journal.length === 0 && (
              <div className="flo-empty-card">
                No journal entries yet. Add the first one below.
              </div>
            )}
            {journal.map((j) => (
              <li key={j.id} className="flo-journal-entry">
                <div
                  className="flo-journal-portrait"
                  style={{ ["--c" as string]: j.color } as React.CSSProperties}
                >
                  {j.who[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="flo-journal-who">{j.who}</div>
                  <p>{j.text}</p>
                  <div className="flo-mono flo-mono-dim">
                    {new Date(j.createdAt).toLocaleString()}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="flo-input"
                placeholder="Your name"
                value={draft.who}
                onChange={(e) => setDraft({ ...draft, who: e.target.value })}
                style={{ width: 160 }}
              />
              <input
                type="color"
                value={draft.color}
                onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                style={{ width: 40, height: 38, border: "1px solid var(--line)", background: "transparent", borderRadius: 6 }}
              />
            </div>
            <textarea
              className="flo-textarea"
              placeholder="Note something the party should remember…"
              value={draft.text}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            />
            <div>
              <button className="flo-btn" onClick={addJournal} disabled={adding}>
                Add to journal
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
