"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { RequireRole } from "@/components/RequireRole";
import { KindPill, VisibilityBadge } from "@/components/Pills";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";
import { KIND_ORDER, KINDS, type KindId, isKind } from "@/lib/kinds";
import type { EntryDTO } from "@/lib/serialize";

type Pin = {
  id: string;
  x: number;
  y: number;
  label: string;
  kind: string;
  entrySlug: string | null;
  layerId: string | null;
};

type LayerSummary = {
  id: string;
  name: string;
  width: number;
  height: number;
  isDefault: boolean;
  order: number;
};

type LayerFull = LayerSummary & { imageData: string };

const PROCEDURAL_LAYER: LayerFull = {
  id: "__procedural__",
  name: "Procedural",
  width: 1000,
  height: 700,
  isDefault: true,
  order: 0,
  imageData: "",
};

export default function Page() {
  return (
    <RequireRole>
      <MapScreen />
    </RequireRole>
  );
}

function MapScreen() {
  const { world, session } = useFlorte();
  const [layers, setLayers] = useState<LayerSummary[]>([]);
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null);
  const [activeLayer, setActiveLayer] = useState<LayerFull | null>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [showFog, setShowFog] = useState(world.showFog);
  const [adding, setAdding] = useState(false);
  const [editPins, setEditPins] = useState(false);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [draftKind, setDraftKind] = useState<KindId>("location");
  const [draftSlug, setDraftSlug] = useState<string>("");
  const [entries, setEntries] = useState<EntryDTO[]>([]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Pan & zoom state
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const panRef = useRef<{ active: boolean; sx: number; sy: number; tx: number; ty: number; moved: boolean }>({
    active: false, sx: 0, sy: 0, tx: 0, ty: 0, moved: false,
  });

  // Pin drag state (DM, edit-pins mode)
  const dragRef = useRef<{ id: string | null; moved: boolean }>({ id: null, moved: false });

  // Bootstrap
  useEffect(() => {
    (async () => {
      const ls = await api<LayerSummary[]>("/api/layers");
      setLayers(ls);
      const def = ls.find((l) => l.isDefault) ?? ls[0];
      setActiveLayerId(def?.id ?? null);
    })();
    api<EntryDTO[]>("/api/entries").then(setEntries).catch(() => {});
  }, []);

  // Load full layer (with imageData) when active changes
  useEffect(() => {
    if (!activeLayerId) {
      setActiveLayer(PROCEDURAL_LAYER);
      return;
    }
    api<LayerFull>(`/api/layers/${activeLayerId}`).then(setActiveLayer).catch(() => {
      setActiveLayer(PROCEDURAL_LAYER);
    });
  }, [activeLayerId]);

  // Reload pins when layer changes
  useEffect(() => {
    if (activeLayerId === null) {
      api<Pin[]>("/api/pins?layerId=null").then(setPins);
    } else {
      api<Pin[]>(`/api/pins?layerId=${encodeURIComponent(activeLayerId)}`).then(setPins);
    }
  }, [activeLayerId]);

  useEffect(() => setShowFog(world.showFog), [world.showFog]);

  const reloadPins = async () => {
    const url = activeLayerId === null
      ? "/api/pins?layerId=null"
      : `/api/pins?layerId=${encodeURIComponent(activeLayerId)}`;
    setPins(await api<Pin[]>(url));
  };

  // ── Pan/zoom ────────────────────────────────────────────────────────────
  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    // World-space point under cursor
    const wx = (mx - tx) / scale;
    const wy = (my - ty) / scale;
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    const next = clamp(scale * factor, 0.4, 6);
    // Keep cursor anchored
    setTx(mx - wx * next);
    setTy(my - wy * next);
    setScale(next);
  };

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't pan if clicking on a pin in DM mode (handled by pin's own listener)
    const target = e.target as HTMLElement;
    if (target.closest(".flo-pin")) return;
    panRef.current = { active: true, sx: e.clientX, sy: e.clientY, tx, ty, moved: false };
    canvasRef.current?.classList.add("is-grabbing");
  };
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const p = panRef.current;
    if (!p.active) return;
    const dx = e.clientX - p.sx;
    const dy = e.clientY - p.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) p.moved = true;
    setTx(p.tx + dx);
    setTy(p.ty + dy);
  };
  const onMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    const wasMoved = panRef.current.moved;
    panRef.current.active = false;
    canvasRef.current?.classList.remove("is-grabbing");

    // If we're in pin-add mode and didn't drag, drop a pin at click point.
    if (adding && !wasMoved) {
      const rect = canvasRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const wx = (mx - tx) / scale;
      const wy = (my - ty) / scale;
      const w = canvasRef.current!.clientWidth;
      const h = canvasRef.current!.clientHeight;
      const x = clamp(wx / w, 0, 1);
      const y = clamp(wy / h, 0, 1);
      setDraft({ x, y });
    }
  };

  const onMouseLeave = () => {
    panRef.current.active = false;
    canvasRef.current?.classList.remove("is-grabbing");
  };

  const resetView = () => {
    setScale(1);
    setTx(0);
    setTy(0);
  };

  // ── Pin drag (DM, editPins mode) ────────────────────────────────────────
  const onPinPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    pin: Pin
  ) => {
    if (!editPins) return;
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = { id: pin.id, moved: false };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPinPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    pin: Pin
  ) => {
    if (dragRef.current.id !== pin.id) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wx = (mx - tx) / scale;
    const wy = (my - ty) / scale;
    const w = canvasRef.current!.clientWidth;
    const h = canvasRef.current!.clientHeight;
    const nx = clamp(wx / w, 0, 1);
    const ny = clamp(wy / h, 0, 1);
    if (Math.abs(nx - pin.x) + Math.abs(ny - pin.y) > 0.001) {
      dragRef.current.moved = true;
      setPins((arr) => arr.map((p) => (p.id === pin.id ? { ...p, x: nx, y: ny } : p)));
    }
  };
  const onPinPointerUp = async (
    e: React.PointerEvent<HTMLButtonElement>,
    pin: Pin
  ) => {
    if (dragRef.current.id !== pin.id) return;
    const moved = dragRef.current.moved;
    dragRef.current = { id: null, moved: false };
    if (moved) {
      const cur = pins.find((p) => p.id === pin.id) ?? pin;
      await api(`/api/pins/${pin.id}`, {
        method: "PATCH",
        body: JSON.stringify({ x: cur.x, y: cur.y }),
      });
    } else {
      setActive(pin.id);
    }
  };

  const savePin = async () => {
    if (!draft) return;
    const label = draftLabel.trim();
    if (!label) return;
    await api("/api/pins", {
      method: "POST",
      body: JSON.stringify({
        x: draft.x,
        y: draft.y,
        label,
        kind: draftKind,
        entrySlug: draftSlug || null,
        layerId: activeLayerId ?? null,
      }),
    });
    setDraft(null);
    setDraftLabel("");
    setDraftSlug("");
    setAdding(false);
    await reloadPins();
  };

  const removePin = async (id: string) => {
    if (!confirm("Remove this pin?")) return;
    await api(`/api/pins/${id}`, { method: "DELETE" });
    setActive(null);
    await reloadPins();
  };

  const moveToLayer = async (id: string, layerId: string | null) => {
    await api(`/api/pins/${id}`, { method: "PATCH", body: JSON.stringify({ layerId }) });
    await reloadPins();
  };

  const activePin = pins.find((p) => p.id === active);
  const layerWidth = activeLayer?.width ?? 1000;
  const layerHeight = activeLayer?.height ?? 700;

  // Build layer tabs (procedural always available)
  const layerTabs = useMemo(() => {
    const arr: { id: string | null; name: string }[] = [
      { id: null, name: "Procedural" },
    ];
    for (const l of layers) arr.push({ id: l.id, name: l.name });
    return arr;
  }, [layers]);

  return (
    <div className="flo-screen flo-map">
      <div className="flo-map-controls">
        <div className="flo-map-layers">
          <span className="flo-mono flo-mono-dim">
            {pins.length} pin{pins.length === 1 ? "" : "s"}
          </span>
          <span className="flo-mono flo-mono-dim">·</span>
          <span className="flo-mono flo-mono-dim">
            zoom {scale.toFixed(2)}×
          </span>
        </div>
        <div className="flo-map-toggles">
          {session.role === "dm" && (
            <>
              <button
                className={"flo-chip" + (adding ? " is-active" : "")}
                onClick={() => {
                  setAdding((a) => !a);
                  setEditPins(false);
                  setDraft(null);
                }}
              >
                <span className="flo-glyph">+</span> {adding ? "Cancel" : "Drop pin"}
              </button>
              <button
                className={"flo-chip" + (editPins ? " is-active" : "")}
                onClick={() => {
                  setEditPins((e) => !e);
                  setAdding(false);
                }}
                title="Drag pins to reposition them"
              >
                <span className="flo-glyph">✎</span> Move pins
              </button>
              <Link href="/admin/maps" className="flo-chip">
                <span className="flo-glyph">▤</span> Layers…
              </Link>
            </>
          )}
          <button
            className={"flo-chip" + (showFog ? " is-active" : "")}
            onClick={() => setShowFog(!showFog)}
          >
            <span className="flo-glyph">☁</span> Fog of war
          </button>
        </div>
      </div>

      <div
        ref={canvasRef}
        className={
          "flo-map-canvas" +
          (adding ? " is-pinning" : "") +
          (editPins ? "" : "")
        }
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseLeave}
      >
        <div
          ref={stageRef}
          className="flo-map-stage"
          style={{
            transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
          }}
        >
          {activeLayer && activeLayer.imageData ? (
            <img
              src={activeLayer.imageData}
              alt={activeLayer.name}
              className="flo-map-img"
              draggable={false}
              style={{
                width: "100%",
                height: "100%",
                aspectRatio: `${layerWidth} / ${layerHeight}`,
              }}
            />
          ) : (
            <ProceduralBg />
          )}

          {showFog && (
            <div className="flo-map-fog" style={{ position: "absolute", inset: 0 }}>
              <div className="flo-fog-blob" style={{ left: "65%", top: "70%", width: "30%", height: "35%" }} />
              <div className="flo-fog-blob" style={{ left: "5%", top: "5%", width: "20%", height: "25%" }} />
            </div>
          )}

          {pins.map((p) => {
            const k = isKind(p.kind) ? KINDS[p.kind] : KINDS.location;
            const isA = active === p.id;
            return (
              <button
                key={p.id}
                className={
                  "flo-pin" +
                  (isA ? " is-active" : "") +
                  (dragRef.current.id === p.id ? " is-dragging" : "")
                }
                style={{
                  left: `${p.x * 100}%`,
                  top: `${p.y * 100}%`,
                  ["--k-color" as string]: k.color,
                } as React.CSSProperties}
                onPointerDown={(e) => onPinPointerDown(e, p)}
                onPointerMove={(e) => onPinPointerMove(e, p)}
                onPointerUp={(e) => onPinPointerUp(e, p)}
                onClick={(e) => {
                  if (editPins) return;
                  e.stopPropagation();
                  setActive(p.id);
                }}
              >
                <span className="flo-pin-dot" />
                <span className="flo-pin-pulse" />
                <span className="flo-pin-label" style={{ transform: `scale(${1 / scale})`, transformOrigin: "left center" }}>
                  {p.label}
                </span>
              </button>
            );
          })}

          {draft && (
            <div
              className="flo-pin is-active"
              style={{
                left: `${draft.x * 100}%`,
                top: `${draft.y * 100}%`,
                ["--k-color" as string]: KINDS[draftKind].color,
                pointerEvents: "none",
              } as React.CSSProperties}
            >
              <span className="flo-pin-dot" />
              <span className="flo-pin-pulse" />
            </div>
          )}
        </div>

        {/* Layer switcher (top-left) */}
        <div className="flo-map-layerbar">
          {layerTabs.map((t) => (
            <button
              key={t.id ?? "__procedural__"}
              className={"flo-chip" + (activeLayerId === t.id ? " is-active" : "")}
              onClick={() => {
                setActiveLayerId(t.id);
                setActive(null);
                setDraft(null);
                resetView();
              }}
            >
              {t.name}
            </button>
          ))}
        </div>

        {/* Zoom controls (bottom-left) */}
        <div className="flo-map-zoombar">
          <button className="flo-chip" onClick={() => setScale((s) => clamp(s * 1.2, 0.4, 6))}>+</button>
          <button className="flo-chip" onClick={() => setScale((s) => clamp(s / 1.2, 0.4, 6))}>−</button>
          <button className="flo-chip" onClick={resetView}>reset</button>
        </div>

        {activePin && !editPins && (
          <div className="flo-map-card" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
            <div className="flo-map-card-head">
              <KindPill kind={activePin.kind} small />
              {activePin.entrySlug ? (
                <VisibilityBadge isPublic={true} />
              ) : (
                <span className="flo-mono flo-mono-dim">unlinked</span>
              )}
            </div>
            <h3 className="flo-map-card-title">{activePin.label}</h3>
            <div className="flo-map-card-coords flo-mono">
              x {activePin.x.toFixed(3)} · y {activePin.y.toFixed(3)}
            </div>
            <div className="flo-map-card-actions">
              {activePin.entrySlug && (
                <Link href={`/article/${activePin.entrySlug}`} className="flo-btn">
                  Open inscription ›
                </Link>
              )}
              {session.role === "dm" && (
                <>
                  <select
                    className="flo-select"
                    value={activePin.layerId ?? ""}
                    onChange={(e) =>
                      moveToLayer(activePin.id, e.target.value || null)
                    }
                  >
                    <option value="">(procedural)</option>
                    {layers.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                  <button
                    className="flo-btn flo-btn-ghost flo-btn-danger"
                    onClick={() => removePin(activePin.id)}
                  >
                    Remove pin
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {draft && (
          <div className="flo-map-card" style={{ top: "auto", bottom: 18 }}
               onMouseDown={(e) => e.stopPropagation()}
               onClick={(e) => e.stopPropagation()}>
            <div className="flo-map-card-head">
              <span className="flo-mono flo-mono-dim">New pin</span>
            </div>
            <input
              className="flo-input"
              placeholder="Label (e.g. Umbervale)"
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              autoFocus
            />
            <div style={{ display: "flex", gap: 8, margin: "10px 0" }}>
              <select
                className="flo-select"
                value={draftKind}
                onChange={(e) => setDraftKind(e.target.value as KindId)}
              >
                {KIND_ORDER.map((k) => (
                  <option key={k} value={k}>
                    {KINDS[k].label}
                  </option>
                ))}
              </select>
              <select
                className="flo-select"
                value={draftSlug}
                onChange={(e) => setDraftSlug(e.target.value)}
                style={{ flex: 1 }}
              >
                <option value="">— link to entry (optional) —</option>
                {entries.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flo-map-card-actions">
              <button className="flo-btn" onClick={savePin}>
                Save pin
              </button>
              <button
                className="flo-btn flo-btn-ghost"
                onClick={() => {
                  setDraft(null);
                  setDraftLabel("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="flo-map-legend">
          <div className="flo-mono flo-mono-dim">Legend</div>
          {(["location", "faction", "npc", "lore"] as const).map((k) => (
            <div key={k} className="flo-legend-row">
              <span className="flo-legend-dot" style={{ background: KINDS[k].color }} />
              <span>{KINDS[k].label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function ProceduralBg() {
  return (
    <svg
      viewBox="0 0 1000 700"
      preserveAspectRatio="xMidYMid slice"
      className="flo-map-svg"
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(217,180,106,.08)" strokeWidth=".5" />
        </pattern>
        <radialGradient id="vignette" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,.55)" />
        </radialGradient>
        <radialGradient id="land" cx="40%" cy="45%" r="50%">
          <stop offset="0%" stopColor="rgba(40,38,72,.7)" />
          <stop offset="100%" stopColor="rgba(20,18,42,.95)" />
        </radialGradient>
      </defs>
      <rect width="1000" height="700" fill="url(#land)" />
      <rect width="1000" height="700" fill="url(#grid)" />
      <polygon
        points="120,180 260,90 460,140 620,80 820,140 920,260 880,460 740,560 540,620 320,560 180,460 100,320"
        fill="rgba(72,86,140,.18)" stroke="rgba(217,180,106,.25)" strokeWidth="1"
      />
      <polygon
        points="280,520 360,480 520,520 600,580 540,640 380,620"
        fill="rgba(72,86,140,.10)" stroke="rgba(217,180,106,.18)" strokeWidth=".7"
      />
      <g transform="translate(900,560)" opacity=".55">
        <circle r="36" fill="none" stroke="rgba(217,180,106,.5)" strokeWidth=".6" />
        <circle r="22" fill="none" stroke="rgba(217,180,106,.3)" strokeWidth=".4" />
        <line x1="0" y1="-36" x2="0" y2="36" stroke="rgba(217,180,106,.5)" strokeWidth=".5" />
        <line x1="-36" y1="0" x2="36" y2="0" stroke="rgba(217,180,106,.5)" strokeWidth=".5" />
        <text textAnchor="middle" y="-42" fill="rgba(217,180,106,.7)" fontSize="9" fontFamily="serif">N</text>
      </g>
      <rect width="1000" height="700" fill="url(#vignette)" />
    </svg>
  );
}
