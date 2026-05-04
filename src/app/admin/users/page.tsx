"use client";

import { useEffect, useState } from "react";
import { useFlorte } from "@/components/ClientProviders";
import { api } from "@/lib/client";

type User = {
  id: string;
  username: string;
  role: "dm" | "player";
  createdAt: string;
};

export default function UsersPage() {
  const { session } = useFlorte();
  const [rows, setRows] = useState<User[]>([]);
  const [draft, setDraft] = useState({ username: "", password: "", role: "player" as "dm" | "player" });
  const [pwReset, setPwReset] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    setRows(await api<User[]>("/api/users"));
  };
  useEffect(() => {
    reload().catch((e) => setError(e.message));
  }, []);

  const create = async () => {
    setError(null);
    setBusy(true);
    try {
      await api("/api/users", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      setDraft({ username: "", password: "", role: "player" });
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const setRole = async (u: User, role: "dm" | "player") => {
    try {
      await api(`/api/users/${u.id}`, { method: "PATCH", body: JSON.stringify({ role }) });
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const resetPw = async (u: User) => {
    const pw = pwReset[u.id] ?? "";
    if (pw.length < 6) {
      setError("Password must be 6+ chars");
      return;
    }
    try {
      await api(`/api/users/${u.id}`, { method: "PATCH", body: JSON.stringify({ password: pw }) });
      setPwReset((p) => ({ ...p, [u.id]: "" }));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (u: User) => {
    if (!confirm(`Delete ${u.username}?`)) return;
    try {
      await api(`/api/users/${u.id}`, { method: "DELETE" });
      await reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="flo-settings-section">
      <h2>Users</h2>
      {error && <div className="flo-error">{error}</div>}

      {rows.length === 0 ? (
        <div className="flo-empty-card">No users yet.</div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 18 }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid var(--line)" }}>
              <th style={th}>Username</th>
              <th style={th}>Role</th>
              <th style={th}>Created</th>
              <th style={th}>Reset password</th>
              <th style={th} />
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} style={{ borderBottom: "1px solid var(--line)" }}>
                <td style={td}>
                  <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 18 }}>
                    {u.username}{" "}
                    {session.userId === u.id && (
                      <span className="flo-mono flo-mono-dim">(you)</span>
                    )}
                  </div>
                </td>
                <td style={td}>
                  <select
                    className="flo-select"
                    value={u.role}
                    onChange={(e) => setRole(u, e.target.value as "dm" | "player")}
                  >
                    <option value="dm">dm</option>
                    <option value="player">player</option>
                  </select>
                </td>
                <td style={td}>
                  <span className="flo-mono flo-mono-dim">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </span>
                </td>
                <td style={td}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      className="flo-input flo-input-mono"
                      type="password"
                      placeholder="new password"
                      value={pwReset[u.id] ?? ""}
                      onChange={(e) =>
                        setPwReset((p) => ({ ...p, [u.id]: e.target.value }))
                      }
                      style={{ width: 150 }}
                    />
                    <button className="flo-btn flo-btn-ghost" onClick={() => resetPw(u)}>
                      reset
                    </button>
                  </div>
                </td>
                <td style={td}>
                  <button
                    className="flo-link is-danger"
                    onClick={() => remove(u)}
                    disabled={session.userId === u.id}
                  >
                    delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3 style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 18, fontWeight: 500, margin: "20px 0 8px" }}>
        Add user
      </h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 120px auto", gap: 8 }}>
        <input
          className="flo-input"
          placeholder="Username"
          value={draft.username}
          onChange={(e) => setDraft({ ...draft, username: e.target.value })}
        />
        <input
          className="flo-input"
          type="password"
          placeholder="Password (6+ chars)"
          value={draft.password}
          onChange={(e) => setDraft({ ...draft, password: e.target.value })}
        />
        <select
          className="flo-select"
          value={draft.role}
          onChange={(e) => setDraft({ ...draft, role: e.target.value as "dm" | "player" })}
        >
          <option value="player">player</option>
          <option value="dm">dm</option>
        </select>
        <button className="flo-btn" onClick={create} disabled={busy}>
          {busy ? "Adding…" : "Add user"}
        </button>
      </div>
      <p className="flo-mono flo-mono-dim" style={{ marginTop: 12 }}>
        DMs can read and edit everything. Players can only see entries marked
        “Players can see”.
      </p>
    </div>
  );
}

const th: React.CSSProperties = {
  padding: "10px 8px",
  fontFamily: "JetBrains Mono, monospace",
  fontSize: 10,
  letterSpacing: ".12em",
  textTransform: "uppercase",
  color: "var(--ink-4)",
};
const td: React.CSSProperties = { padding: "10px 8px", verticalAlign: "middle" };
