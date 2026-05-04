"use client";

import { useState } from "react";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";

const THEMES = ["midnight", "obsidian", "parchment"] as const;

export default function AdminWorldPage() {
  const { world, setWorld } = useFlorte();
  const [name, setName] = useState(world.name);
  const [tagline, setTagline] = useState(world.tagline);
  const [era, setEra] = useState(world.era);
  const [theme, setTheme] = useState(world.theme);
  const [accent, setAccent] = useState(world.accent);
  const [showFog, setShowFog] = useState(world.showFog);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const save = async () => {
    const updated = await api<{
      name: string; tagline: string; era: string;
      theme: string; accent: string; showFog: boolean;
    }>("/api/world", {
      method: "PATCH",
      body: JSON.stringify({ name, tagline, era, theme, accent, showFog }),
    });
    setWorld({
      name: updated.name,
      tagline: updated.tagline,
      era: updated.era,
      theme: updated.theme,
      accent: updated.accent,
      showFog: updated.showFog,
    });
    setSavedAt(new Date().toLocaleTimeString());
  };

  return (
    <div className="flo-settings-section">
      <h2>World</h2>
      <div className="flo-form-row">
        <label>Name</label>
        <input className="flo-input" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="flo-form-row">
        <label>Tagline</label>
        <input className="flo-input" value={tagline} onChange={(e) => setTagline(e.target.value)} />
      </div>
      <div className="flo-form-row">
        <label>Era</label>
        <input className="flo-input" value={era} onChange={(e) => setEra(e.target.value)} />
      </div>
      <div className="flo-form-row">
        <label>Theme</label>
        <div className="flo-theme-row">
          {THEMES.map((t) => (
            <button
              key={t}
              type="button"
              className={"flo-theme-pill" + (theme === t ? " is-active" : "")}
              onClick={() => setTheme(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="flo-form-row">
        <label>Accent</label>
        <div className="flo-row">
          <input
            type="color"
            value={accent}
            onChange={(e) => setAccent(e.target.value)}
            style={{ width: 50, height: 36, border: "1px solid var(--line)", borderRadius: 6, background: "transparent" }}
          />
          <input
            className="flo-input flo-input-mono"
            value={accent}
            onChange={(e) => setAccent(e.target.value)}
            style={{ width: 120 }}
          />
        </div>
      </div>
      <div className="flo-form-row">
        <label>Map fog</label>
        <label className="flo-pill-toggle">
          <input
            type="checkbox"
            checked={showFog}
            onChange={(e) => setShowFog(e.target.checked)}
          />
          show fog of war by default
        </label>
      </div>
      <div className="flo-row" style={{ marginTop: 14 }}>
        <button className="flo-btn" onClick={save}>Save world</button>
        {savedAt && <span className="flo-mono flo-mono-dim">saved at {savedAt}</span>}
      </div>
    </div>
  );
}
