"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFlorte } from "./ClientProviders";
import type { Role } from "./ClientProviders";

export function RequireRole({
  children,
  role,
}: {
  children: React.ReactNode;
  role?: Role; // undefined = any signed-in user
}) {
  const { session } = useFlorte();
  const router = useRouter();
  useEffect(() => {
    if (!session.role) {
      router.replace("/login");
    } else if (role && session.role !== role) {
      router.replace("/");
    }
  }, [session.role, role, router]);
  if (!session.role) return null;
  if (role && session.role !== role) return null;
  return <>{children}</>;
}
