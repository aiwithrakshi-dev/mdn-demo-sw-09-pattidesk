/*!
 * Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileDown,
  KeyRound,
  Loader2,
  LockKeyhole,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Truck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CREDIT } from "@shared/credits";
import "../styles/operations.css";

const API = "/api/v1";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ROLES = {
  owner: "owner",
  desk: "order desk",
  delivery: "delivery manager",
  admin: "platform admin",
} as const;

type AnyRecord = Record<string, any>;
type Price = {
  id: string;
  skuId?: string;
  tier?: string;
  pricePaise?: number;
  minQty?: number;
  caseOnly?: boolean;
  validFrom?: string;
  sku?: { name?: string; code?: string; packSize?: string };
};
type Alias = {
  id: string;
  text: string;
  language?: string;
  status?: string;
  skuId?: string;
  skuName?: string;
};
type Beat = { name: string; retailerCount?: number; days?: string[] };
type Template = { id: string; name: string; language?: string; body?: string };
type RunStop = AnyRecord & {
  order?: AnyRecord;
  retailer?: { shopName?: string; phone?: string; beat?: string };
  lines?: AnyRecord[];
};

async function api<T = AnyRecord>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      body?.error?.message ||
        body?.message ||
        `Request failed (${response.status})`
    );
  }
  return body as T;
}

function unwrap<T = any>(body: AnyRecord | undefined, key: string): T {
  if (!body) return [] as unknown as T;
  if (body[key] !== undefined) return body[key] as T;
  if (body.data?.[key] !== undefined) return body.data[key] as T;
  if (body.data !== undefined) return body.data as T;
  return [] as unknown as T;
}

function roleOf(user: AnyRecord | undefined): string {
  return String(user?.role || user?.membership?.role || "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .trim();
}
function isRole(user: AnyRecord | undefined, role: string): boolean {
  return roleOf(user) === role;
}
function canPrice(user: AnyRecord | undefined): boolean {
  return isRole(user, ROLES.owner);
}
function canAlias(user: AnyRecord | undefined): boolean {
  return isRole(user, ROLES.owner) || isRole(user, ROLES.desk);
}
function canBeat(user: AnyRecord | undefined): boolean {
  return (
    isRole(user, ROLES.owner) ||
    isRole(user, ROLES.desk) ||
    isRole(user, ROLES.delivery) ||
    isRole(user, "delivery")
  );
}
function canTemplate(user: AnyRecord | undefined): boolean {
  return isRole(user, ROLES.owner);
}
function canRun(user: AnyRecord | undefined): boolean {
  return (
    isRole(user, ROLES.owner) ||
    isRole(user, ROLES.delivery) ||
    isRole(user, "delivery")
  );
}
function isAdmin(user: AnyRecord | undefined): boolean {
  return isRole(user, ROLES.admin) || isRole(user, "admin");
}

function money(paise: number | undefined): string {
  if (paise == null || !Number.isInteger(Number(paise))) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(paise) / 100);
}
function integer(value: unknown, fallback = 0): number {
  const parsed =
    typeof value === "number" ? value : Number(String(value ?? ""));
  return Number.isInteger(parsed) ? parsed : fallback;
}
function parseRupeesToPaise(value: string): number | null {
  const cleaned = value.trim().replace(/₹/g, "").replace(/,/g, "");
  if (!/^\d+(?:\.\d{0,2})?$/.test(cleaned)) return null;
  const [rupees, decimals = ""] = cleaned.split(".");
  const paise = Number(`${rupees}${decimals.padEnd(2, "0")}`);
  return Number.isSafeInteger(paise) ? paise : null;
}
function rupeesInput(paise: unknown): string {
  const amount = integer(paise);
  return `${Math.floor(amount / 100)}.${String(amount % 100).padStart(2, "0")}`;
}
function dateLabel(value: unknown): string {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? String(value)
    : new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}
function display(value: unknown, fallback = "—"): string {
  return value == null || value === "" ? fallback : String(value);
}
function initials(value: unknown): string {
  return String(value || "P")
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase();
}
function apiError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The server did not return a response.";
}

function PageHeader({
  eyebrow,
  title,
  description,
  onRefresh,
  busy,
}: {
  eyebrow: string;
  title: string;
  description: string;
  onRefresh?: () => void;
  busy?: boolean;
}) {
  return (
    <header className="ops-header">
      <div>
        <p className="ops-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="ops-description">{description}</p>
      </div>
      {onRefresh && (
        <button
          className="ops-button ops-button--quiet"
          onClick={onRefresh}
          disabled={busy}
        >
          <RefreshCw size={16} className={busy ? "ops-spin" : undefined} />
          Refresh
        </button>
      )}
    </header>
  );
}
function CreditFooter() {
  return (
    <footer className="ops-credit">
      <a href={CREDIT.url} target="_blank" rel="noreferrer">
        {CREDIT.line}
      </a>
      <a
        href={CREDIT.contact.link}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with mydesignnexus on WhatsApp"
      >
        {CREDIT.contact.label}: {CREDIT.contact.whatsapp}
      </a>
    </footer>
  );
}
function Notice({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  return (
    <div
      className={`ops-notice ${error ? "ops-notice--error" : "ops-notice--success"}`}
      role={error ? "alert" : "status"}
    >
      <span>
        {error ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
      </span>
      <span>{error || success}</span>
    </div>
  );
}
function LoadingState({ label = "Loading live data…" }: { label?: string }) {
  return (
    <div className="ops-state" role="status">
      <Loader2 size={20} className="ops-spin" />
      <span>{label}</span>
    </div>
  );
}
function EmptyState({
  icon: Icon = Package,
  title,
  text,
}: {
  icon?: typeof Package;
  title: string;
  text: string;
}) {
  return (
    <div className="ops-state ops-state--empty">
      <Icon size={22} />
      <div>
        <strong>{title}</strong>
        <span>{text}</span>
      </div>
    </div>
  );
}
function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="ops-state ops-state--error">
      <AlertCircle size={21} />
      <div>
        <strong>Couldn’t load this view</strong>
        <span>{message}</span>
        <button className="ops-link" onClick={retry}>
          Try again
        </button>
      </div>
    </div>
  );
}
function PermissionNote({ children }: { children: string }) {
  return (
    <p className="ops-permission">
      <LockKeyhole size={14} />
      {children}
    </p>
  );
}
function Status({ value }: { value?: string }) {
  const label = display(value, "Not enabled");
  const normalized = label.toLowerCase().replace(/[_-]+/g, " ");
  const tone =
    normalized.includes("fail") || normalized.includes("error")
      ? "danger"
      : normalized.includes("simulat") ||
          normalized.includes("disabled") ||
          normalized.includes("off") ||
          normalized === "not enabled"
        ? "waiting"
        : "confirmed";
  return (
    <span className={`ops-status ops-status--${tone}`}>
      <span />
      {label}
    </span>
  );
}
function Button({
  children,
  onClick,
  type = "button",
  disabled,
  variant = "primary",
  icon: Icon,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  variant?: "primary" | "quiet" | "danger";
  icon?: typeof Save;
}) {
  return (
    <button
      type={type}
      className={`ops-button ops-button--${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
}

function Prices({ user }: { user: AnyRecord }) {
  const [prices, setPrices] = useState<Price[]>([]);
  const [aliases, setAliases] = useState<Alias[]>([]);
  const [skus, setSkus] = useState<AnyRecord[]>([]);
  const [mode, setMode] = useState<"prices" | "aliases">("prices");
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [edit, setEdit] = useState({
    price: "",
    minQty: "",
    caseOnly: false,
    password: "",
  });
  const [aliasForm, setAliasForm] = useState({
    skuId: "",
    text: "",
    language: "English",
  });
  const [saving, setSaving] = useState(false);
  const [aliasSaving, setAliasSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [priceBody, aliasBody, catalogBody] = await Promise.all([
        api<AnyRecord>("/prices"),
        api<AnyRecord>("/aliases"),
        api<AnyRecord>("/catalog"),
      ]);
      setPrices(unwrap<Price[]>(priceBody, "prices") || []);
      setAliases(unwrap<Alias[]>(aliasBody, "aliases") || []);
      setSkus(unwrap<AnyRecord[]>(catalogBody, "skus") || []);
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const tiers = useMemo(
    () =>
      Array.from(
        new Set(prices.map(row => row.tier).filter(Boolean))
      ) as string[],
    [prices]
  );
  const filteredPrices = useMemo(
    () =>
      prices.filter(row => {
        const text =
          `${row.sku?.name || ""} ${row.sku?.code || ""} ${row.sku?.packSize || ""}`.toLowerCase();
        return (
          (tier === "all" || row.tier === tier) &&
          text.includes(search.toLowerCase())
        );
      }),
    [prices, search, tier]
  );
  const filteredAliases = useMemo(
    () =>
      aliases.filter(alias =>
        `${alias.text} ${alias.language || ""} ${alias.skuName || ""} ${alias.status || ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [aliases, search]
  );
  const startEdit = (row: Price) => {
    setEditing(row.id);
    setEdit({
      price: rupeesInput(row.pricePaise),
      minQty: String(integer(row.minQty, 1)),
      caseOnly: Boolean(row.caseOnly),
      password: "",
    });
    setSuccess("");
  };
  const savePrice = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    if (!canPrice(user)) return;
    const pricePaise = parseRupeesToPaise(edit.price);
    const minQty = integer(edit.minQty);
    if (pricePaise == null || minQty < 1 || !edit.password) {
      setError(
        "Enter a valid price, minimum quantity, and your current password."
      );
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api(`/prices/${encodeURIComponent(editing)}`, {
        method: "PATCH",
        body: JSON.stringify({
          pricePaise,
          minQty,
          caseOnly: edit.caseOnly,
          password: edit.password,
        }),
      });
      setEditing(null);
      setSuccess("Price saved. The change is persistent for this price list.");
      await load();
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setSaving(false);
    }
  };
  const addAlias = async (event: FormEvent) => {
    event.preventDefault();
    if (!canAlias(user)) return;
    if (
      !aliasForm.skuId ||
      !aliasForm.text.trim() ||
      !aliasForm.language.trim()
    ) {
      setError("Choose a SKU and enter the alias text and language.");
      return;
    }
    setAliasSaving(true);
    setError("");
    setSuccess("");
    try {
      await api("/aliases", {
        method: "POST",
        body: JSON.stringify({
          skuId: aliasForm.skuId,
          text: aliasForm.text.trim(),
          language: aliasForm.language.trim(),
        }),
      });
      setAliasForm({ skuId: "", text: "", language: "English" });
      setSuccess("Alias submitted as pending approval.");
      await load();
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setAliasSaving(false);
    }
  };
  const approveAlias = async (id: string) => {
    if (!canAlias(user)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/aliases/${encodeURIComponent(id)}/approve`, {
        method: "POST",
      });
      setSuccess("Alias approved and available to matching.");
      await load();
    } catch (cause) {
      setError(apiError(cause));
    }
  };
  return (
    <div className="ops-page">
      <PageHeader
        eyebrow="Product truth"
        title="Prices & aliases"
        description="Keep tier pricing and local product names explicit. Money is saved in integer paise."
        onRefresh={() => void load()}
        busy={loading}
      />
      <Notice error={error} success={success} />
      <div className="ops-toolbar">
        <div className="ops-tabs" role="tablist" aria-label="Price operations">
          <button
            role="tab"
            aria-selected={mode === "prices"}
            className={mode === "prices" ? "is-active" : ""}
            onClick={() => setMode("prices")}
          >
            Price lists
          </button>
          <button
            role="tab"
            aria-selected={mode === "aliases"}
            className={mode === "aliases" ? "is-active" : ""}
            onClick={() => setMode("aliases")}
          >
            Aliases
          </button>
        </div>
        <label className="ops-search">
          <Search size={17} />
          <span className="ops-sr-only">Search prices and aliases</span>
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder={
              mode === "prices"
                ? "Search SKU or pack"
                : "Search alias or language"
            }
          />
        </label>
        {mode === "prices" && (
          <select
            aria-label="Filter prices by tier"
            value={tier}
            onChange={event => setTier(event.target.value)}
          >
            <option value="all">All tiers</option>
            {tiers.map(value => (
              <option key={value} value={value}>
                Tier {value}
              </option>
            ))}
          </select>
        )}
      </div>
      {loading ? (
        <LoadingState />
      ) : error && prices.length === 0 && aliases.length === 0 ? (
        <ErrorState message={error} retry={() => void load()} />
      ) : mode === "prices" ? (
        <section className="ops-panel">
          <div className="ops-panel-head">
            <div>
              <h2>Current price list</h2>
              <p>
                {filteredPrices.length} of {prices.length} price entries
              </p>
            </div>
            {!canPrice(user) && (
              <PermissionNote>
                Only the owner can edit prices, with a current-password step-up.
              </PermissionNote>
            )}
          </div>
          {filteredPrices.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No prices match"
              text="Price entries are returned by the distributor API; adjust the search or tier filter."
            />
          ) : (
            <div className="ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Tier</th>
                    <th>Price</th>
                    <th>Minimum</th>
                    <th>Valid from</th>
                    <th>Case only</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredPrices.map(row => (
                    <tr key={row.id}>
                      {editing === row.id ? (
                        <td colSpan={7}>
                          <form className="ops-edit-row" onSubmit={savePrice}>
                            <div>
                              <strong>{display(row.sku?.name)}</strong>
                              <small>
                                {display(row.sku?.code)} ·{" "}
                                {display(row.sku?.packSize)}
                              </small>
                            </div>
                            <label>
                              Price (₹)
                              <input
                                value={edit.price}
                                inputMode="decimal"
                                onChange={event =>
                                  setEdit(current => ({
                                    ...current,
                                    price: event.target.value,
                                  }))
                                }
                                aria-label="Price in rupees"
                              />
                            </label>
                            <label>
                              Min qty
                              <input
                                value={edit.minQty}
                                inputMode="numeric"
                                onChange={event =>
                                  setEdit(current => ({
                                    ...current,
                                    minQty: event.target.value,
                                  }))
                                }
                                aria-label="Minimum quantity"
                              />
                            </label>
                            <label className="ops-check">
                              <input
                                type="checkbox"
                                checked={edit.caseOnly}
                                onChange={event =>
                                  setEdit(current => ({
                                    ...current,
                                    caseOnly: event.target.checked,
                                  }))
                                }
                              />{" "}
                              Case only
                            </label>
                            <label>
                              Password
                              <input
                                type="password"
                                required
                                value={edit.password}
                                onChange={event =>
                                  setEdit(current => ({
                                    ...current,
                                    password: event.target.value,
                                  }))
                                }
                                autoComplete="current-password"
                              />
                            </label>
                            <div className="ops-row-actions">
                              <Button
                                type="submit"
                                disabled={saving}
                                icon={Save}
                              >
                                {saving ? "Saving…" : "Save"}
                              </Button>
                              <Button
                                variant="quiet"
                                onClick={() => setEditing(null)}
                                icon={X}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        </td>
                      ) : (
                        <>
                          <td>
                            <strong>{display(row.sku?.name)}</strong>
                            <small className="ops-mono">
                              {display(row.sku?.code)} ·{" "}
                              {display(row.sku?.packSize)}
                            </small>
                          </td>
                          <td>
                            <span className="ops-badge">
                              {display(row.tier, "—")}
                            </span>
                          </td>
                          <td className="ops-money">{money(row.pricePaise)}</td>
                          <td>{display(row.minQty, "1")}</td>
                          <td>{dateLabel(row.validFrom)}</td>
                          <td>{row.caseOnly ? "Yes" : "No"}</td>
                          <td>
                            {canPrice(user) ? (
                              <button
                                className="ops-link"
                                onClick={() => startEdit(row)}
                              >
                                Edit
                              </button>
                            ) : (
                              <span className="ops-muted">View only</span>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <div className="ops-two-column">
          <section className="ops-panel">
            <div className="ops-panel-head">
              <div>
                <h2>Local aliases</h2>
                <p>
                  {filteredAliases.length} of {aliases.length} aliases
                </p>
              </div>
              {!canAlias(user) && (
                <PermissionNote>
                  Owner and order desk can submit or approve aliases.
                </PermissionNote>
              )}
            </div>
            {filteredAliases.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No aliases match"
                text="Aliases come from the distributor catalog API."
              />
            ) : (
              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th>Phrase</th>
                      <th>Language</th>
                      <th>SKU</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAliases.map(alias => (
                      <tr key={alias.id}>
                        <td>
                          <strong>{alias.text}</strong>
                        </td>
                        <td>{display(alias.language)}</td>
                        <td>{display(alias.skuName, alias.skuId)}</td>
                        <td>
                          <Status value={alias.status} />
                        </td>
                        <td>
                          {String(alias.status).toLowerCase() === "pending" &&
                          canAlias(user) ? (
                            <button
                              className="ops-link"
                              onClick={() => void approveAlias(alias.id)}
                            >
                              Approve
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <form className="ops-panel ops-form" onSubmit={addAlias}>
            <div className="ops-panel-head">
              <div>
                <h2>Submit an alias</h2>
                <p>New phrases are pending until a person approves them.</p>
              </div>
            </div>
            <label>
              SKU
              <select
                value={aliasForm.skuId}
                onChange={event =>
                  setAliasForm(current => ({
                    ...current,
                    skuId: event.target.value,
                  }))
                }
                disabled={!canAlias(user)}
              >
                <option value="">Choose a SKU</option>
                {skus.map(sku => (
                  <option key={sku.id} value={sku.id}>
                    {display(sku.name)} · {display(sku.code)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Alias text
              <input
                value={aliasForm.text}
                onChange={event =>
                  setAliasForm(current => ({
                    ...current,
                    text: event.target.value,
                  }))
                }
                disabled={!canAlias(user)}
                placeholder="The phrase shops use"
              />
            </label>
            <label>
              Language
              <input
                value={aliasForm.language}
                onChange={event =>
                  setAliasForm(current => ({
                    ...current,
                    language: event.target.value,
                  }))
                }
                disabled={!canAlias(user)}
                placeholder="Kannada, Hindi or English"
              />
            </label>
            <Button
              type="submit"
              disabled={!canAlias(user) || aliasSaving}
              icon={Plus}
            >
              {aliasSaving ? "Submitting…" : "Submit pending alias"}
            </Button>
            {!canAlias(user) && (
              <PermissionNote>
                Sign in as the owner or order desk to submit aliases.
              </PermissionNote>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

function Beats({ user }: { user: AnyRecord }) {
  const [beats, setBeats] = useState<Beat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ name: "", days: [] as string[] });
  const [saving, setSaving] = useState(false);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const body = await api<AnyRecord>("/beats");
      setBeats(unwrap<Beat[]>(body, "beats") || []);
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const toggleDay = (day: string) =>
    setForm(current => ({
      ...current,
      days: current.days.includes(day)
        ? current.days.filter(value => value !== day)
        : [...current.days, day],
    }));
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!canBeat(user)) return;
    if (!form.name.trim() || form.days.length === 0) {
      setError("Enter a beat name and choose at least one delivery day.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api("/beats", {
        method: "POST",
        body: JSON.stringify({ name: form.name.trim(), days: form.days }),
      });
      setForm({ name: "", days: [] });
      setSuccess("Beat created.");
      await load();
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="ops-page">
      <PageHeader
        eyebrow="Retail network"
        title="Beats"
        description="Group shops by the days the team actually visits."
        onRefresh={() => void load()}
        busy={loading}
      />
      <Notice error={error} success={success} />
      <div className="ops-two-column ops-two-column--beats">
        <section className="ops-panel">
          <div className="ops-panel-head">
            <div>
              <h2>Delivery beats</h2>
              <p>{beats.length} beats returned by the workspace</p>
            </div>
            {!canBeat(user) && (
              <PermissionNote>
                Only owner, order desk, and delivery manager can create beats.
              </PermissionNote>
            )}
          </div>
          {loading ? (
            <LoadingState />
          ) : error && beats.length === 0 ? (
            <ErrorState message={error} retry={() => void load()} />
          ) : beats.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No beats returned"
              text="Create the first beat when the distributor has shared its route groups."
            />
          ) : (
            <div className="ops-beat-list">
              {beats.map((beat, index) => (
                <article className="ops-beat" key={`${beat.name}-${index}`}>
                  <div className="ops-beat-icon">
                    <Truck size={19} />
                  </div>
                  <div>
                    <h3>{beat.name}</h3>
                    <p>
                      {beat.days?.length
                        ? beat.days.join(" · ")
                        : "Days not set"}
                    </p>
                  </div>
                  <strong>
                    {display(beat.retailerCount, "—")}
                    <small>retailers</small>
                  </strong>
                </article>
              ))}
            </div>
          )}
        </section>
        <form className="ops-panel ops-form" onSubmit={create}>
          <div className="ops-panel-head">
            <div>
              <h2>New beat</h2>
              <p>Use the route name and its recurring visit days.</p>
            </div>
          </div>
          <label>
            Beat name
            <input
              value={form.name}
              onChange={event =>
                setForm(current => ({ ...current, name: event.target.value }))
              }
              disabled={!canBeat(user)}
              placeholder="e.g. Monday market"
            />
          </label>
          <fieldset>
            <legend>Visit days</legend>
            <div className="ops-day-grid">
              {WEEKDAYS.map(day => (
                <label className="ops-check" key={day}>
                  <input
                    type="checkbox"
                    checked={form.days.includes(day)}
                    onChange={() => toggleDay(day)}
                    disabled={!canBeat(user)}
                  />
                  {day}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" disabled={!canBeat(user) || saving} icon={Plus}>
            {saving ? "Creating…" : "Create beat"}
          </Button>
          {!canBeat(user) && (
            <PermissionNote>
              Sign in as an owner, order desk, or delivery manager to create
              beats.
            </PermissionNote>
          )}
        </form>
      </div>
      <CreditFooter />
    </div>
  );
}

function Messages({ user }: { user: AnyRecord }) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await api<AnyRecord>("/templates");
      setTemplates(unwrap<Template[]>(result, "templates") || []);
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const filtered = templates.filter(template =>
    `${template.name} ${template.language || ""} ${template.body || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing || !canTemplate(user)) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api(`/templates/${encodeURIComponent(editing)}`, {
        method: "PUT",
        body: JSON.stringify({ body }),
      });
      setEditing(null);
      setSuccess("Template saved.");
      await load();
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="ops-page">
      <PageHeader
        eyebrow="Customer messages"
        title="Message templates"
        description="Edit the words the desk sends after understanding an order. Live integrations are never implied here."
        onRefresh={() => void load()}
        busy={loading}
      />
      <Notice error={error} success={success} />
      {!canTemplate(user) && (
        <PermissionNote>
          Only the owner can edit message templates. Other roles can read them.
        </PermissionNote>
      )}
      <section className="ops-panel">
        <div className="ops-panel-head">
          <div>
            <h2>Templates</h2>
            <p>
              {filtered.length} of {templates.length} templates
            </p>
            <p className="ops-honest-note">
              Saved template library; demo messaging uses built-in replies.
            </p>
          </div>
          <label className="ops-search">
            <Search size={17} />
            <span className="ops-sr-only">Search message templates</span>
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search name, language or text"
            />
          </label>
        </div>
        {loading ? (
          <LoadingState />
        ) : error && templates.length === 0 ? (
          <ErrorState message={error} retry={() => void load()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No templates returned"
            text="Templates will appear here when the message API returns them."
          />
        ) : (
          <div className="ops-template-list">
            {filtered.map(template =>
              editing === template.id ? (
                <form
                  className="ops-template-edit"
                  key={template.id}
                  onSubmit={save}
                >
                  <div>
                    <strong>{template.name}</strong>
                    <span>{display(template.language)}</span>
                  </div>
                  <textarea
                    value={body}
                    onChange={event => setBody(event.target.value)}
                    aria-label={`Edit ${template.name} template`}
                    rows={6}
                  />
                  <div className="ops-row-actions">
                    <Button type="submit" disabled={saving} icon={Save}>
                      {saving ? "Saving…" : "Save template"}
                    </Button>
                    <Button
                      variant="quiet"
                      onClick={() => setEditing(null)}
                      icon={X}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <article className="ops-template" key={template.id}>
                  <div className="ops-template-meta">
                    <strong>{template.name}</strong>
                    <span>{display(template.language)}</span>
                  </div>
                  <p>{display(template.body, "No body returned")}</p>
                  <button
                    className="ops-link"
                    onClick={() => {
                      setEditing(template.id);
                      setBody(template.body || "");
                    }}
                    disabled={!canTemplate(user)}
                  >
                    {canTemplate(user) ? "Edit" : "View only"}
                  </button>
                </article>
              )
            )}
          </div>
        )}
      </section>
      <CreditFooter />
    </div>
  );
}

function RunPdfLinks({ id }: { id?: string }) {
  if (!id) return null;
  return (
    <div className="ops-pdf-links">
      <a
        href={`${API}/runs/${encodeURIComponent(id)}/pdf?kind=pick`}
        target="_blank"
        rel="noreferrer"
      >
        <FileDown size={16} />
        Pick list PDF
      </a>
      <a
        href={`${API}/runs/${encodeURIComponent(id)}/pdf?kind=loading`}
        target="_blank"
        rel="noreferrer"
      >
        <FileDown size={16} />
        Loading sheet PDF
      </a>
    </div>
  );
}
function Driver({ user, id }: { user: AnyRecord; id?: string }) {
  const [runId, setRunId] = useState(id || "");
  const [run, setRun] = useState<AnyRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState("");
  const [reasonStop, setReasonStop] = useState<string | null>(null);
  const [reasonAction, setReasonAction] = useState<"partly_deliver" | "return">(
    "partly_deliver"
  );
  const [reason, setReason] = useState("");
  const load = async (requestedId = runId) => {
    if (!requestedId.trim()) {
      setError("Enter a run ID to open the driver view.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const body = await api<AnyRecord>(
        `/runs/${encodeURIComponent(requestedId.trim())}`
      );
      setRun(unwrap<AnyRecord>(body, "run") || null);
      setRunId(requestedId.trim());
    } catch (cause) {
      setRun(null);
      setError(apiError(cause));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (id) void load(id);
  }, [id]);
  const action = async (
    value: string,
    stopId?: string,
    stopReason?: string
  ) => {
    if (!runId || !canRun(user)) return;
    setPending(`${value}:${stopId || "run"}`);
    setError("");
    setSuccess("");
    try {
      await api(`/runs/${encodeURIComponent(runId)}/action`, {
        method: "POST",
        body: JSON.stringify({
          action: value,
          ...(stopId ? { stopId } : {}),
          ...(stopReason ? { reason: stopReason } : {}),
        }),
      });
      setReasonStop(null);
      setReasonAction("partly_deliver");
      setReason("");
      setSuccess(
        value === "partly_deliver"
          ? "Partial delivery recorded."
          : value === "return"
            ? "Return recorded."
            : `Run action “${value}” completed.`
      );
      await load(runId);
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setPending("");
    }
  };
  const stops = (run?.stops || []) as RunStop[];
  return (
    <div className="ops-page ops-driver">
      <PageHeader
        eyebrow="Delivery phone"
        title="Driver view"
        description="Keep the next stop and its action obvious on a phone. Partial delivery and return always record a reason."
        onRefresh={run ? () => void load(runId) : undefined}
        busy={loading}
      />
      <Notice error={error} success={success} />
      {!run && (
        <form
          className="ops-panel ops-run-picker"
          onSubmit={event => {
            event.preventDefault();
            void load();
          }}
        >
          <label>
            Run ID
            <input
              value={runId}
              onChange={event => setRunId(event.target.value)}
              placeholder="Paste a run ID"
              autoComplete="off"
            />
          </label>
          <Button type="submit" disabled={loading} icon={ArrowRight}>
            {loading ? "Opening…" : "Open run"}
          </Button>
        </form>
      )}
      {run && (
        <>
          <section className="ops-panel ops-run-head">
            <div>
              <p className="ops-eyebrow">{display(run.code, run.id)}</p>
              <h2>{display(run.driverName, "Driver run")}</h2>
              <p>
                {display(run.date, "Date not set")} ·{" "}
                {display(
                  run.vehicleName || run.vehicle,
                  "Vehicle not assigned"
                )}
              </p>
            </div>
            <div className="ops-run-actions">
              <Button
                variant="quiet"
                onClick={() => void action("load")}
                disabled={!canRun(user) || Boolean(pending)}
                icon={Package}
              >
                Load
              </Button>
              <Button
                variant="quiet"
                onClick={() => void action("start")}
                disabled={!canRun(user) || Boolean(pending)}
                icon={Truck}
              >
                Start run
              </Button>
            </div>
          </section>
          {!canRun(user) && (
            <PermissionNote>
              Only the owner and delivery manager can change run or stop status.
              This view is read-only for other roles.
            </PermissionNote>
          )}
          <RunPdfLinks id={runId} />
          <section className="ops-stop-list">
            <div className="ops-section-heading">
              <div>
                <h2>Stops</h2>
                <p>{stops.length} stops returned by the run API</p>
              </div>
            </div>
            {stops.length === 0 ? (
              <EmptyState
                icon={Truck}
                title="No stops returned"
                text="The run API has not returned any stops for this run."
              />
            ) : (
              stops.map((stop, index) => {
                const order = stop.order || {};
                const retailer = stop.retailer || order.retailer || {};
                const stopKey = String(stop.id || index);
                const status = String(stop.status || order.status || "pending");
                const lines = (stop.lines || order.lines || []) as AnyRecord[];
                return (
                  <article className="ops-stop" key={stopKey}>
                    <div className="ops-stop-top">
                      <span className="ops-stop-number">{index + 1}</span>
                      <div>
                        <h3>{display(retailer.shopName, "Retailer")}</h3>
                        <p>
                          {display(retailer.beat, "Beat not set")} ·{" "}
                          {display(retailer.phone, "Phone not shared")}
                        </p>
                      </div>
                      <Status value={status} />
                    </div>
                    <div className="ops-stop-lines">
                      {lines.length ? (
                        lines.map((line, lineIndex) => (
                          <div key={line.id || lineIndex}>
                            <span>
                              {display(line.quantity, "?")}{" "}
                              {display(line.unit, "")} ·{" "}
                              {display(
                                line.sku?.name ||
                                  line.skuName ||
                                  line.mentionText,
                                "Order line"
                              )}
                            </span>
                            <strong>
                              {money(
                                line.lineTotalPaise ??
                                  line.totalPaise ??
                                  line.pricePaise
                              )}
                            </strong>
                          </div>
                        ))
                      ) : (
                        <span className="ops-muted">
                          No order lines returned for this stop.
                        </span>
                      )}
                    </div>
                    <div className="ops-stop-links">
                      {order.id && (
                        <a
                          href={`${API}/orders/${encodeURIComponent(String(order.id))}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FileDown size={15} />
                          Order slip PDF
                        </a>
                      )}
                    </div>
                    <div className="ops-driver-actions">
                      <Button
                        disabled={!canRun(user) || Boolean(pending)}
                        onClick={() => void action("deliver", stop.id)}
                        icon={Check}
                      >
                        {pending === `deliver:${stop.id}`
                          ? "Saving…"
                          : "Deliver"}
                      </Button>
                      <Button
                        variant="quiet"
                        disabled={!canRun(user) || Boolean(pending)}
                        onClick={() => {
                          setReasonAction("partly_deliver");
                          setReasonStop(stopKey);
                        }}
                      >
                        Partly deliver
                      </Button>
                      <Button
                        variant="danger"
                        disabled={!canRun(user) || Boolean(pending)}
                        onClick={() => {
                          setReasonAction("return");
                          setReasonStop(stopKey);
                        }}
                      >
                        Return
                      </Button>
                    </div>
                    {reasonStop === stopKey && (
                      <form
                        className="ops-reason"
                        onSubmit={event => {
                          event.preventDefault();
                          const chosen =
                            (event.currentTarget as HTMLFormElement).dataset
                              .action || "partly_deliver";
                          void action(chosen, stop.id, reason.trim());
                        }}
                        data-action={reasonAction}
                      >
                        <label>
                          Reason
                          <input
                            value={reason}
                            onChange={event => setReason(event.target.value)}
                            required
                            placeholder="What was delivered or why was it returned?"
                            autoFocus
                          />
                        </label>
                        <div>
                          <Button
                            type="submit"
                            disabled={!reason.trim() || Boolean(pending)}
                            icon={Save}
                          >
                            Record reason
                          </Button>
                          <Button
                            variant="quiet"
                            onClick={() => {
                              setReasonStop(null);
                              setReasonAction("partly_deliver");
                              setReason("");
                            }}
                            icon={X}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </>
      )}
      <CreditFooter />
    </div>
  );
}

function Admin({ user }: { user: AnyRecord }) {
  const [stats, setStats] = useState<AnyRecord | null>(null);
  const [dictionaries, setDictionaries] = useState<{
    numbers?: unknown;
    units?: unknown;
  }>({});
  const [settings, setSettings] = useState<AnyRecord>({});
  const [numbers, setNumbers] = useState("");
  const [units, setUnits] = useState("");
  const [settingsText, setSettingsText] = useState("{}");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState("");
  const load = async () => {
    if (!isAdmin(user)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [statsBody, dictionaryBody, settingsBody] = await Promise.all([
        api<AnyRecord>("/admin/stats"),
        api<AnyRecord>("/admin/dictionaries"),
        Promise.resolve<AnyRecord>({ settings: {} }),
      ]);
      const nextDictionaries = {
        numbers: unwrap(dictionaryBody, "numbers"),
        units: unwrap(dictionaryBody, "units"),
      };
      const nextSettings = (settingsBody.settings ||
        settingsBody.data ||
        settingsBody) as AnyRecord;
      setStats(statsBody);
      setDictionaries(nextDictionaries);
      setNumbers(JSON.stringify(nextDictionaries.numbers ?? {}, null, 2));
      setUnits(JSON.stringify(nextDictionaries.units ?? {}, null, 2));
      setSettings(nextSettings);
      setSettingsText(JSON.stringify(nextSettings, null, 2));
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, [user?.role, user?.membership?.role]);
  const saveSettings = async (event: FormEvent) => {
    event.preventDefault();
    if (!isAdmin(user)) return;
    let parsed: AnyRecord;
    try {
      parsed = JSON.parse(settingsText);
    } catch {
      setError("Settings must be valid JSON.");
      return;
    }
    setSaving("settings");
    setError("");
    setSuccess("");
    try {
      await api("/settings", { method: "POST", body: JSON.stringify(parsed) });
      setSuccess("Settings saved.");
      await load();
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setSaving("");
    }
  };
  if (!isAdmin(user))
    return (
      <div className="ops-page">
        <PageHeader
          eyebrow="Platform controls"
          title="Admin"
          description="Platform administration is kept separate from distributor operations."
        />
        <section className="ops-panel ops-denied">
          <LockKeyhole size={24} />
          <h2>Admin access required</h2>
          <p>
            Your role is not allowed to view platform statistics, dictionaries,
            or settings.
          </p>
          <PermissionNote>
            Sign in with the platform admin role to continue.
          </PermissionNote>
          <CreditFooter />
        </section>
      </div>
    );
  const counts = stats?.counts || {};
  const system = stats?.system || {};
  const distributors = (stats?.distributors || []) as AnyRecord[];
  const users = (stats?.users || []) as AnyRecord[];
  return (
    <div className="ops-page">
      <PageHeader
        eyebrow="Platform controls"
        title="Admin console"
        description="Real workspace counts and integration states only. Missing integration data is shown as not enabled."
        onRefresh={() => void load()}
        busy={loading}
      />
      <Notice error={error} success={success} />
      {loading ? (
        <LoadingState />
      ) : (
        <>
          <section className="ops-admin-kpis">
            <article>
              <span>Orders</span>
              <strong>{display(counts.orders, "—")}</strong>
            </article>
            <article>
              <span>Open review</span>
              <strong>{display(counts.openReview, "—")}</strong>
            </article>
            <article>
              <span>Pending aliases</span>
              <strong>{display(counts.aliases, "—")}</strong>
            </article>
          </section>
          <div className="ops-admin-grid">
            <section className="ops-panel">
              <div className="ops-panel-head">
                <div>
                  <h2>Distributors</h2>
                  <p>Returned by the admin stats API</p>
                </div>
              </div>
              {distributors.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No distributor stats returned"
                  text="The admin API has not returned distributor rows."
                />
              ) : (
                <div className="ops-table-wrap">
                  <table className="ops-table">
                    <thead>
                      <tr>
                        <th>Distributor</th>
                        <th>Town</th>
                        <th>SKUs</th>
                        <th>Retailers</th>
                        <th>Orders</th>
                      </tr>
                    </thead>
                    <tbody>
                      {distributors.map((row, index) => (
                        <tr key={row.id || index}>
                          <td>
                            <strong>{display(row.name)}</strong>
                          </td>
                          <td>{display(row.town)}</td>
                          <td>{display(row.skuCount)}</td>
                          <td>{display(row.retailerCount)}</td>
                          <td>{display(row.orderCount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section className="ops-panel">
              <div className="ops-panel-head">
                <div>
                  <h2>Users</h2>
                  <p>Current platform memberships</p>
                </div>
              </div>
              {users.length === 0 ? (
                <EmptyState
                  icon={UserRound}
                  title="No user stats returned"
                  text="The admin API has not returned user rows."
                />
              ) : (
                <div className="ops-table-wrap">
                  <table className="ops-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Distributor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((row, index) => (
                        <tr key={`${row.email || row.name}-${index}`}>
                          <td>{display(row.name)}</td>
                          <td>{display(row.email)}</td>
                          <td>
                            <span className="ops-badge">
                              {display(row.role)}
                            </span>
                          </td>
                          <td>{display(row.distributorId)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
          <section className="ops-panel">
            <div className="ops-panel-head">
              <div>
                <h2>Integration status</h2>
                <p>
                  These values are reported by the API; no health metrics are
                  fabricated in the UI.
                </p>
              </div>
            </div>
            <div className="ops-integrations">
              {["queueMode", "asr", "understanding", "whatsapp", "tally"].map(
                key => (
                  <div key={key}>
                    <span>
                      {key === "queueMode"
                        ? "Queue mode"
                        : key === "asr"
                          ? "Speech-to-text"
                          : key === "understanding"
                            ? "Understanding"
                            : key === "whatsapp"
                              ? "WhatsApp"
                              : "Tally"}
                    </span>
                    <Status value={system[key]} />
                  </div>
                )
              )}
            </div>
          </section>
          <div className="ops-admin-grid">
            <section className="ops-panel ops-form ops-json-form">
              <div className="ops-panel-head">
                <div>
                  <h2>Number & unit dictionaries</h2>
                  <p>
                    View-only dictionary resource. The parser’s built-in matcher
                    does not read this resource yet.
                  </p>
                </div>
              </div>
              <label>
                Numbers JSON
                <textarea
                  value={numbers}
                  readOnly
                  rows={8}
                  spellCheck={false}
                />
              </label>
              <label>
                Units JSON
                <textarea value={units} readOnly rows={8} spellCheck={false} />
              </label>
              <p className="ops-permission">
                <LockKeyhole size={14} />
                The admin API currently marks dictionaries as editable: false.
              </p>
            </section>
            <section className="ops-panel">
              <h2>Platform configuration</h2>
              <p>
                Platform configuration editing is not available in this demo.
                Distributor settings are separate from platform administration.
              </p>
              <p className="ops-permission">
                <LockKeyhole size={14} /> Read-only console
              </p>
            </section>
          </div>
        </>
      )}
      <CreditFooter />
    </div>
  );
}

export default function Operations({
  route,
  id,
  user,
}: {
  route: string;
  id?: string;
  user: AnyRecord;
}) {
  const normalizedRoute = String(route || "")
    .toLowerCase()
    .replace(/^\//, "");
  if (normalizedRoute === "prices") return <Prices user={user || {}} />;
  if (normalizedRoute === "beats") return <Beats user={user || {}} />;
  if (normalizedRoute === "messages") return <Messages user={user || {}} />;
  if (normalizedRoute === "driver") return <Driver user={user || {}} id={id} />;
  if (normalizedRoute === "admin") return <Admin user={user || {}} />;
  return (
    <div className="ops-page">
      <PageHeader
        eyebrow="Operations"
        title="Operations view not found"
        description="Choose prices, beats, messages, driver, or admin from the workspace."
      />
      <section className="ops-panel ops-denied">
        <CircleHelp size={24} />
        <h2>Unsupported operations route</h2>
        <p>
          Received route:{" "}
          <span className="ops-mono">{display(route, "—")}</span>
        </p>
        <CreditFooter />
      </section>
    </div>
  );
}
