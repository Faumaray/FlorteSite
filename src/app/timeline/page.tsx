"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { RequireRole } from "@/components/RequireRole";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";
import { KIND_ORDER, KINDS, type KindId } from "@/lib/kinds";
import type { EntryDTO } from "@/lib/serialize";

type Event = {
  id: string;
  year: number;
  era: string;
  label: string;
  text: string;
  kind: string;
  entrySlug: string | null;
};

export default function Page() {
  return (
    <RequireRole>
      <TimelineScreen />
    </RequireRole>
  );
}

function TimelineScreen() {
  const { session } = useFlorte();
  const [events, setEvents] = useState<Event[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [entries, setEntries] = useState<EntryDTO[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<{
    year: string;
    era: string;
    label: string;
    text: string;
    kind: KindId;
    entrySlug: string;
  }>({ year: "0", era: "", label: "", text: "", kind: "lore", entrySlug: "" });

  const reload = async () => {
    setEvents(await api<Event[]>("/api/timeline"));
  };
  useEffect(() => {
    reload();
    if (session.role === "dm") {
      api<EntryDTO[]>("/api/entries").then(setEntries).catch(() => {});
    }
  }, [session.role]);

  const filtered = useMemo(
    () => (filter === "all" ? events : events.filter((e) => e.kind === filter)),
    [events, filter]
  );

  const submit = async () => {
    const y = parseInt(draft.year, 10);
    if (!draft.label.trim() || Number.isNaN(y)) return;
    await api("/api/timeline", {
      method: "POST",
      body: JSON.stringify({
        year: y,
        era: draft.era.trim(),
        label: draft.label.trim(),
        text: draft.text.trim(),
        kind: draft.kind,
        entrySlug: draft.entrySlug || null,
      }),
    });
    setDraft({ year: "0", era: "", label: "", text: "", kind: "lore", entrySlug: "" });
    setAdding(false);
    await reload();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this event?")) return;
    await api(`/api/timeline/${id}`, { method: "DELETE" });
    await reload();
  };

  const minYear = filtered.length ? Math.min(...filtered.map((e) => e.year)) : 0;
  const maxYear = filtered.length ? Math.max(...filtered.map((e) => e.year)) : 1;
  const span = Math.max(1, maxYear - minYear);

  return (
    <div className="flo-screen flo-timeline">
      <div className="flo-timeline-head">
        <h1>Timeline</h1>
        <p>
          A river of years. Click an event to open its inscription.
          {session.role === "dm" && " Add events to mark what mattered."}
        </p>
        <div className="flo-timeline-filters">
          <button
            className={"flo-chip" + (filter === "all" ? " is-active" : "")}
            onClick={() => setFilter("all")}
          >
            all
          </button>
          {KIND_ORDER.map((k) => (
            <button
              key={k}
              className={"flo-chip" + (filter === k ? " is-active" : "")}
              onClick={() => setFilter(k)}
            >
              <span className="flo-glyph" style={{ color: KINDS[k].color }}>
                {KINDS[k].glyph}
              </span>
              {k}
            </button>
          ))}
        </div>
        {session.role === "dm" && (
          <div style={{ marginTop: 18 }}>
            <button className="flo-btn" onClick={() => setAdding(true)}>
              <span className="flo-glyph">✎</span> Add event
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="flo-empty-card">No events recorded yet.</div>
      ) : (
        <div className="flo-timeline-rail">
          <div className="flo-timeline-line" />
          {filtered.map((ev, i) => {
            const k = KINDS[ev.kind as KindId] ?? KINDS.lore;
            const side: "top" | "bot" = i % 2 === 0 ? "top" : "bot";
            const left = ((ev.year - minYear) / span) * 100;
            return (
              <div
                key={ev.id}
                className={"flo-tl-event flo-tl-" + side}
                style={{ left: `${left}%` }}
              >
                <div className="flo-tl-stem" />
                {ev.entrySlug ? (
                  <Link href={`/article/${ev.entrySlug}`} className="flo-tl-card">
                    <Card ev={ev} k={k} />
                  </Link>
                ) : (
                  <div className="flo-tl-card" style={{ cursor: "default" }}>
                    <Card ev={ev} k={k} />
                    {session.role === "dm" && (
                      <button
                        className="flo-link is-danger"
                        style={{ marginTop: 6, fontSize: 12 }}
                        onClick={() => remove(ev.id)}
                      >
                        delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {adding && (
        <div className="flo-modal-back" onClick={() => setAdding(false)}>
          <div className="flo-modal" onClick={(e) => e.stopPropagation()}>
            <h2>New timeline event</h2>
            <div className="flo-form-row">
              <label>Year</label>
              <input
                className="flo-input flo-input-mono"
                type="number"
                value={draft.year}
                onChange={(e) => setDraft({ ...draft, year: e.target.value })}
              />
            </div>
            <div className="flo-form-row">
              <label>Era</label>
              <input
                className="flo-input"
                value={draft.era}
                onChange={(e) => setDraft({ ...draft, era: e.target.value })}
                placeholder="e.g. Sable Concord"
              />
            </div>
            <div className="flo-form-row">
              <label>Label</label>
              <input
                className="flo-input"
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              />
            </div>
            <div className="flo-form-row">
              <label>Description</label>
              <textarea
                className="flo-textarea"
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              />
            </div>
            <div className="flo-form-row">
              <label>Kind</label>
              <select
                className="flo-select"
                value={draft.kind}
                onChange={(e) => setDraft({ ...draft, kind: e.target.value as KindId })}
              >
                {KIND_ORDER.map((k) => (
                  <option key={k} value={k}>
                    {KINDS[k].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flo-form-row">
              <label>Linked entry</label>
              <select
                className="flo-select"
                value={draft.entrySlug}
                onChange={(e) => setDraft({ ...draft, entrySlug: e.target.value })}
              >
                <option value="">— none —</option>
                {entries.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flo-modal-actions">
              <button className="flo-btn flo-btn-ghost" onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button className="flo-btn" onClick={submit}>
                Add event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Card({
  ev,
  k,
}: {
  ev: Event;
  k: { color: string; glyph: string; label: string };
}) {
  return (
    <>
      <div className="flo-tl-meta">
        <span className="flo-tl-year flo-mono">
          {ev.era ? `${ev.year} ${ev.era}` : ev.year}
        </span>
        <span className="flo-tl-glyph" style={{ color: k.color }}>
          {k.glyph}
        </span>
      </div>
      <div className="flo-tl-label">{ev.label}</div>
      {ev.text && <div className="flo-tl-text">{ev.text}</div>}
    </>
  );
}
