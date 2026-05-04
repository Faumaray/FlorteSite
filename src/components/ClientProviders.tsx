"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DICTS,
  detectLang,
  setLangCookie,
  type Dict,
  type Lang,
} from "@/lib/i18n";

export type Role = "dm" | "player";

export type WorldState = {
  name: string;
  tagline: string;
  era: string;
  theme: string;
  accent: string;
  showFog: boolean;
};

export type SessionState = {
  userId: string | null;
  username: string | null;
  role: Role | null;
};

type Ctx = {
  world: WorldState;
  setWorld: (w: WorldState) => void;
  session: SessionState;
  setSession: (s: SessionState) => void;
  refresh: () => Promise<void>;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: keyof Dict) => string;
};

const FlorteCtx = createContext<Ctx | null>(null);

export function useFlorte() {
  const v = useContext(FlorteCtx);
  if (!v) throw new Error("useFlorte must be used within ClientProviders");
  return v;
}

export function ClientProviders({
  children,
  initialWorld,
  initialSession,
}: {
  children: ReactNode;
  initialWorld: WorldState;
  initialSession: SessionState;
}) {
  const [world, setWorld] = useState<WorldState>(initialWorld);
  const [session, setSession] = useState<SessionState>(initialSession);
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    setLangState(detectLang());
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    setLangCookie(l);
  }, []);

  const t = useCallback(
    (key: keyof Dict): string => DICTS[lang][key] as string,
    [lang]
  );

  // Apply theme + accent to <html> on change
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", world.theme);
    root.style.setProperty("--brass", world.accent);
    root.style.setProperty(
      "--brass-bright",
      world.accent.toLowerCase() === "#d9b46a" ? "#f0cf85" : world.accent
    );
  }, [world.theme, world.accent]);

  const refresh = async () => {
    const [me, w] = await Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/world").then((r) => r.json()),
    ]);
    setSession({
      userId: me.userId ?? null,
      username: me.username ?? null,
      role: me.role ?? null,
    });
    setWorld({
      name: w.name,
      tagline: w.tagline,
      era: w.era,
      theme: w.theme,
      accent: w.accent,
      showFog: w.showFog,
    });
  };

  const value = useMemo(
    () => ({ world, setWorld, session, setSession, refresh, lang, setLang, t }),
    [world, session, lang, setLang, t]
  );

  return <FlorteCtx.Provider value={value}>{children}</FlorteCtx.Provider>;
}
