"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RequireRole } from "@/components/RequireRole";
import { KindPill, VisibilityBadge } from "@/components/Pills";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";
import type { EntryDTO } from "@/lib/serialize";
import { KINDS, isKind } from "@/lib/kinds";

type Backlink = { slug: string; title: string; kind: string };
type ApiResp = { entry: EntryDTO; backlinks: Backlink[] };

export default function Page({ params }: { params: { slug: string } }) {
  return (
    <RequireRole>
      <ArticleScreen slug={params.slug} />
    </RequireRole>
  );
}

type Campaign = { id: string; name: string };
type RevealRecord = { id: string; campaignId: string; campaign: Campaign };

function RevealPanel({ entryId }: { entryId: string }) {
  const { t } = useFlorte();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [reveals, setReveals] = useState<RevealRecord[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([
      fetch("/api/campaigns").then((r) => r.json()),
      fetch(`/api/reveals?entryId=${entryId}`).then((r) => r.json()),
    ]).then(([c, r]) => {
      setCampaigns(Array.isArray(c) ? c : []);
      setReveals(Array.isArray(r) ? r : []);
    });
  }, [open, entryId]);

  const isRevealed = (campaignId: string) =>
    reveals.some((r) => r.campaignId === campaignId);

  const toggle = async (campaignId: string) => {
    const revealed = isRevealed(campaignId);
    await fetch("/api/reveals", {
      method: revealed ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId, campaignId }),
    });
    const r = await fetch(`/api/reveals?entryId=${entryId}`).then((res) =>
      res.json()
    );
    setReveals(Array.isArray(r) ? r : []);
  };

  if (campaigns.length === 0 && !open) return null;

  return (
    <div style={{ position: "relative" }}>
      <button
        className="flo-btn flo-btn-ghost"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="flo-glyph">◈</span> Campaigns
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            zIndex: 30,
            marginTop: 4,
            background: "var(--bg-2)",
            border: "1px solid var(--line-2)",
            borderRadius: "var(--radius-sm)",
            padding: "10px 14px",
            minWidth: 200,
            boxShadow: "0 8px 24px rgba(0,0,0,.5)",
          }}
        >
          {campaigns.length === 0 ? (
            <div style={{ fontSize: 13, color: "var(--ink-3)", fontStyle: "italic" }}>
              {t("campaign_no_campaigns")}
            </div>
          ) : (
            campaigns.map((c) => (
              <label
                key={c.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 13,
                  cursor: "pointer",
                  padding: "4px 0",
                }}
              >
                <input
                  type="checkbox"
                  checked={isRevealed(c.id)}
                  onChange={() => toggle(c.id)}
                  style={{ accentColor: "var(--brass)" }}
                />
                {c.name}
              </label>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ArticleScreen({ slug }: { slug: string }) {
  const router = useRouter();
  const { session } = useFlorte();
  const [data, setData] = useState<ApiResp | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setError(null);
    api<ApiResp>(`/api/entries/${encodeURIComponent(slug)}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [slug]);

  if (error)
    return (
      <div className="flo-screen">
        <div className="flo-empty-card">
          {error}.{" "}
          <Link href="/search" className="flo-link">
            Back to search →
          </Link>
        </div>
      </div>
    );
  if (!data) return <div className="flo-screen" />;
  const { entry, backlinks } = data;

  const onDelete = async () => {
    if (!confirm(`Delete "${entry.title}"? This cannot be undone.`)) return;
    await api(`/api/entries/${entry.slug}`, { method: "DELETE" });
    router.push("/search");
  };

  return (
    <div className="flo-screen flo-article">
      <div className="flo-article-head">
        <div className="flo-article-meta">
          <KindPill kind={entry.kind} />
          <VisibilityBadge isPublic={entry.isPublic} />
          {entry.tags.map((t) => (
            <span key={t} className="flo-tag-sm">
              #{t}
            </span>
          ))}
        </div>
        <h1 className="flo-article-title">{entry.title}</h1>
        {entry.subtitle && <p className="flo-article-sub">{entry.subtitle}</p>}
        {session.role === "dm" && (
          <div className="flo-article-actions">
            <Link href={`/editor/${entry.slug}`} className="flo-btn flo-btn-ghost">
              <span className="flo-glyph">✎</span> Edit
            </Link>
            <button
              className="flo-btn flo-btn-ghost"
              onClick={async () => {
                await api(`/api/entries/${entry.slug}`, {
                  method: "PATCH",
                  body: JSON.stringify({ isPublic: !entry.isPublic }),
                });
                const r = await api<ApiResp>(`/api/entries/${entry.slug}`);
                setData(r);
              }}
            >
              <span className="flo-glyph">⤴</span>{" "}
              {entry.isPublic ? "Hide from players" : "Reveal to players"}
            </button>
            <RevealPanel entryId={entry.id} />
            <button className="flo-btn flo-btn-ghost flo-btn-danger" onClick={onDelete}>
              <span className="flo-glyph">⊖</span> Delete
            </button>
          </div>
        )}
      </div>

      <div className="flo-article-grid">
        <div className="flo-article-main">
          {entry.summary && (
            <div className="flo-article-summary">
              <span className="flo-pull-quote">“</span>
              {entry.summary}
            </div>
          )}
          <RenderBody body={entry.body} canSeeSecrets={session.role === "dm"} />
          {backlinks.length > 0 && (
            <section className="flo-backlinks">
              <h3>Mentioned in</h3>
              <ul>
                {backlinks.map((b) => (
                  <li key={b.slug}>
                    <Link href={`/article/${b.slug}`} className="flo-backlink">
                      <KindPill kind={b.kind} small />
                      <span>{b.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="flo-article-side">
          {Object.keys(entry.fields).length > 0 && (
            <div className="flo-infobox">
              <div className="flo-infobox-portrait">
                <div className="flo-portrait-placeholder">
                  <div className="flo-portrait-glyph">
                    {isKind(entry.kind) ? KINDS[entry.kind].glyph : "❖"}
                  </div>
                  <div className="flo-portrait-label">infobox</div>
                </div>
              </div>
              <dl className="flo-infobox-fields">
                {Object.entries(entry.fields).map(([k, v]) => (
                  <Row key={k} k={k} v={String(v)} />
                ))}
              </dl>
            </div>
          )}

          <LocalGraph slug={slug} backlinks={backlinks} centerTitle={entry.title} centerKind={entry.kind} />
        </aside>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </>
  );
}

function RenderBody({ body, canSeeSecrets }: { body: string; canSeeSecrets: boolean }) {
  const blocks = useMemo(() => parseBody(body), [body]);
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === "h") return <h2 key={i} className="flo-article-h">{b.text}</h2>;
        if (b.type === "quote")
          return (
            <blockquote key={i} className="flo-article-quote">
              <div>{b.text}</div>
              {b.attrib && <cite>{b.attrib}</cite>}
            </blockquote>
          );
        if (b.type === "p") {
          if (b.secret && !canSeeSecrets) return null;
          return (
            <p key={i} className={"flo-article-p" + (b.secret ? " is-secret" : "")}>
              {b.secret && <span className="flo-secret-mark">DM</span>}
              {renderInline(b.text)}
            </p>
          );
        }
        return null;
      })}
    </>
  );
}

type Block =
  | { type: "h"; text: string }
  | { type: "p"; text: string; secret?: boolean }
  | { type: "quote"; text: string; attrib?: string };

function parseBody(body: string): Block[] {
  if (!body.trim()) return [];
  const out: Block[] = [];
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*##\s+/.test(line)) {
      out.push({ type: "h", text: line.replace(/^\s*##\s+/, "").trim() });
      i++;
    } else if (/^\s*>\s/.test(line)) {
      // blockquote: consume contiguous > lines
      const buf: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      const all = buf.join("\n").trim();
      const attribMatch = all.match(/\s*[—-]\s*(.+)$/m);
      let text = all;
      let attrib: string | undefined;
      if (attribMatch) {
        attrib = attribMatch[0].trim();
        text = all.slice(0, attribMatch.index).trim();
      }
      out.push({ type: "quote", text, attrib });
    } else if (/^\s*::secret\s*$/.test(line)) {
      // ::secret block (until ::end)
      i++;
      const buf: string[] = [];
      while (i < lines.length && !/^\s*::end\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const text = buf.join("\n").trim();
      if (text) out.push({ type: "p", text, secret: true });
    } else if (line.trim() === "") {
      i++;
    } else {
      // paragraph: collect until blank line
      const buf: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^\s*##\s+/.test(lines[i]) &&
        !/^\s*>\s/.test(lines[i]) &&
        !/^\s*::secret\s*$/.test(lines[i])
      ) {
        buf.push(lines[i]);
        i++;
      }
      out.push({ type: "p", text: buf.join(" ") });
    }
  }
  return out;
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

function LocalGraph({
  slug,
  backlinks,
  centerTitle,
  centerKind,
}: {
  slug: string;
  backlinks: Backlink[];
  centerTitle: string;
  centerKind: string;
}) {
  const router = useRouter();
  const links = backlinks.slice(0, 6);
  const cx = 130, cy = 110, R = 78;
  return (
    <div className="flo-graph">
      <div className="flo-graph-head">
        <h3>Local graph</h3>
        <span className="flo-mono">{links.length + 1} nodes</span>
      </div>
      <svg viewBox="0 0 260 220" className="flo-graph-svg">
        <defs>
          <radialGradient id={`rg-${slug}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(217,180,106,.35)" />
            <stop offset="100%" stopColor="rgba(217,180,106,0)" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r="92" fill={`url(#rg-${slug})`} />
        {links.map((l, i) => {
          const a = (i / Math.max(1, links.length)) * Math.PI * 2 - Math.PI / 2;
          const x = cx + R * Math.cos(a);
          const y = cy + R * Math.sin(a);
          const color = isKind(l.kind) ? KINDS[l.kind].color : "#aaa";
          return (
            <g
              key={l.slug}
              className="flo-graph-node"
              onClick={() => router.push(`/article/${l.slug}`)}
            >
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(217,180,106,.35)" strokeWidth=".6" />
              <circle cx={x} cy={y} r="6" fill={color} opacity=".85" />
              <text x={x} y={y + 18} textAnchor="middle" className="flo-graph-text">
                {l.title.split(/\s+/)[0]}
              </text>
            </g>
          );
        })}
        <circle
          cx={cx}
          cy={cy}
          r="10"
          fill={isKind(centerKind) ? KINDS[centerKind].color : "#f4e6c2"}
        />
        <circle
          cx={cx}
          cy={cy}
          r="14"
          fill="none"
          stroke="rgba(244,230,194,.5)"
          strokeWidth=".5"
        />
        <text x={cx} y={cy + 28} textAnchor="middle" className="flo-graph-text is-center">
          {centerTitle.split(/\s+/)[0]}
        </text>
      </svg>
    </div>
  );
}
