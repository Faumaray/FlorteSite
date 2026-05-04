"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useFlorte } from "./ClientProviders";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { session } = useFlorte();
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();

  // Keyboard: "/" focuses search by routing to /search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const t = e.target as HTMLElement | null;
      if (!t) return;
      if (
        t.tagName === "INPUT" ||
        t.tagName === "TEXTAREA" ||
        t.isContentEditable
      )
        return;
      e.preventDefault();
      router.push("/search");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [router]);

  if (!session.role) {
    return <>{children}</>;
  }

  return (
    <div className={"flo-app" + (collapsed ? " is-collapsed" : "")}>
      <Sidebar collapsed={collapsed} />
      <div className="flo-main">
        <Topbar onToggleSidebar={() => setCollapsed((c) => !c)} />
        {children}
      </div>
    </div>
  );
}
