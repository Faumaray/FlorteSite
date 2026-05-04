"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Quest = {
  id: string;
  title: string;
  meta: string;
  priority: string;
  status: string;
  isPublic: boolean;
};

export default function QuestsPage() {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [draft, setDraft] = useState({ title: "", meta: "", priority: "normal", isPublic: true });

  const reload = async () => setQuests(await api<Quest[]>("/api/quests"));
  useEffect(() => {
    reload().catch(() => {});
  }, []);

  const add = async () => {
    if (!draft.title.trim()) return;
    await api("/api/quests", { method: "POST", body: JSON.stringify(draft) });
    setDraft({ title: "", meta: "", priority: "normal", isPublic: true });
    await reload();
  };
  const remove = async (id: string) => {
    await api(`/api/quests/${id}`, { method: "DELETE" });
    await reload();
  };
  const toggle = async (q: Quest) => {
    await api(`/api/quests/${q.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: q.status === "completed" ? "active" : "completed" }),
    });
    await reload();
  };

  return (
    <div className="flo-settings-section">
      <h2>Quests</h2>
      {quests.length === 0 ? (
        <div className="flo-empty-card">No quests yet.</div>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: "0 0 16px" }}>
          {quests.map((q) => (
            <li
              key={q.id}
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                padding: "10px 0",
                borderBottom: "1px solid var(--line)",
              }}
            >
              <span className="flo-quest-mark">
                {q.priority === "critical" ? "★" : "◇"}
              </span>
              <div style={{ flex: 1 }}>
                <div className="flo-quest-title">{q.title}</div>
                {q.meta && <div className="flo-quest-meta">{q.meta}</div>}
              </div>
              <span className="flo-mono flo-mono-dim">{q.status}</span>
              <button className="flo-link" onClick={() => toggle(q)}>
                {q.status === "completed" ? "reopen" : "complete"}
              </button>
              <button className="flo-link is-danger" onClick={() => remove(q.id)}>
                delete
              </button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "2fr 2fr 120px auto" }}>
        <input
          className="flo-input"
          placeholder="Quest title"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
        <input
          className="flo-input"
          placeholder="Meta (giver, reward, etc.)"
          value={draft.meta}
          onChange={(e) => setDraft({ ...draft, meta: e.target.value })}
        />
        <select
          className="flo-select"
          value={draft.priority}
          onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
        >
          <option value="normal">normal</option>
          <option value="critical">critical</option>
        </select>
        <button className="flo-btn" onClick={add}>
          Add quest
        </button>
      </div>
    </div>
  );
}
