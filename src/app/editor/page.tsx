"use client";

import { RequireRole } from "@/components/RequireRole";
import { EditorScreen } from "@/components/EditorScreen";

export default function NewEntryPage() {
  return (
    <RequireRole role="dm">
      <EditorScreen />
    </RequireRole>
  );
}
