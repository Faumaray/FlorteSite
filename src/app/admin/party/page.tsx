"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Party = {
  id: string;
  name: string;
  klass: string;
  hpCur: number;
  hpMax: number;
  color: string;
  order: number;
};

export default function PartyPage() {
  const [party, setParty] = useState<Party[]>([]);
  const [draft, setDraft] = useState({ name: "", klass: "", hpCur: 0, hpMax: 0, color: "#d9b46a" });

  const reload = async () => setParty(await api<Party[]>("/api/party"));
  useEffect(() => {
    reload().catch(() => {});
  }, []);

  const add = async () => {
    if (!draft.name.trim()) return;
    await api("/api/party", {
      method: "POST",
      body: JSON.stringify({ ...draft, order: party.length }),
    });
    setDraft({ name: "", klass: "", hpCur: 0, hpMax: 0, color: "#d9b46a" });
    await reload();
  };

  const remove = async (id: string) => {
    await api(`/api/party/${id}`, { method: "DELETE" });
    await reload();
  };

  const update = async (id: string, patch: Partial<Party>) => {
    await api(`/api/party/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    await reload();
  };

  return (
    <div className="flo-settings-section">
      <h2>Party</h2>
      {party.length === 0 ? (
        <div className="flo-empty-card">No party members yet.</div>
      ) : (
        <ul className="flo-party" style={{ marginBottom: 16 }}>
          {party.map((p) => (
            <li key={p.id} className="flo-party-row" style={{ gap: 8 }}>
              <input
                type="color"
                value={p.color}
                onChange={(e) => update(p.id, { color: e.target.value })}
                style={{ width: 32, height: 32, padding: 0, border: "1px solid var(--line)", borderRadius: 16, background: "transparent" }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, flex: 1 }}>
                <input
                  className="flo-input"
                  defaultValue={p.name}
                  onBlur={(e) => update(p.id, { name: e.target.value })}
                />
                <input
                  className="flo-input"
                  defaultValue={p.klass}
                  onBlur={(e) => update(p.id, { klass: e.target.value })}
                  placeholder="class & level"
                />
              </div>
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <input
                  className="flo-input flo-input-mono"
                  type="number"
                  defaultValue={p.hpCur}
                  onBlur={(e) =>
                    update(p.id, { hpCur: parseInt(e.target.value, 10) || 0 })
                  }
                  style={{ width: 70 }}
                />
                <span className="flo-mono flo-mono-dim">/</span>
                <input
                  className="flo-input flo-input-mono"
                  type="number"
                  defaultValue={p.hpMax}
                  onBlur={(e) =>
                    update(p.id, { hpMax: parseInt(e.target.value, 10) || 0 })
                  }
                  style={{ width: 70 }}
                />
              </div>
              <button className="flo-link is-danger" onClick={() => remove(p.id)}>
                remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 1fr 80px 80px 60px auto" }}>
        <input
          className="flo-input"
          placeholder="Name"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <input
          className="flo-input"
          placeholder="Class & level"
          value={draft.klass}
          onChange={(e) => setDraft({ ...draft, klass: e.target.value })}
        />
        <input
          className="flo-input flo-input-mono"
          type="number"
          placeholder="HP"
          value={draft.hpCur}
          onChange={(e) =>
            setDraft({ ...draft, hpCur: parseInt(e.target.value, 10) || 0 })
          }
        />
        <input
          className="flo-input flo-input-mono"
          type="number"
          placeholder="Max"
          value={draft.hpMax}
          onChange={(e) =>
            setDraft({ ...draft, hpMax: parseInt(e.target.value, 10) || 0 })
          }
        />
        <input
          type="color"
          value={draft.color}
          onChange={(e) => setDraft({ ...draft, color: e.target.value })}
          style={{ width: 60, height: 38, border: "1px solid var(--line)", background: "transparent", borderRadius: 6 }}
        />
        <button className="flo-btn" onClick={add}>
          Add
        </button>
      </div>
    </div>
  );
}
