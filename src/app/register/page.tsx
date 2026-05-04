"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useFlorte } from "@/components/ClientProviders";

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh, t } = useFlorte();

  const [code, setCode] = useState(searchParams.get("code") ?? "");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{
    campaignName: string | null;
    role: string;
  } | null>(null);

  // Auto-preview invite when code is pre-filled
  useEffect(() => {
    const prefilledCode = searchParams.get("code");
    if (prefilledCode) {
      setCode(prefilledCode);
      previewCode(prefilledCode);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const previewCode = async (c: string) => {
    if (!c.trim()) { setPreview(null); return; }
    const res = await fetch("/api/invites/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: c.trim() }),
    });
    if (res.ok) {
      const d = await res.json();
      setPreview({ campaignName: d.campaignName, role: d.role });
      setError(null);
    } else {
      const d = await res.json().catch(() => ({}));
      setPreview(null);
      setError(d.error ?? "Invalid invite code");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, code: code.trim() }),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Registration failed");
      return;
    }
    await refresh();
    const j = await res.json();
    router.push(j.role === "player" ? "/portal" : "/");
    router.refresh();
  };

  return (
    <div className="flo-shell">
      <form className="flo-auth-card" onSubmit={submit}>
        <h1>{t("auth_register")}</h1>
        <p className="flo-auth-sub">{t("auth_join_sub")}</p>
        {error && <div className="flo-error">{error}</div>}

        <div className="flo-auth-row">
          <label>{t("auth_invite_code")}</label>
          <input
            className="flo-input flo-input-mono"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onBlur={() => previewCode(code)}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            required
          />
        </div>

        {preview && (
          <div className="flo-success" style={{ fontSize: 12 }}>
            {preview.campaignName
              ? `Joining campaign: ${preview.campaignName} as ${preview.role}`
              : `Joining as ${preview.role}`}
          </div>
        )}

        <div className="flo-auth-row">
          <label>{t("auth_username")}</label>
          <input
            className="flo-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="flo-auth-row">
          <label>{t("auth_password")}</label>
          <input
            className="flo-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>

        <div className="flo-auth-actions">
          <button type="submit" className="flo-btn" disabled={busy}>
            {busy ? t("auth_registering") : t("auth_register")}
          </button>
        </div>
        <div className="flo-auth-foot">
          {t("auth_have_account")}{" "}
          <Link href="/login" className="flo-link">
            {t("auth_sign_in")} →
          </Link>
        </div>
      </form>
    </div>
  );
}
