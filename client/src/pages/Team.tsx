/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { Check, Clipboard, Loader2, ShieldCheck, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Credit } from "@/components/Patti";
import "../styles/owner-pages.css";

type TeamUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  beatIds?: string[] | null;
};

type ApiError = Error & { status?: number };

const API = "/api/v1";
const ROLE_OPTIONS = [
  ["order_desk", "Order desk"],
  ["delivery_manager", "Delivery manager"],
  ["salesman", "Salesman"],
  ["accounts", "Accounts"],
] as const;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body?.error?.message || body?.message || `Request failed (${response.status})`) as ApiError;
    error.status = response.status;
    throw error;
  }
  return body as T;
}

function roleOf(user: any): string {
  return String(user?.role || user?.membership?.role || "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .trim();
}

function roleLabel(role?: string | null) {
  const option = ROLE_OPTIONS.find(([value]) => value === role);
  return option?.[1] || String(role || "Workspace member").replace(/[_-]+/g, " ");
}

function displayName(user: TeamUser) {
  return user.name?.trim() || user.email || "Unnamed user";
}

export default function Team({ user }: { user: any }) {
  const owner = roleOf(user) === "owner";
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(owner);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", role: "order_desk", password: "" });
  const [formError, setFormError] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [demoLink, setDemoLink] = useState("");
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadTeam = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await api<{ users?: TeamUser[] }>("/team");
      setUsers(Array.isArray(result.users) ? result.users : []);
    } catch (error) {
      setLoadError((error as Error).message || "The team could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (owner) void loadTeam();
  }, [owner]);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError("");
    setInviteError("");
  };

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setInviteError("");
    setDemoLink("");
    setCopied(false);
    if (form.name.trim().length < 2) {
      setFormError("Enter the teammate’s full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (!form.password) {
      setFormError("Enter your owner password to confirm this invite.");
      return;
    }
    setPending(true);
    try {
      const result = await api<{ demoLink?: string }>("/team/invite", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          password: form.password,
        }),
      });
      if (!result.demoLink) throw new Error("The invite was created without a demo link.");
      setDemoLink(result.demoLink);
      setForm((current) => ({ ...current, name: "", email: "", password: "" }));
      await loadTeam();
    } catch (error) {
      setInviteError((error as Error).message || "The invite could not be created.");
    } finally {
      setPending(false);
    }
  };

  const copyLink = async () => {
    if (!demoLink) return;
    const absoluteLink = demoLink.startsWith("http") ? demoLink : `${window.location.origin}${demoLink}`;
    try {
      await navigator.clipboard.writeText(absoluteLink);
      setCopied(true);
    } catch {
      setInviteError("The link could not be copied. Select it and copy it manually.");
    }
  };

  if (!owner) {
    return (
      <div className="owner-page page-stack">
        <header className="page-header">
          <div><div className="eyebrow">Workspace permissions</div><h1>Team</h1><p>Team access is limited to the workspace owner.</p></div>
        </header>
        <section className="panel owner-empty" aria-live="polite"><ShieldCheck size={25} /><div><h2>Owner access required</h2><p>Ask the workspace owner to manage teammates and invitations.</p></div></section>
      </div>
    );
  }

  return (
    <div className="owner-page page-stack">
      <header className="page-header">
        <div><div className="eyebrow">Workspace controls</div><h1>Team</h1><p>Invite the people who keep orders moving. Invitations stay in demo mode.</p></div>
        <div className="owner-page-credit"><Credit compact /></div>
      </header>
      <div className="owner-page-grid">
        <section className="panel owner-panel">
          <div className="owner-panel-heading"><div><div className="section-label"><Users size={14} /> Invite teammate</div><h2>Send a workspace invite</h2><p>No email is sent. Patti creates a demo link for you to share.</p></div></div>
          <form className="owner-form" onSubmit={invite} noValidate>
            <label>Name<input value={form.name} onChange={(event) => updateField("name", event.target.value)} autoComplete="name" placeholder="Teammate name" /></label>
            <label>Email<input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} autoComplete="email" placeholder="teammate@example.com" /></label>
            <label>Role<select value={form.role} onChange={(event) => updateField("role", event.target.value)}>{ROLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Your owner password<input type="password" value={form.password} onChange={(event) => updateField("password", event.target.value)} autoComplete="current-password" placeholder="Confirm as owner" /></label>
            {(formError || inviteError) && <div className="owner-form-error" role="alert">{formError || inviteError}</div>}
            <button className="patti-button patti-button--primary" type="submit" disabled={pending}>{pending && <Loader2 className="spin" size={16} />}{pending ? "Creating demo invite…" : "Create demo invite"}</button>
          </form>
          {demoLink && <div className="owner-demo-link" role="status"><div><strong>Demo invite link ready</strong><p>No real email was sent. Share this link with the teammate.</p><code>{demoLink}</code></div><button className="patti-button patti-button--quiet" type="button" onClick={() => void copyLink()}>{copied ? <Check size={16} /> : <Clipboard size={16} />}{copied ? "Copied" : "Copy link"}</button></div>}
        </section>
        <section className="panel owner-panel">
          <div className="owner-panel-heading"><div><div className="section-label"><Users size={14} /> Current workspace users</div><h2>People with access</h2><p>Returned by the workspace team API.</p></div><button className="text-button" type="button" onClick={() => void loadTeam()} disabled={loading}>Refresh</button></div>
          {loading ? <div className="owner-state"><Loader2 className="spin" size={20} />Loading users…</div> : loadError ? <div className="owner-form-error" role="alert">{loadError}<button className="text-button" type="button" onClick={() => void loadTeam()}>Try again</button></div> : users.length === 0 ? <div className="owner-state">No users were returned by the team API.</div> : <div className="owner-user-list">{users.map((teamUser) => <div className="owner-user-row" key={teamUser.id}><span className="owner-user-avatar">{displayName(teamUser).slice(0, 1).toUpperCase()}</span><div><strong>{displayName(teamUser)}</strong><span>{teamUser.email || "Email not returned"}</span></div><span className="owner-role">{roleLabel(teamUser.role)}</span></div>)}</div>}
        </section>
      </div>
    </div>
  );
}
