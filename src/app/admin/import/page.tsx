"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { KIND_ORDER, KINDS, type KindId } from "@/lib/kinds";

type Source = "donjon" | "azgaar" | "fantasytown";

type PlanEntry = {
  kind: string; title: string; subtitle?: string; summary?: string;
  body?: string; isPublic?: boolean; tags?: string[];
};
type Plan = {
  source: Source;
  entries: PlanEntry[];
  pins?: { x: number; y: number; label: string; kind?: string }[];
  layerName?: string;
  warnings?: string[];
};
type Result = {
  entriesCreated: number;
  pinsCreated: number;
  created: { slug: string; title: string; kind: string }[];
};

export default function ImportPage() {
  const [tab, setTab] = useState<Source>("azgaar");
  return (
    <>
      <div className="flo-kind-tabs" style={{ marginBottom: 14 }}>
        {(["donjon", "azgaar", "fantasytown"] as Source[]).map((s) => (
          <button
            key={s}
            className={"flo-kind-tab" + (tab === s ? " is-active" : "")}
            onClick={() => setTab(s)}
          >
            {labels[s]}
          </button>
        ))}
      </div>
      {tab === "donjon" && <DonjonTab />}
      {tab === "azgaar" && <AzgaarTab />}
      {tab === "fantasytown" && <FantasyTownTab />}
    </>
  );
}

const labels: Record<Source, string> = {
  donjon: "Donjon (paste text/JSON)",
  azgaar: "Azgaar Fantasy Map (.json)",
  fantasytown: "Fantasy Town Generator (.json)",
};

function PlanPreview({ plan, onApply, applying, result }: {
  plan: Plan | null;
  onApply: () => void;
  applying: boolean;
  result: Result | null;
}) {
  if (!plan && !result) return null;
  return (
    <div className="flo-settings-section" style={{ marginTop: 14 }}>
      <h2>Preview</h2>
      {plan?.warnings && plan.warnings.length > 0 && (
        <div className="flo-error" style={{ marginBottom: 12 }}>
          {plan.warnings.join(" · ")}
        </div>
      )}
      {plan && (
        <>
          <p className="flo-mono flo-mono-dim">
            {plan.entries.length} entries · {plan.pins?.length ?? 0} pins
          </p>
          {plan.entries.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 14px", display: "flex", flexDirection: "column", gap: 4, maxHeight: 320, overflow: "auto" }}>
              {plan.entries.slice(0, 100).map((e, i) => (
                <li
                  key={i}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "120px 1fr",
                    gap: 12,
                    padding: "6px 0",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <span className="flo-mono flo-mono-dim">
                    {KINDS[e.kind as KindId]?.glyph ?? "•"} {e.kind}
                  </span>
                  <div>
                    <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 16 }}>
                      {e.title}
                    </div>
                    {e.summary && (
                      <div className="flo-mono flo-mono-dim" style={{ marginTop: 2 }}>
                        {e.summary.slice(0, 160)}
                      </div>
                    )}
                  </div>
                </li>
              ))}
              {plan.entries.length > 100 && (
                <li className="flo-mono flo-mono-dim">…and {plan.entries.length - 100} more</li>
              )}
            </ul>
          )}
          {!result && (
            <button className="flo-btn" onClick={onApply} disabled={applying || plan.entries.length === 0}>
              {applying ? "Importing…" : `Import ${plan.entries.length} entries`}
            </button>
          )}
        </>
      )}
      {result && (
        <div className="flo-success" style={{ marginTop: 8 }}>
          Imported {result.entriesCreated} entries and {result.pinsCreated} pins.{" "}
          <Link className="flo-link" href="/search">Browse the codex →</Link>
        </div>
      )}
    </div>
  );
}

