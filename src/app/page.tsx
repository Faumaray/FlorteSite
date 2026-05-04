"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFlorte } from "@/components/ClientProviders";
import { RequireRole } from "@/components/RequireRole";
import { KindPill } from "@/components/Pills";
import { api } from "@/lib/client";
import type { EntryDTO } from "@/lib/serialize";
import { KIND_ORDER, KINDS, type KindId } from "@/lib/kinds";

type Stats = { totalAll: number; totalPublic: number; byKind: Record<string, number> };
type Thread = { id: string; text: string; who: string; primary: boolean };

export default function HomePage() {
  return (
    <RequireRole>
      <Dashboard />
    </RequireRole>
  );
}

function Dashboard() {
  const { world, session } = useFlorte();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<EntryDTO[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [newThread, setNewThread] = useState("");
  const [adding, setAdding] = useState(false);

  const reload = async () => {
    const [s, r] = await Promise.all([
      api<Stats>("/api/stats"),
      api<EntryDTO[]>("/api/entries"),
    ]);
    setStats(s);
    setRecent(r.slice(0, 6));
    if (session.role === "dm") {
      try {
        setThreads(await api<Thread[]>("/api/threads"));
      } catch {
        /* ignore */
      }
    }
  };

  useEffect(() => {
    reload();
  }, []);

  // Player view: redirect to /portal
  useEffect(() => {
    if (session.role === "player") router.replace("/portal");
  }, [session.role, router]);

  if (session.role !== "dm") return null;

  const statCards: { label: string; value: number }[] = stats
    ? [
        { label: "Articles", value: stats.totalAll },
        { label: "Locations", value: stats.byKind["location"] ?? 0 },
        { label: "Characters", value: stats.byKind["npc"] ?? 0 },
        { label: "Factions", value: stats.byKind["faction"] ?? 0 },
        { label: "Items", value: stats.byKind["item"] ?? 0 },
        { label: "Sessions", value: stats.byKind["session"] ?? 0 },
      ]
    : [];

  const visibilityPercent =
    stats && stats.totalAll > 0
      ? Math.round((stats.totalPublic / stats.totalAll) * 100)
      : 0;

  const visibilityRows: { kind: KindId; label: string }[] = [
    { kind: "npc", label: "characters" },
    { kind: "location", label: "locations" },
    { kind: "faction", label: "factions" },
    { kind: "item", label: "items" },
  ];

  const addThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThread.trim()) return;
    setAdding(true);
    try {
      await api("/api/threads", {
        method: "POST",
        body: JSON.stringify({ text: newThread.trim() }),
      });
      setNewThread("");
      const t = await api<Thread[]>("/api/threads");
      setThreads(t);
    } finally {
      setAdding(false);
    }
  };

  const togglePrimary = async (t: Thread) => {
    await api(`/api/threads/${t.id}`, {
      method: "PATCH",
      body: JSON.stringify({ primary: !t.primary }),
    });
    const fresh = await api<Thread[]>("/api/threads");
    setThreads(fresh);
  };

  const resolveThread = async (t: Thread) => {
    await api(`/api/threads/${t.id}`, {
      method: "PATCH",
      body: JSON.stringify({ resolved: true }),
    });
    const fresh = await api<Thread[]>("/api/threads");
    setThreads(fresh);
  };

  return (
    <div className="flo-screen flo-dashboard">
      <header className="flo-hero">
        {world.era && <div className="flo-hero-eyebrow">{world.era}</div>}
        <h1 className="flo-hero-title">
          The Codex of <em>{world.name || "Florthoritania"}</em>
        </h1>
        {world.tagline && <p className="flo-hero-tag">{world.tagline}</p>}
        <div className="flo-hero-divider">
          <span />
          <span className="dot">✦</span>
          <span />
        </div>
      </header>

      <section className="flo-stats">
        {statCards.map((s) => (
          <div key={s.label} className="flo-stat">
            <div className="flo-stat-value">{s.value}</div>
            <div className="flo-stat-label">{s.label}</div>
          </div>
        ))}
      </section>

      <div className="flo-grid-2">
        <section className="flo-card">
          <div className="flo-card-head">
            <h2>Recent inscriptions</h2>
            <Link className="flo-link" href="/search">
              View all →
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="flo-empty-card">
              No inscriptions yet. <Link className="flo-link" href="/editor">Begin one →</Link>
            </div>
          ) : (
            <ul className="flo-recent">
              {recent.map((e) => (
                <li
                  key={e.slug}
                  className="flo-recent-row"
                  onClick={() => router.push(`/article/${e.slug}`)}
                >
                  <KindPill kind={e.kind} small />
                  <div className="flo-recent-body">
                    <div className="flo-recent-title">{e.title}</div>
                    <div className="flo-recent-sub">{e.subtitle || "—"}</div>
                  </div>
                  <div className="flo-recent-when">
                    <div>edited</div>
                    <div className="flo-mono">{relTime(e.updatedAt)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flo-card flo-card-prep">
          <div className="flo-card-head">
            <h2>Quick actions</h2>
            <span className="flo-tag">DM tools</span>
          </div>
          <ul className="flo-prep-list">
            <li><span className="flo-prep-mark">◇</span> <Link className="flo-link" href="/editor">Inscribe a new entry</Link></li>
            <li><span className="flo-prep-mark">◇</span> <Link className="flo-link" href="/map">Open the world map</Link></li>
            <li><span className="flo-prep-mark">◇</span> <Link className="flo-link" href="/timeline">Edit the timeline</Link></li>
            <li><span className="flo-prep-mark">◇</span> <Link className="flo-link" href="/portal">Preview the player portal</Link></li>
            <li><span className="flo-prep-mark">◇</span> <Link className="flo-link" href="/settings">World & theme settings</Link></li>
          </ul>
        </section>

        <section className="flo-card">
          <div className="flo-card-head">
            <h2>Open threads</h2>
            <span className="flo-tag">{threads.length} unresolved</span>
          </div>
          <form
            onSubmit={addThread}
            style={{ display: "flex", gap: 8, marginBottom: 12 }}
          >
            <input
              className="flo-input"
              style={{ flex: 1 }}
              placeholder="A loose thread to remember…"
              value={newThread}
              onChange={(e) => setNewThread(e.target.value)}
            />
            <button className="flo-btn" type="submit" disabled={adding || !newThread.trim()}>
              Add
            </button>
          </form>
          {threads.length === 0 ? (
            <div className="flo-empty-card">No open threads.</div>
          ) : (
            <ul className="flo-threads">
              {threads.map((t) => (
                <li key={t.id} className={"flo-thread " + (t.primary ? "primary" : "")}>
                  <span className="flo-thread-mark">{t.primary ? "★" : "·"}</span>
                  <div>
                    <div className="flo-thread-text">{t.text}</div>
                    <div className="flo-thread-who">
                      <button className="flo-link" onClick={() => togglePrimary(t)}>
                        {t.primary ? "demote" : "mark primary"}
                      </button>
                      {" · "}
                      <button className="flo-link is-danger" onClick={() => resolveThread(t)}>
                        resolve
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flo-card">
          <div className="flo-card-head">
            <h2>Player visibility</h2>
            <Link className="flo-link" href="/portal">Preview portal →</Link>
          </div>
          <div className="flo-vis-summary">
            <div className="flo-vis-bar">
              <div className="flo-vis-bar-fill" style={{ width: `${visibilityPercent}%` }} />
            </div>
            <div className="flo-vis-row">
              <div>
                <strong>{stats?.totalPublic ?? 0}</strong> articles revealed
              </div>
              <div className="flo-mono">
                {visibilityPercent}% of {stats?.totalAll ?? 0}
              </div>
            </div>
          </div>
          <ul className="flo-vis-list">
            {visibilityRows.map((r) => (
              <li key={r.kind}>
                <KindPill kind={r.kind} small /> {stats?.byKind[r.kind] ?? 0} {r.label}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="flo-card" style={{ marginTop: 20 }}>
        <div className="flo-card-head">
          <h2>Volumes</h2>
        </div>
        <ul className="flo-vis-list">
          {KIND_ORDER.map((k) => (
            <li key={k}>
              <KindPill kind={k} small />
              <Link className="flo-link" href={`/search?kind=${k}`}>
                {KINDS[k].label}
              </Link>
              <span className="flo-mono flo-mono-dim" style={{ marginLeft: "auto" }}>
                {stats?.byKind[k] ?? 0}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function relTime(iso: string): string {
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const m = Math.round(diffMs / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days}d ago`;
  return d.toISOString().slice(0, 10);
}
