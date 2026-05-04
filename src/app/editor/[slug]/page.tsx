"use client";

import { use, useEffect, useState } from "react";
import { RequireRole } from "@/components/RequireRole";
import { EditorScreen } from "@/components/EditorScreen";
import { api } from "@/lib/client";
import type { EntryDTO } from "@/lib/serialize";

export default function EditEntryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [entry, setEntry] = useState<EntryDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ entry: EntryDTO }>(`/api/entries/${encodeURIComponent(slug)}`)
      .then((r) => setEntry(r.entry))
      .catch((e) => setError(e.message));
  }, [slug]);

  return (
    <RequireRole role="dm">
      {error ? (
        <div className="flo-screen">
          <div className="flo-empty-card">{error}</div>
        </div>
      ) : entry ? (
        <EditorScreen existing={entry} />
      ) : (
        <div className="flo-screen" />
      )}
    </RequireRole>
  );
}
