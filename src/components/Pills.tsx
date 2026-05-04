"use client";

import { KINDS, isKind } from "@/lib/kinds";

export function KindPill({ kind, small }: { kind: string; small?: boolean }) {
  if (!isKind(kind)) return null;
  const k = KINDS[kind];
  return (
    <span
      className={"flo-kind" + (small ? " is-small" : "")}
      style={{ ["--k-color" as string]: k.color } as React.CSSProperties}
    >
      <span className="flo-kind-glyph">{k.glyph}</span>
      <span className="flo-kind-label">{k.label}</span>
    </span>
  );
}

export function VisibilityBadge({ isPublic }: { isPublic: boolean }) {
  return (
    <span className={"flo-vis " + (isPublic ? "is-public" : "is-secret")}>
      <span className="flo-vis-dot" />
      {isPublic ? "Players can see" : "DM only"}
    </span>
  );
}