// ── Donjon tab ───────────────────────────────────────────────────────────────
function DonjonTab() {
  const [input, setInput] = useState("");
  const [kind, setKind] = useState<KindId>("lore");
  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const r = await api<{ plan: Plan }>("/api/import/donjon", {
        method: "POST",
        body: JSON.stringify({ input, kind, title, isPublic }),
      });
      setPlan(r.plan);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ plan: Plan; result: Result }>("/api/import/donjon?action=apply", {
        method: "POST",
        body: JSON.stringify({ input, kind, title, isPublic }),
      });
      setPlan(r.plan);
      setResult(r.result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flo-settings-section">
        <h2>Donjon import</h2>
        <p className="flo-mono flo-mono-dim" style={{ marginBottom: 12 }}>
          Paste raw text from a donjon.bin.sh generator (NPC, town, dungeon…)
          to create one entry. Or paste JSON like <code>{"{ \"entries\": [...] }"}</code>{" "}
          to batch-create multiple.
        </p>
        {error && <div className="flo-error">{error}</div>}
        <div className="flo-form-row">
          <label>Default kind</label>
          <select className="flo-select" value={kind} onChange={(e) => setKind(e.target.value as KindId)}>
            {KIND_ORDER.map((k) => (
              <option key={k} value={k}>{KINDS[k].label}</option>
            ))}
          </select>
        </div>
        <div className="flo-form-row">
          <label>Title (optional)</label>
          <input
            className="flo-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Used when the input is plain text"
          />
        </div>
        <div className="flo-form-row">
          <label>Visibility</label>
          <label className="flo-pill-toggle">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            mark created entries as public
          </label>
        </div>
        <div className="flo-form-row">
          <label>Input</label>
          <textarea
            className="flo-textarea"
            style={{ minHeight: 220, fontFamily: "JetBrains Mono, monospace", fontSize: 12 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Paste text from donjon, e.g. an NPC block, or:\n\n{\n  "entries": [\n    {\n      "kind": "npc",\n      "title": "Mira the Calm",\n      "summary": "Half-orc bartender",\n      "fields": { "Race": "half-orc" }\n    }\n  ]\n}`}
          />
        </div>
        <div className="flo-row" style={{ marginTop: 12 }}>
          <button className="flo-btn flo-btn-ghost" onClick={preview} disabled={busy || !input.trim()}>
            Preview
          </button>
        </div>
      </div>
      <PlanPreview plan={plan} onApply={apply} applying={busy} result={result} />
    </>
  );
}

// ── Azgaar tab ───────────────────────────────────────────────────────────────
function AzgaarTab() {
  const [input, setInput] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [createLayer, setCreateLayer] = useState(true);
  const [layerName, setLayerName] = useState("Azgaar import");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setInput(String(reader.result || ""));
    reader.readAsText(f);
  };

  const preview = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const r = await api<{ plan: Plan }>("/api/import/azgaar", {
        method: "POST",
        body: JSON.stringify({ input, isPublic }),
      });
      setPlan(r.plan);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ plan: Plan; result: Result }>("/api/import/azgaar?action=apply", {
        method: "POST",
        body: JSON.stringify({
          input, isPublic, createLayer,
          layerName: layerName || (plan?.layerName ?? "Azgaar import"),
        }),
      });
      setPlan(r.plan);
      setResult(r.result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flo-settings-section">
        <h2>Azgaar Fantasy Map Generator</h2>
        <p className="flo-mono flo-mono-dim" style={{ marginBottom: 12 }}>
          Export your map from Azgaar with “Save as JSON”. We extract states (factions),
          provinces and burgs (locations + map pins), religions (deities), cultures,
          and any markers with notes.
        </p>
        {error && <div className="flo-error">{error}</div>}
        <div className="flo-form-row">
          <label>JSON file</label>
          <input
            className="flo-input"
            type="file"
            accept="application/json,.json,.map"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>
        <div className="flo-form-row">
          <label>or paste</label>
          <textarea
            className="flo-textarea"
            style={{ minHeight: 180, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='{"info":{"width":1000,...},"pack":{"states":[...],"burgs":[...]}}'
          />
        </div>
        <div className="flo-form-row">
          <label>Visibility</label>
          <label className="flo-pill-toggle">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            mark imported entries as public
          </label>
        </div>
        <div className="flo-form-row">
          <label>Map layer</label>
          <div className="flo-row">
            <label className="flo-pill-toggle">
              <input
                type="checkbox"
                checked={createLayer}
                onChange={(e) => setCreateLayer(e.target.checked)}
              />
              create a new map layer for the imported pins
            </label>
            <input
              className="flo-input"
              value={layerName}
              onChange={(e) => setLayerName(e.target.value)}
              placeholder="Layer name"
              disabled={!createLayer}
              style={{ width: 220 }}
            />
          </div>
        </div>
        <div className="flo-row" style={{ marginTop: 12 }}>
          <button className="flo-btn flo-btn-ghost" onClick={preview} disabled={busy || !input.trim()}>
            Preview
          </button>
        </div>
      </div>
      <PlanPreview plan={plan} onApply={apply} applying={busy} result={result} />
    </>
  );
}

// ── Fantasy Town tab ─────────────────────────────────────────────────────────
function FantasyTownTab() {
  const [input, setInput] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setInput(String(reader.result || ""));
    reader.readAsText(f);
  };
  const preview = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const r = await api<{ plan: Plan }>("/api/import/fantasytown", {
        method: "POST",
        body: JSON.stringify({ input, isPublic }),
      });
      setPlan(r.plan);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const apply = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ plan: Plan; result: Result }>("/api/import/fantasytown?action=apply", {
        method: "POST",
        body: JSON.stringify({ input, isPublic }),
      });
      setPlan(r.plan);
      setResult(r.result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flo-settings-section">
        <h2>Fantasy Town Generator</h2>
        <p className="flo-mono flo-mono-dim" style={{ marginBottom: 12 }}>
          From fantasytowngenerator.com, click “Save Town”. We import the town
          as a Location and each NPC as a Character, with the town’s buildings
          listed in the Location’s body.
        </p>
        {error && <div className="flo-error">{error}</div>}
        <div className="flo-form-row">
          <label>JSON file</label>
          <input
            className="flo-input"
            type="file"
            accept="application/json,.json"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>
        <div className="flo-form-row">
          <label>or paste</label>
          <textarea
            className="flo-textarea"
            style={{ minHeight: 180, fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='{"name":"…","population":…,"npcs":[…],"buildings":[…]}'
          />
        </div>
        <div className="flo-form-row">
          <label>Visibility</label>
          <label className="flo-pill-toggle">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            mark created entries as public
          </label>
        </div>
        <div className="flo-row" style={{ marginTop: 12 }}>
          <button className="flo-btn flo-btn-ghost" onClick={preview} disabled={busy || !input.trim()}>
            Preview
          </button>
        </div>
      </div>
      <PlanPreview plan={plan} onApply={apply} applying={busy} result={result} />
    </>
  );
}
