"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminTabs } from "@/components/AdminTabs";
import { useFlorte } from "@/components/ClientProviders";

type User = { id: string; username: string; role: string };
type CampaignMember = { id: string; userId: string; user: User };
type Campaign = {
  id: string;
  name: string;
  createdAt: string;
  members: CampaignMember[];
  _count: { reveals: number };
};
type Invite = {
  id: string;
  code: string;
  role: string;
  campaignId: string | null;
  campaign: { id: string; name: string } | null;
  usedBy: { id: string; username: string } | null;
  expiresAt: string | null;
  createdAt: string;
};

export default function CampaignsPage() {
  const { t } = useFlorte();
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [inviteForm, setInviteForm] = useState<{
    campaignId: string;
    role: string;
    expiresAt: string;
  }>({ campaignId: "", role: "player", expiresAt: "" });

  const load = async () => {
    const [c, i, u] = await Promise.all([
      fetch("/api/campaigns").then((r) => r.json()),
      fetch("/api/invites").then((r) => r.json()),
      fetch("/api/users").then((r) => r.json()),
    ]);
    setCampaigns(Array.isArray(c) ? c : []);
    setInvites(Array.isArray(i) ? i : []);
    setUsers(Array.isArray(u) ? u : []);
  };

  useEffect(() => { load(); }, []);

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError(null);
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    setCreating(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed");
      return;
    }
    setNewName("");
    load();
  };

  const deleteCampaign = async (id: string) => {
    if (!confirm("Delete this campaign? All reveals will be removed.")) return;
    await fetch(`/api/campaigns/${id}`, { method: "DELETE" });
    load();
  };

  const addMember = async (campaignId: string, userId: string) => {
    await fetch(`/api/campaigns/${campaignId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    load();
  };

  const removeMember = async (campaignId: string, userId: string) => {
    await fetch(`/api/campaigns/${campaignId}/members`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    load();
  };

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: inviteForm.campaignId || null,
        role: inviteForm.role,
        expiresAt: inviteForm.expiresAt || null,
      }),
    });
    if (res.ok) load();
  };

  const revokeInvite = async (id: string) => {
    await fetch(`/api/invites/${id}`, { method: "DELETE" });
    load();
  };

  const copyInviteLink = (code: string, id: string) => {
    const url = `${window.location.origin}/register?code=${code}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div>
      <AdminTabs />
      <h1 style={{ fontFamily: "Cormorant Garamond, serif", fontWeight: 400, fontSize: 32, marginBottom: 24 }}>
        {t("campaign_title")}
      </h1>

      {error && <div className="flo-error">{error}</div>}

      {/* Create campaign */}
      <div className="flo-settings-section">
        <h2>{t("campaign_create")}</h2>
        <form onSubmit={createCampaign} style={{ display: "flex", gap: 8 }}>
          <input
            className="flo-input"
            style={{ flex: 1 }}
            placeholder={t("campaign_name")}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <button className="flo-btn" type="submit" disabled={creating}>
            {creating ? t("action_creating") : t("action_create")}
          </button>
        </form>
      </div>

      {/* Campaign list */}
      {campaigns.length === 0 ? (
        <div className="flo-empty-card">{t("campaign_no_campaigns")}</div>
      ) : (
        campaigns.map((c) => {
          const memberUserIds = new Set(c.members.map((m) => m.userId));
          const nonMembers = users.filter((u) => !memberUserIds.has(u.id));
          return (
            <div key={c.id} className="flo-settings-section" style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                <h2 style={{ margin: 0, flex: 1 }}>{c.name}</h2>
                <span style={{ fontSize: 12, color: "var(--ink-3)", fontFamily: "JetBrains Mono, monospace" }}>
                  {c._count.reveals} reveals
                </span>
                <button
                  className="flo-btn flo-btn-danger"
                  style={{ fontSize: 12 }}
                  onClick={() => deleteCampaign(c.id)}
                >
                  {t("action_delete")}
                </button>
              </div>

              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 11, fontFamily: "JetBrains Mono, monospace", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)", marginBottom: 6 }}>
                  {t("campaign_members")}
                </div>
                {c.members.length === 0 ? (
                  <div style={{ fontSize: 13, color: "var(--ink-3)", fontStyle: "italic" }}>{t("empty_no_members")}</div>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {c.members.map((m) => (
                      <span key={m.id} className="flo-chip" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                        {m.user.username}
                        <button
                          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-3)", fontSize: 12, padding: 0 }}
                          onClick={() => removeMember(c.id, m.userId)}
                          title={t("action_remove")}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {nonMembers.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <select
                      className="flo-select"
                      onChange={(e) => { if (e.target.value) { addMember(c.id, e.target.value); e.target.value = ""; } }}
                      defaultValue=""
                    >
                      <option value="" disabled>{t("action_add")} member…</option>
                      {nonMembers.map((u) => (
                        <option key={u.id} value={u.id}>{u.username} ({u.role})</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Invite codes */}
      <div className="flo-settings-section" style={{ marginTop: 24 }}>
        <h2>{t("invite_create")}</h2>
        <form onSubmit={createInvite} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 10, fontFamily: "JetBrains Mono, monospace", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)" }}>
              Campaign
            </label>
            <select
              className="flo-select"
              value={inviteForm.campaignId}
              onChange={(e) => setInviteForm((f) => ({ ...f, campaignId: e.target.value }))}
            >
              <option value="">No campaign</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 10, fontFamily: "JetBrains Mono, monospace", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)" }}>
              {t("admin_users_role")}
            </label>
            <select
              className="flo-select"
              value={inviteForm.role}
              onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
            >
              <option value="player">{t("admin_users_player")}</option>
              <option value="dm">{t("admin_users_dm")}</option>
            </select>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 10, fontFamily: "JetBrains Mono, monospace", letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)" }}>
              {t("invite_expires")}
            </label>
            <input
              type="datetime-local"
              className="flo-input"
              value={inviteForm.expiresAt}
              onChange={(e) => setInviteForm((f) => ({ ...f, expiresAt: e.target.value }))}
            />
          </div>
          <button className="flo-btn" type="submit">
            {t("invite_create")}
          </button>
        </form>

        {invites.length > 0 && (
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 18, fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--line)" }}>
                <th style={{ textAlign: "left", padding: "6px 8px", fontFamily: "JetBrains Mono, monospace", fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)" }}>{t("invite_code")}</th>
                <th style={{ textAlign: "left", padding: "6px 8px", fontFamily: "JetBrains Mono, monospace", fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)" }}>Campaign</th>
                <th style={{ textAlign: "left", padding: "6px 8px", fontFamily: "JetBrains Mono, monospace", fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)" }}>{t("admin_users_role")}</th>
                <th style={{ textAlign: "left", padding: "6px 8px", fontFamily: "JetBrains Mono, monospace", fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--ink-4)" }}>{t("invite_used_by")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {invites.map((inv) => (
                <tr key={inv.id} style={{ borderBottom: "1px solid var(--line-2)" }}>
                  <td style={{ padding: "6px 8px", fontFamily: "JetBrains Mono, monospace", fontSize: 11 }}>
                    {inv.code.slice(0, 8)}…
                  </td>
                  <td style={{ padding: "6px 8px", color: "var(--ink-3)" }}>
                    {inv.campaign?.name ?? "—"}
                  </td>
                  <td style={{ padding: "6px 8px" }}>{inv.role}</td>
                  <td style={{ padding: "6px 8px", color: inv.usedBy ? "var(--teal)" : "var(--ink-3)" }}>
                    {inv.usedBy?.username ?? t("invite_unused")}
                  </td>
                  <td style={{ padding: "6px 8px", display: "flex", gap: 6 }}>
                    {!inv.usedBy && (
                      <>
                        <button
                          className="flo-btn flo-btn-ghost"
                          style={{ fontSize: 11, padding: "3px 8px" }}
                          onClick={() => copyInviteLink(inv.code, inv.id)}
                        >
                          {copiedId === inv.id ? t("action_copied") : t("invite_copy")}
                        </button>
                        <button
                          className="flo-btn flo-btn-danger"
                          style={{ fontSize: 11, padding: "3px 8px" }}
                          onClick={() => revokeInvite(inv.id)}
                        >
                          {t("invite_revoke")}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
