"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";

type Layer = {
  id: string;
  name: string;
  width: number;
  height: number;
  isDefault: boolean;
  order: number;
};

export default function MapsPage() {
  const [rows, setRows] = useState<Layer[]>([]);
  const [draft, setDraft] = useState({ name: "", width: 1000, height: 700 });
  const [draftImage, setDraftImage] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reload = async () => setRows(await api<Layer[]>("/api/layers"));
  useEffect(() => {
    reload().catch(() => {});
  }, []);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 4_500_000) {
      setError("File too large (max ~4.5MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result || "");
      setDraftImage(data);
      const img = new Image();
      img.onload = () => setDraft((d) => ({ ...d, width: img.naturalWidth, height: img.naturalHeight }));
      img.src = data;
    };
    reader.readAsDataURL(f);
  };

  const create = async () => {
    setError(null);
    setBusy(true);
    try {
      await api("/api/layers", {
        method: "POST",
        body: JSON.stringify({
          name: draft.name.trim() || "Untitled layer",
          imageData: draftImage,
          width: draft.width,
          height: draft.height,
          isDefault: rows.length === 0,
        }),
      });
      setDraft({ name: "", width: 1000, height: 700 });
      setDraftImage("");
      if (fileRef.current) fileRef.current.value = "";
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const setDefault = async (l: Layer) => {
    await api(`/api/layers/${l.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isDefault: true }),
    });
    await reload();
  };

  const rename = async (l: Layer, name: string) => {
    await api(`/api/layers/${l.id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    });
    await reload();
  };

  const remove = async (l: Layer) => {
    if (!confirm(`Remove layer "${l.name}"? Pins on it become unassigned.`)) return;
    await api(`/api/layers/${l.id}`, { method: "DELETE" });
    await reload();
  };

  return (
    <>
      <div className="flo-settings-section">
        <h2>Map layers</h2>
        {error && <div className="flo-error">{error}</div>}
        {rows.length === 0 ? (
          <div className="flo-empty-card">
            No custom layers yet. The map shows a procedural canvas by default.
          </div>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {rows.map((l) => (
              <li
                key={l.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 100px 100px auto",
                  gap: 12,
                  alignItems: "center",
                  padding: "10px 0",
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <input
                  className="flo-input"
                  defaultValue={l.name}
                  onBlur={(e) => rename(l, e.target.value)}
                />
                <span className="flo-mono flo-mono-dim">
                  {l.width}×{l.height}
                </span>
                <button
                  className={"flo-chip" + (l.isDefault ? " is-active" : "")}
                  onClick={() => !l.isDefault && setDefault(l)}
                  disabled={l.isDefault}
                >
                  {l.isDefault ? "default" : "make default"}
                </button>
                <button className="flo-link is-danger" onClick={() => remove(l)}>
                  delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flo-settings-section">
        <h2>Add layer</h2>
        <div className="flo-form-row">
          <label>Name</label>
          <input
            className="flo-input"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="World, Region, City…"
          />
        </div>
        <div className="flo-form-row">
          <label>Image</label>
          <input
            ref={fileRef}
            className="flo-input"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>
        {draftImage && (
          <div className="flo-form-row">
            <label>Preview</label>
            <img
              src={draftImage}
              alt="preview"
              style={{
                maxWidth: 320,
                maxHeight: 200,
                border: "1px solid var(--line)",
                borderRadius: 6,
              }}
            />
          </div>
        )}
        <div className="flo-form-row">
          <label>Dimensions</label>
          <div className="flo-row">
            <input
              className="flo-input flo-input-mono"
              type="number"
              value={draft.width}
              onChange={(e) => setDraft({ ...draft, width: parseInt(e.target.value, 10) || 1000 })}
              style={{ width: 100 }}
            />
            <span className="flo-mono flo-mono-dim">×</span>
            <input
              className="flo-input flo-input-mono"
              type="number"
              value={draft.height}
              onChange={(e) => setDraft({ ...draft, height: parseInt(e.target.value, 10) || 700 })}
              style={{ width: 100 }}
            />
          </div>
        </div>
        <div className="flo-row" style={{ marginTop: 14 }}>
          <button className="flo-btn" onClick={create} disabled={busy}>
            {busy ? "Adding…" : "Add layer"}
          </button>
          <span className="flo-mono flo-mono-dim">
            Empty image keeps the procedural background but lets you place pins on a named layer.
          </span>
        </div>
      </div>
    </>
  );
}
