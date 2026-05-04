"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Spec = {
  info: { title: string; version: string; description?: string };
  paths: Record<string, Record<string, { tags?: string[]; summary?: string }>>;
};

export default function ApiInfoPage() {
  const [spec, setSpec] = useState<Spec | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/openapi.json")
      .then((r) => r.json())
      .then(setSpec)
      .catch((e) => setError(String(e)));
  }, []);

  if (error)
    return <div className="flo-settings-section"><div className="flo-error">{error}</div></div>;
  if (!spec) return <div className="flo-settings-section">Loading…</div>;

  const grouped: Record<string, { method: string; path: string; summary?: string }[]> = {};
  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(methods)) {
      const tag = op.tags?.[0] ?? "other";
      grouped[tag] ||= [];
      grouped[tag].push({ method: method.toUpperCase(), path, summary: op.summary });
    }
  }

  return (
    <>
      <div className="flo-settings-section">
        <h2>{spec.info.title}</h2>
        {spec.info.description && (
          <p className="flo-mono flo-mono-dim">{spec.info.description}</p>
        )}
        <div className="flo-row" style={{ marginTop: 12 }}>
          <Link href="/api-docs" className="flo-btn">Open Swagger UI →</Link>
          <a className="flo-btn flo-btn-ghost" href="/api/openapi.json" target="_blank" rel="noreferrer">
            Download openapi.json
          </a>
          <span className="flo-mono flo-mono-dim">v{spec.info.version}</span>
        </div>
      </div>

      {Object.entries(grouped)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([tag, ops]) => (
          <div key={tag} className="flo-settings-section">
            <h2>{tag}</h2>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {ops.map((o, i) => (
                <li
                  key={i}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "70px 1fr",
                    gap: 12,
                    padding: "6px 0",
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <span
                    className="flo-mono"
                    style={{
                      padding: "2px 6px",
                      fontSize: 10,
                      borderRadius: 4,
                      background: methodBg(o.method),
                      color: "#1a1430",
                      fontWeight: 500,
                      textAlign: "center",
                      alignSelf: "start",
                    }}
                  >
                    {o.method}
                  </span>
                  <div>
                    <code className="flo-mono">{o.path}</code>
                    {o.summary && (
                      <div className="flo-mono flo-mono-dim" style={{ marginTop: 2 }}>
                        {o.summary}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
    </>
  );
}

function methodBg(m: string) {
  switch (m) {
    case "GET": return "#9ad6b8";
    case "POST": return "#d9b46a";
    case "PATCH": return "#e09a6b";
    case "DELETE": return "#d68a8a";
    default: return "#b9b3d6";
  }
}
