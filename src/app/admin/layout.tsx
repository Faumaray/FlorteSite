"use client";

import { RequireRole } from "@/components/RequireRole";
import { AdminTabs } from "@/components/AdminTabs";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireRole role="dm">
      <div className="flo-screen">
        <AdminTabs />
        {children}
      </div>
    </RequireRole>
  );
}
