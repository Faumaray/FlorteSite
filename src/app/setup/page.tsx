"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFlorte } from "@/components/ClientProviders";

export default function SetupPage() {
  const router = useRouter();
  const { refresh } = useFlorte();
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [worldName, setWorldName] = useState("");
  const [tagline, setTagline] = useState("");
  const [era, setEra] = useState("");
  const [playerPassword, setPlayerPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/setup")
      .then((r) => r.json())
      .then((d) => {
        setNeedsSetup(!!d.needsSetup);
        if (!d.needsSetup) router.replace("/login");
      });
  }, [router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/auth/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        password,
        worldName,
        tagline,
        era,
        playerPassword,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Setup failed");
      return;
    }
    await refresh();
    router.push("/");
    router.refresh();
  };

  if (needsSetup === null) return <div className="flo-shell" />;
  if (needsSetup === false) return null;

  return (
    <div className="flo-shell">
      <form className="flo-auth-card" onSubmit={submit}>
        <h1>Begin a new Codex</h1>
        <p className="flo-auth-sub">
          Create your DM account and inscribe the first stones of your world.
        </p>
        {error && <div className="flo-error">{error}</div>}

        <div className="flo-auth-row">
          <label>DM username</label>
          <input
            className="flo-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div className="flo-auth-row">
          <label>DM password (6+ chars)</label>
          <input
            className="flo-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>

        <div className="flo-auth-row">
          <label>World name</label>
          <input
            className="flo-input"
            value={worldName}
            onChange={(e) => setWorldName(e.target.value)}
            placeholder="e.g. Florthoritania"
          />
        </div>

        <div className="flo-auth-row">
          <label>Tagline</label>
          <input
            className="flo-input"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="An archive of the sundered reaches"
          />
        </div>

        <div className="flo-auth-row">
          <label>Era label</label>
          <input
            className="flo-input"
            value={era}
            onChange={(e) => setEra(e.target.value)}
            placeholder="Year 1142 of the Sable Concord"
          />
        </div>

        <div className="flo-auth-row">
          <label>Player portal password (optional)</label>
          <input
            className="flo-input"
            type="password"
            value={playerPassword}
            onChange={(e) => setPlayerPassword(e.target.value)}
            placeholder="Shared with your party"
          />
        </div>

        <div className="flo-auth-actions">
          <button className="flo-btn" disabled={busy} type="submit">
            {busy ? "Inscribing…" : "Open the Codex"}
          </button>
        </div>
      </form>
    </div>
  );
}
