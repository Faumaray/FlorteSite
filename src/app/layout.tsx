import type { Metadata } from "next";
import "@/styles/globals.css";
import { getOrCreateWorld } from "@/lib/world";
import { getSession } from "@/lib/session";
import { ClientProviders } from "@/components/ClientProviders";
import { RootBody } from "@/components/RootBody";

export const metadata: Metadata = {
  title: "Codex of Florthoritania",
  description: "An archive for tabletop worlds — store, link, and reveal.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const world = await getOrCreateWorld();
  const session = await getSession();

  return (
    <html lang="en" data-theme={world.theme}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=Spectral:ital,wght@0,300;0,400;0,500;0,600;1,400;1,500&family=JetBrains+Mono:wght@400;500&display=swap"
        />
        <style>{`:root{--brass:${world.accent};}`}</style>
      </head>
      <body>
        <ClientProviders
          initialWorld={{
            name: world.name,
            tagline: world.tagline,
            era: world.era,
            theme: world.theme,
            accent: world.accent,
            showFog: world.showFog,
          }}
          initialSession={{
            userId: session.userId ?? null,
            username: session.username ?? null,
            role: session.role ?? null,
          }}
        >
          <RootBody>{children}</RootBody>
        </ClientProviders>
      </body>
    </html>
  );
}
