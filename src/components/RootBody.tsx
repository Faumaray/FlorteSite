"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "./AppShell";

const PUBLIC_PATHS = ["/login", "/setup"];

export function RootBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  if (isPublic) return <>{children}</>;
  return <AppShell>{children}</AppShell>;
}
