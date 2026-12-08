/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  Activity as ActivityIcon,
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Box,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  CloudUpload,
  Command,
  FileDown,
  FileSpreadsheet,
  Headphones,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageCircle,
  Mic,
  Moon,
  MoreHorizontal,
  Package,
  Palette,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings as SettingsIcon,
  ShoppingBag,
  SlidersHorizontal,
  Sun,
  Truck,
  Upload,
  UserRound,
  Users,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CREDIT } from "@shared/credits";
import Operations from "./Operations";
import Details, { OrderPage } from "./Details";
import Team from "./Team";
import StyleGuide from "./StyleGuide";
const ReportCharts = lazy(() => import("./ReportCharts"));
import "../styles/workspace.css";

const API = "/api/v1";

type Data = Record<string, any>;
type QueryState = { data?: any; isLoading: boolean; isError: boolean; error: Error | null; refetch: () => void };

async function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message || body?.message || `Request failed (${response.status})`);
  return body as T;
}

function useApiQuery<T = any>(key: string, path: string, enabled = true): QueryState & { data?: T } {
  const query = useQuery<T, Error>({ queryKey: [key, path], queryFn: () => api<T>(path), enabled, retry: 1, staleTime: 20_000 });
  return { data: query.data, isLoading: query.isLoading, isError: query.isError, error: query.error, refetch: () => void query.refetch() };
}

function unwrap(value: any, key?: string): any {
  if (value == null) return undefined;
  if (key && value[key] !== undefined) return value[key];
  if (value.data !== undefined) return value.data;
  return value;
}
function list(value: any, key?: string): any[] {
  const candidate = unwrap(value, key);
  if (Array.isArray(candidate)) return candidate;
  if (Array.isArray(candidate?.items)) return candidate.items;
  if (Array.isArray(candidate?.rows)) return candidate.rows;
  return [];
}
function money(value: any) {
  const paise = Number(value ?? 0);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(paise / 100);
}
function initials(value: any) {
  return String(value || "P").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}
function dateLabel(value: any) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(date);
}
function todayLabel() { return new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
}

const NAV = [
  { label: "Today", path: "/app", icon: LayoutDashboard },
  { label: "Review", path: "/app/review", icon: AlertCircle, badge: true },
  { label: "Orders", path: "/app/orders", icon: ClipboardList },
  { label: "Retailers", path: "/app/retailers", icon: Users },
  { label: "Catalog", path: "/app/catalog", icon: Package },
  { label: "Runs", path: "/app/runs", icon: Truck },
  { label: "Reports", path: "/app/reports", icon: BarChart3 },
];
const MORE_NAV = [
  { label: "Simulator", path: "/app/simulator", icon: MessageCircle },
  { label: "Tally", path: "/app/tally", icon: FileSpreadsheet },
  { label: "Activity", path: "/app/activity", icon: ActivityIcon },
  { label: "Settings", path: "/app/settings", icon: SettingsIcon },
];
const TOOLS_NAV = [
  { label: "Prices", path: "/app/prices", icon: SlidersHorizontal },
  { label: "Beats", path: "/app/beats", icon: Truck },
  { label: "Message templates", path: "/app/messages", icon: MessageCircle },
  { label: "Team", path: "/app/team", icon: Users },
];
const ADMIN_NAV = [
  { label: "Console", path: "/admin/console", icon: LayoutDashboard },
  { label: "Distributors", path: "/admin/distributors", icon: Users },
  { label: "Plans", path: "/admin/plans", icon: ClipboardList },
  { label: "Dictionaries", path: "/admin/dictionaries", icon: BookOpen },
  { label: "Watermark", path: "/admin/watermark", icon: Palette },
  { label: "System", path: "/admin/system", icon: SettingsIcon },
];
function roleOf(user: any): string { return String(user?.role || user?.membership?.role || "").toLowerCase().replace(/[_-]+/g, " ").trim(); }
function isAdmin(user: any): boolean { return roleOf(user) === "platform admin" || roleOf(user) === "admin"; }
function isOwner(user: any): boolean { return roleOf(user) === "owner"; }
function isDesk(user: any): boolean { return roleOf(user) === "order desk"; }
function canSeePath(user: any, path: string): boolean {
  if (isAdmin(user)) return path.startsWith("/admin/");
  const role = roleOf(user);
  if (role === "salesman") return ["/app", "/app/orders", "/app/retailers", "/app/catalog", "/app/reports", "/app/simulator"].includes(path);
  if (path === "/app/review") return role === "owner" || role === "order desk";
  if (path === "/app/simulator") return role !== "delivery manager" && role !== "accounts";
  if (path === "/app/settings" || path === "/app/team") return role === "owner";
  if (path === "/app/prices") return ["owner", "order desk", "delivery manager", "salesman", "accounts"].includes(role);
  if (path === "/app/beats") return ["owner", "order desk", "delivery manager", "salesman", "accounts"].includes(role);
  if (path === "/app/messages") return ["owner", "order desk", "delivery manager", "salesman", "accounts"].includes(role);
  if (path === "/app/runs") return role !== "salesman";
  return path.startsWith("/app/");
}
function businessNav(user: any) {
  const primary = NAV.filter((item) => canSeePath(user, item.path));
  const more = MORE_NAV.filter((item) => canSeePath(user, item.path));
  const tools = TOOLS_NAV.filter((item) => canSeePath(user, item.path));
  return { primary, more, tools };
}

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className={`patti-logo ${compact ? "patti-logo--compact" : ""}`} aria-label="Patti home"><span className="patti-mark"><span /> <i /> <b /></span>{!compact && <span><strong>Patti</strong><small>Order desk</small></span>}</div>;
}
function Credit() { return <div className="workspace-credit"><a href={CREDIT.url} target="_blank" rel="noreferrer">{CREDIT.line}</a><span><a href={CREDIT.contact.link} target="_blank" rel="noreferrer">{CREDIT.contact.label}: {CREDIT.contact.whatsapp}</a></span></div>; }
function StatusPill({ status, label }: { status?: string; label?: string }) {
  const value = String(label || status || "Waiting");
  const tone = value.toLowerCase().replace(/[\s_]+/g, "-").replace("needs-", "");
  return <span className={`status-pill status-pill--${tone}`}><span className="status-dot" />{value}</span>;
}
function Button({ children, variant = "primary", icon: Icon, disabled, onClick, type = "button", className = "" }: any) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`patti-button patti-button--${variant} ${className}`}>{Icon && <Icon size={17} strokeWidth={1.8} />}{children}</button>;
}
function ErrorState({ error, retry }: { error?: Error | null; retry?: () => void }) {
  return <div className="state-box state-box--error"><AlertCircle size={20} /><div><strong>Couldn’t load this view</strong><p>{error?.message || "The server did not return a response."}</p>{retry && <button className="text-button" onClick={retry}>Try again</button>}</div></div>;
}
function EmptyState({ icon: Icon = Inbox, title, text, action }: { icon?: any; title: string; text: string; action?: React.ReactNode }) {
  return <div className="state-box"><Icon size={23} /><div><strong>{title}</strong><p>{text}</p>{action}</div></div>;
}
function LoadingState({ label = "Loading live workspace data…" }: { label?: string } = {}) { return <div className="state-box state-box--loading"><Loader2 className="spin" size={20} /><span>{label}</span></div>; }
function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: React.ReactNode }) {
  return <header className="page-header"><div><div className="eyebrow">{eyebrow || "Patti workspace"}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="page-actions">{actions}</div>}</header>;
}

function Sidebar({ collapsed, onToggle, path, onNavigate, user, unread }: any) {
  const role = user?.role || user?.membership?.role || "Order desk";
  const admin = isAdmin(user);
  const nav = admin ? { primary: ADMIN_NAV, more: [], tools: [] } : businessNav(user);
  const distributorName = user?.distributorName || user?.distributor?.name || user?.workspace?.name || "Distributor workspace";
  const distributorTown = user?.distributor?.town || user?.town || "Town not set";
  return <aside className={`workspace-sidebar ${collapsed ? "is-collapsed" : ""}`}>
    <div className="sidebar-top"><Logo compact={collapsed} /><button className="icon-button sidebar-toggle" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button></div>
    <div className="workspace-switcher"><div className="workspace-avatar">{initials(distributorName)}</div>{!collapsed && <div><strong>{admin ? "Platform console" : distributorName}</strong><span>{admin ? "All workspaces" : distributorTown}</span></div>}{!collapsed && <ChevronDown size={15} />}</div>
    <nav className="workspace-nav" aria-label="Workspace navigation">
      <div className="nav-label">{admin ? "Platform" : "Desk"}</div>
      {nav.primary.map(({ label, path: itemPath, icon: Icon, badge }: any) => <NavItem key={itemPath} label={label} path={itemPath} icon={Icon} active={path === itemPath || (itemPath !== "/app" && path.startsWith(itemPath))} collapsed={collapsed} badge={badge ? unread : undefined} onNavigate={onNavigate} />)}
      {!admin && nav.more.length > 0 && <><div className="nav-label nav-label--spaced">Workspace</div>{nav.more.map(({ label, path: itemPath, icon: Icon }: any) => <NavItem key={itemPath} label={label} path={itemPath} icon={Icon} active={path.startsWith(itemPath)} collapsed={collapsed} onNavigate={onNavigate} />)}</>}
      {!admin && nav.tools.length > 0 && <><div className="nav-label nav-label--spaced">Tools</div>{nav.tools.map(({ label, path: itemPath, icon: Icon }: any) => <NavItem key={itemPath} label={label} path={itemPath} icon={Icon} active={path.startsWith(itemPath)} collapsed={collapsed} onNavigate={onNavigate} />)}</>}
    </nav>
    <div className="sidebar-bottom"><button className="sidebar-help" onClick={() => onNavigate("/app/about")}><HelpCircle size={18} />{!collapsed && <span>About Patti</span>}</button>{!collapsed && <Credit />}</div>
  </aside>;
}
function NavItem({ label, path, icon: Icon, active, collapsed, badge, onNavigate }: any) { return <button className={`nav-item ${active ? "is-active" : ""}`} onClick={() => onNavigate(path)} title={collapsed ? label : undefined}><Icon size={18} strokeWidth={active ? 2.1 : 1.8} /><span>{!collapsed && label}</span>{!collapsed && badge > 0 && <em>{badge}</em>}{collapsed && badge > 0 && <b className="nav-badge-dot" />}</button>; }

function Topbar({ onMenu, onTheme, theme, onSimulator, onSearch, onLogout, user, canSimulator }: any) {
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className="workspace-topbar"><button className="mobile-menu icon-button" onClick={onMenu} aria-label="Open navigation"><Menu size={20} /></button><div className="topbar-search"><Search size={17} /><input aria-label="Search workspace" placeholder="Search orders, shops, SKUs" onFocus={onSearch} readOnly /><kbd><Command size={12} /> K</kbd></div><div className="topbar-actions">{canSimulator && <Button variant="quiet" icon={MessageCircle} onClick={onSimulator}>Open simulator</Button>}<div className="topbar-popover-wrap"><button className="icon-button has-notice" aria-label="Notifications" onClick={() => setNoticeOpen((open) => !open)}><Bell size={19} /><span /></button>{noticeOpen && <div className="topbar-popover"><strong>Notifications</strong><p>Review alerts and sync failures appear in Activity.</p><button className="text-button" onClick={() => setNoticeOpen(false)}>Dismiss</button></div>}</div><button className="theme-button" onClick={onTheme} aria-label="Toggle theme">{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button><div className="topbar-popover-wrap"><button className="topbar-user" onClick={() => setMenuOpen((open) => !open)}><span className="user-avatar">{initials(user?.name || user?.email)}</span><span className="topbar-user-name">{user?.name || user?.email || "Order desk"}</span><ChevronDown size={14} /></button>{menuOpen && <div className="topbar-popover topbar-popover--user"><strong>{user?.role || "Workspace member"}</strong><span>{user?.email || "Signed in"}</span><button className="text-button" onClick={onLogout}><LogOut size={14} /> Log out</button></div>}</div></div></header>;
}

function Today({ user }: { user: any }) {
  const query = useApiQuery<Data>("dashboard", "/dashboard");
  const ordersQuery = useApiQuery<Data>("today-orders", "/orders?limit=8");
  const dashboard = unwrap(query.data) || {};
  const orders = list(ordersQuery.data, "orders");
  const kpis = dashboard.kpis || dashboard.metrics || {};
  const review = Number(kpis.openReview ?? kpis.review ?? dashboard.reviewCount ?? 0);
  const [selectedId, setSelectedId] = useState("");
  const selectedOrder = orders.find((order: any) => order.id === selectedId) || orders[0];
  const detailQuery = useApiQuery<Data>("today-order-detail", selectedOrder?.id ? `/orders/${encodeURIComponent(selectedOrder.id)}` : "/orders/none", Boolean(selectedOrder?.id));
  const detail = unwrap(detailQuery.data, "order") || selectedOrder;
  const queryClient = useQueryClient();
  const action = useMutation({ mutationFn: ({ id, value }: { id: string; value: string }) => api(`/orders/${id}/action`, { method: "POST", body: JSON.stringify({ action: value }) }), onSuccess: async (_data, variables) => { await Promise.all([queryClient.invalidateQueries({ queryKey: ["dashboard"] }), queryClient.invalidateQueries({ queryKey: ["today-orders"] }), queryClient.invalidateQueries({ queryKey: ["today-order-detail", `/orders/${encodeURIComponent(variables.id)}`] }), queryClient.invalidateQueries({ queryKey: ["orders"] })]); } });
  useEffect(() => { if (!selectedId && orders[0]?.id) setSelectedId(orders[0].id); else if (selectedId && !orders.some((order: any) => order.id === selectedId)) setSelectedId(orders[0]?.id || ""); }, [orders, selectedId]);
  const canAct = isOwner(user) || isDesk(user);
  const canPack = isOwner(user);
  return <div className="page-stack"><PageHeader eyebrow={todayLabel()} title="Good morning, keep the desk moving." description="A focused view of orders that need a human decision today." actions={<Button icon={RefreshCw} variant="quiet" onClick={() => { void query.refetch(); void ordersQuery.refetch(); }}>Refresh</Button>} />
    <section className="kpi-grid" aria-label="Today’s key metrics">
      <Kpi label="Orders today" value={kpis.ordersToday ?? kpis.orders ?? "—"} note={kpis.ordersChange ? `${kpis.ordersChange} vs yesterday` : "Live from the order desk"} icon={ClipboardList} tone="green" />
      <Kpi label="Awaiting confirmation" value={kpis.awaitingConfirmation ?? kpis.awaiting ?? "—"} note="Shop confirmation is next" icon={Clock3} tone="amber" />
      <Kpi label="Needs review" value={review || "—"} note={review ? "Fastest win on the desk" : "Queue is clear"} icon={AlertCircle} tone="orange" />
      <Kpi label="Confirmed value" value={kpis.confirmedValuePaise != null ? money(kpis.confirmedValuePaise) : "—"} note={`${kpis.confirmedOrders ?? 0} confirmed orders`} icon={Zap} tone="blue" />
    </section>
    <div className="split-workbench"><section className="panel inbox-panel"><div className="panel-heading"><div><h2>Live inbox</h2><p>Latest conversations and order state</p></div><button className="text-button" onClick={() => window.location.assign("/app/orders")}>View all <ArrowRight size={15} /></button></div>{query.isLoading || ordersQuery.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : ordersQuery.isError ? <ErrorState error={ordersQuery.error} retry={ordersQuery.refetch} /> : orders.length === 0 ? <EmptyState icon={Inbox} title="No live orders yet" text="New voice notes and texts will appear here as the simulator or WhatsApp adapter receives them." action={<button className="text-button" onClick={() => window.location.assign("/app/simulator")}>Open simulator <ArrowRight size={14} /></button>} /> : <div className="inbox-list">{orders.slice(0, 8).map((order: any, index) => <button key={order.id || index} className={`inbox-row ${selectedOrder?.id === order.id ? "is-selected" : ""}`} onClick={() => setSelectedId(order.id)}><span className={`inbox-type inbox-type--${order.source || "text"}`}>{order.source === "voice" ? <Volume2 size={16} /> : <MessageCircle size={16} />}</span><span className="inbox-copy"><strong>{order.retailer?.shopName || order.retailerName || order.shopName || "Retailer conversation"}</strong><span>{order.lastMessage || order.transcript || order.summary || "Order conversation"}</span></span><span className="inbox-meta"><StatusPill status={order.status} label={order.statusLabel || order.status || "Waiting"} /><small>{dateLabel(order.updatedAt || order.createdAt)}</small></span></button>)}</div>}</section>
      <section className="panel detail-panel">{!selectedOrder ? <div className="detail-empty"><ClipboardList size={28} /><h2>Select an order</h2><p>Choose a conversation to inspect its transcript, lines and confirmation state.</p></div> : detailQuery.isLoading ? <LoadingState /> : detailQuery.isError ? <ErrorState error={detailQuery.error} retry={detailQuery.refetch} /> : <>{action.isError && <div className="state-box state-box--error" role="alert"><AlertCircle size={20} /><div><strong>Order action failed</strong><p>{action.error?.message || "The order could not be updated."}</p></div></div>}<OrderDetail order={detail} onAction={(value: string) => action.mutate({ id: selectedOrder.id, value })} pending={action.isPending} canAct={canAct} canPack={canPack} /></>}</section></div>
  </div>;
}
function Kpi({ label, value, note, icon: Icon, tone }: any) { return <article className={`kpi-card kpi-card--${tone}`}><div className="kpi-top"><span>{label}</span><Icon size={18} /></div><strong>{value}</strong><small>{note}</small></article>; }
function OrderDetail({ order, onAction, pending, canAct, canPack }: any) {
  const lines = list(order, "lines");
  return <div className="order-detail"><div className="detail-head"><div><span className="mono-id">{order.code || order.id || "ORDER"}</span><h2>{order.retailer?.shopName || order.retailerName || order.shopName || "Retailer order"}</h2><p>{order.retailer?.ownerName || order.ownerName || "Retailer"} · {order.retailer?.beatName || order.retailer?.beat || order.beatName || "Beat not set"}</p></div><StatusPill status={order.status} label={order.statusLabel || order.status || "Awaiting confirmation"} /></div><div className="transcript-box"><div className="section-label"><Headphones size={15} /> {order.source === "voice" ? "Voice note transcript" : "Incoming message"}<span>{order.language || order.retailer?.language || "English"}</span></div><p className="transcript-text">{order.transcript || order.lastMessage || order.message || order.messages?.[0]?.body || "Transcript will appear when understanding completes."}</p><div className="waveform" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div><div className="detail-lines"><div className="section-label"><Package size={15} /> Matched lines <span>{lines.length || "—"}</span></div>{lines.length ? lines.map((line: any, index) => <div className="line-row" key={line.id || index}><span><strong>{line.quantity ?? "?"} {line.unit || ""}</strong> {line.sku?.name || line.skuName || line.mentionText || "Unmatched item"}<small>{line.sku?.packSize || line.packSize || line.skuCode || "SKU pending"}</small></span><span>{line.lineTotalPaise != null ? money(line.lineTotalPaise) : line.pricePaise != null ? money(line.pricePaise) : "Price pending"}</span></div>) : <p className="muted-copy">Line items are being understood from the message.</p>}</div><div className="detail-total"><span>Total</span><strong>{order.totalPaise != null ? money(order.totalPaise) : order.total != null ? money(order.total) : "—"}</strong></div><div className="detail-actions"><Button variant="quiet" onClick={() => window.location.assign(`/app/orders/${order.id}`)}>Open order</Button>{canAct && <Button disabled={pending} onClick={() => onAction(order.status === "confirmed" && canPack ? "pack" : "request_confirmation")}>{pending && <Loader2 className="spin" size={16} />}{order.status === "confirmed" && canPack ? "Mark packed" : "Request confirmation"}</Button>}</div></div>;
}

function Review() {
  const query = useApiQuery<Data>("review", "/review");
  const items = list(query.data, "items");
  const [selected, setSelected] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedSku, setSelectedSku] = useState("");
  const [aliasApproved, setAliasApproved] = useState(false);
  const [audioHint, setAudioHint] = useState("");
  const queryClient = useQueryClient();
  const item = items[selected];
  const catalogPath = search.trim() ? `/catalog?search=${encodeURIComponent(search.trim().slice(0, 100))}&limit=20` : "/catalog?limit=20";
  const catalogQuery = useApiQuery<Data>("review-catalog", catalogPath);
  const candidates = list(catalogQuery.data, "skus").filter((candidate: any) => !search.trim() || `${candidate.name || ""} ${candidate.code || ""} ${(candidate.aliases || []).join(" ")}`.toLowerCase().includes(search.toLowerCase())).slice(0, 6);
  const resolve = useMutation({ mutationFn: ({ id, skuId, approveAlias, aliasText }: any) => api(`/review/${id}/resolve`, { method: "POST", body: JSON.stringify({ skuId, action: approveAlias ? "approve_alias" : "resolve", aliasText }) }), onSuccess: () => { setSearch(""); setSelectedSku(""); setAliasApproved(false); void queryClient.invalidateQueries({ queryKey: ["review"] }); }, onError: () => undefined });
  useEffect(() => { setSearch(""); setSelectedSku(""); setAliasApproved(false); setAudioHint(""); }, [item?.id]);
  useEffect(() => { const handler = (event: KeyboardEvent) => { if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return; if (event.key.toLowerCase() === "n") setSelected((current) => Math.min(current + 1, Math.max(items.length - 1, 0))); if (event.key.toLowerCase() === "r" && item && selectedSku && !resolve.isPending) resolve.mutate({ id: item.id, skuId: selectedSku, approveAlias: aliasApproved, aliasText: item.line?.mentionText }); }; window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler); }, [aliasApproved, item, items.length, resolve, selectedSku]);
  return <div className="page-stack"><PageHeader eyebrow="Human-in-the-loop matching" title="Review desk" description="One unsure mention at a time. Choose the right SKU, then approve the learning only when you’re certain." actions={<span className="queue-counter"><AlertCircle size={15} /> {items.length} in queue</span>} />{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : !item ? <EmptyState icon={CheckCircle2} title="Review queue is clear" text="Low-confidence lines will land here with their transcript context." /> : <div className="review-layout"><aside className="review-queue panel">{items.map((entry: any, index) => <button key={entry.id || index} className={`review-queue-row ${index === selected ? "is-selected" : ""}`} onClick={() => setSelected(index)}><span className="review-index">{index + 1}</span><span><strong>{entry.retailer?.shopName || entry.retailerName || "Retailer"}</strong><small>{entry.mentionText || entry.transcriptSpan || entry.line?.mentionText || "Unmatched mention"}</small></span><StatusPill label={entry.confidence || "Low"} /></button>)}</aside><section className="review-card panel"><div className="review-card-top"><span className="mono-id">{item.id || "REVIEW"}</span><StatusPill label={item.confidence || "Low confidence"} /><span className="review-hotkey">R to resolve · N next</span></div><div className="review-mention"><span className="eyebrow">Mention from {item.retailer?.shopName || item.retailerName || "retailer"}</span><h2>“{item.mentionText || item.text || item.line?.mentionText || "Unmatched product mention"}”</h2><p>{item.transcript || item.messageText || "Use the transcript context to resolve this item."}</p>{item.audioUrl || item.mediaUrl ? <button className="audio-control" onClick={() => void new Audio(item.audioUrl || item.mediaUrl).play()}><Play size={17} fill="currentColor" /> Play from mention <span className="audio-time">{item.durationS ? `${item.durationS}s` : "Audio"}</span></button> : <p className="picker-hint">Transcript fixture · no audio URL was provided for this review item.</p>}{audioHint && <p className="picker-hint">{audioHint}</p>}</div><div className="review-picker"><div className="section-label"><Search size={15} /> Pick the matching SKU</div><input value={search} onChange={(event) => { setSearch(event.target.value.slice(0, 100)); setSelectedSku(""); }} placeholder="Search by SKU, alias or script" autoFocus />{candidates.length > 0 ? <div className="candidate-list">{candidates.map((candidate: any, index) => <button key={candidate.id || index} className="candidate-row" onClick={() => { setSelectedSku(candidate.id); setSearch(candidate.name || candidate.code || ""); }}><span><strong>{candidate.name}</strong><small>{candidate.code} · {candidate.packSize || candidate.unit || "Pack size not set"}</small></span><ArrowRight size={16} /></button>)}</div> : <p className="picker-hint">Search the distributor catalog by name, alias or SKU code.</p>}{selectedSku && <p className="picker-hint">Chosen SKU: <strong>{candidates.find((candidate: any) => candidate.id === selectedSku)?.name || selectedSku}</strong></p>}</div><label className="check-line"><input type="checkbox" checked={aliasApproved} onChange={(event) => setAliasApproved(event.target.checked)} /> Approve this phrase as a new alias for this SKU</label>{resolve.isError && <div className="state-box state-box--error" role="alert"><AlertCircle size={18} /><p>{resolve.error?.message || "The review item could not be resolved."}</p></div>}<div className="review-actions"><Button variant="quiet" onClick={() => setSelected((current) => Math.min(current + 1, items.length - 1))}>Skip for now</Button><Button disabled={!selectedSku || resolve.isPending} onClick={() => resolve.mutate({ id: item.id, skuId: selectedSku, approveAlias: aliasApproved, aliasText: item.line?.mentionText })}>{resolve.isPending && <Loader2 className="spin" size={16} />}Resolve item</Button></div></section></div>}</div>;
}

function Orders() {
  const query = useApiQuery<Data>("orders", "/orders");
  const orders = list(query.data, "orders");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const exportCsv = () => { const rows = [["order", "retailer", "status", "totalPaise", "updatedAt"], ...orders.map((order: any) => [order.code || order.id || "", order.retailer?.shopName || order.retailerName || "", order.status || "", order.totalPaise ?? order.total ?? 0, order.updatedAt || order.createdAt || ""])]; const blob = new Blob([rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "patti-orders.csv"; link.click(); URL.revokeObjectURL(url); };
  const filtered = orders.filter((order: any) => (status === "all" || order.status === status) && `${order.retailer?.shopName || order.retailerName || order.shopName || ""} ${order.retailer?.beat || order.retailer?.beatName || order.beat || order.beatName || ""} ${order.id || ""}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="page-stack"><PageHeader eyebrow="Order desk" title="Orders" description="Every order, from first mention to Tally sync." actions={<Button icon={FileDown} variant="quiet" onClick={exportCsv}>Export</Button>} /><section className="panel table-panel"><div className="table-toolbar"><div className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by shop or order ID" /></div><div className="filter-row"><select aria-label="Filter orders by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="awaiting_confirmation">Awaiting confirmation</option><option value="confirmed">Confirmed</option><option value="needs_review">Needs review</option><option value="delivered">Delivered</option></select><button className="icon-button" onClick={() => setStatus("all")} aria-label="Clear order status filter"><SlidersHorizontal size={17} /></button></div></div>{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : filtered.length === 0 ? <EmptyState icon={ClipboardList} title="No orders match these filters" text="Try a different status or search term." /> : <div className="data-table-wrap" tabIndex={0} role="region" aria-label="Scrollable data table"><table className="data-table"><thead><tr><th>Order</th><th>Retailer</th><th>Source</th><th>Status</th><th>Value</th><th>Updated</th><th /></tr></thead><tbody>{filtered.map((order: any, index) => <tr key={order.id || index} onClick={() => window.location.assign(`/app/orders/${order.id}`)}><td><strong className="mono-id">{order.code || order.id || "—"}</strong></td><td><strong>{order.retailer?.shopName || order.retailerName || order.shopName || "—"}</strong><small>{order.beatName || order.retailer?.beatName || "Beat not set"}</small></td><td><span className="source-label">{order.source === "voice" ? <Volume2 size={15} /> : <MessageCircle size={15} />}{order.source || "text"}</span></td><td><StatusPill label={order.statusLabel || order.status || "Waiting"} /></td><td className="money-cell">{money(order.total ?? order.totalPaise)}</td><td className="muted-cell">{dateLabel(order.updatedAt || order.createdAt)}</td><td><ChevronRight size={16} /></td></tr>)}</tbody></table></div>}</section></div>;
}

function Catalog({ user }: { user: any }) {
  const query = useApiQuery<Data>("catalog", "/catalog");
  const skus = list(query.data, "skus");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const create = useMutation({ mutationFn: () => api("/catalog", { method: "POST", body: JSON.stringify({ name, code }) }), onSuccess: () => { setName(""); setCode(""); setShowCreate(false); void query.refetch(); } });
  const exportCsv = () => { const rows = [["code", "name", "brand", "packSize", "stockStatus"], ...skus.map((sku: any) => [sku.code || "", sku.name || "", sku.brand || "", sku.packSize || "", sku.stockStatus || ""])]; const blob = new Blob([rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "patti-catalog.csv"; link.click(); URL.revokeObjectURL(url); };
  const importCsv = async (file?: File) => { if (!file) return; setImporting(true); try { const lines = (await file.text()).split(/\r?\n/).filter(Boolean); const headers = (lines.shift() || "").split(",").map((header) => header.trim().toLowerCase()); for (const line of lines) { const cells = line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "")); const row = Object.fromEntries(headers.map((header, index) => [header, cells[index] || ""])); if (row.code && row.name) await api("/catalog", { method: "POST", body: JSON.stringify({ code: row.code, name: row.name, brand: row.brand || undefined, packSize: row.packsize || row.pack_size || undefined }) }); } await query.refetch(); } finally { setImporting(false); if (fileRef.current) fileRef.current.value = ""; } };
  const filtered = skus.filter((sku: any) => `${sku.name || ""} ${sku.code || ""} ${sku.brand || ""}`.toLowerCase().includes(search.toLowerCase()));
  const canEdit = isOwner(user) || isDesk(user);
  return <div className="page-stack"><PageHeader eyebrow="Product truth" title="Catalog" description="SKUs, pack sizes, aliases and prices that keep matching honest." actions={<>{canEdit && <><input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => void importCsv(event.target.files?.[0])} /><Button variant="quiet" icon={Upload} onClick={() => fileRef.current?.click()} disabled={importing}>{importing ? "Importing…" : "Import CSV"}</Button><Button icon={Plus} onClick={() => setShowCreate(true)}>Add SKU</Button></>}<Button variant="quiet" icon={FileDown} onClick={exportCsv}>Export</Button></>} />{showCreate && canEdit && <InlineForm title="Add a SKU" onCancel={() => setShowCreate(false)} onSubmit={(event: any) => { event.preventDefault(); create.mutate(); }} pending={create.isPending}><label>SKU code<input value={code} onChange={(event) => setCode(event.target.value)} required placeholder="e.g. SG-OIL-1L" /></label><label>Product name<input value={name} onChange={(event) => setName(event.target.value)} required placeholder="Product name and pack" /></label></InlineForm>}<section className="panel table-panel"><div className="table-toolbar"><div><h2>Active SKUs</h2><p>{skus.length ? `${skus.length} products in this workspace` : "Catalog from the distributor API"}</p></div><div className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, alias or code" /></div></div>{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : filtered.length === 0 ? <EmptyState icon={Package} title="No catalog items found" text="Import a CSV or add a SKU to start matching shop language." /> : <div className="data-table-wrap" tabIndex={0} role="region" aria-label="Scrollable data table"><table className="data-table"><thead><tr><th>SKU</th><th>Product</th><th>Pack</th><th>Price</th><th>Stock</th><th>Aliases</th></tr></thead><tbody>{filtered.map((sku: any, index) => <tr key={sku.id || index}><td><strong className="mono-id">{sku.code || sku.id}</strong></td><td><strong>{sku.name}</strong><small>{sku.brand || sku.category || ""}</small></td><td>{sku.packSize || sku.pack_size || "—"}</td><td className="money-cell">{money(sku.price ?? sku.pricePaise)}</td><td><StatusPill label={sku.stockStatus || (sku.inStock === false ? "Out of stock" : "In stock")} /></td><td>{sku.aliasCount ?? (Array.isArray(sku.aliases) ? sku.aliases.length : "—")}</td></tr>)}</tbody></table></div>}</section></div>;
}
function InlineForm({ title, onCancel, onSubmit, pending, children }: any) { return <form className="inline-form panel" onSubmit={onSubmit}><div><h2>{title}</h2><p>Keep the record small; aliases and prices can be added after saving.</p></div><div className="inline-form-fields">{children}</div><div className="inline-form-actions"><Button variant="quiet" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={pending}>{pending && <Loader2 className="spin" size={16} />}Save</Button></div></form>; }

function Retailers({ user }: { user: any }) {
  const query = useApiQuery<Data>("retailers", "/retailers");
  const retailers = list(query.data, "retailers");
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const queryClient = useQueryClient();
  const create = useMutation({ mutationFn: (payload: Data) => api("/retailers", { method: "POST", body: JSON.stringify(payload) }), onSuccess: () => { setShowCreate(false); void queryClient.invalidateQueries({ queryKey: ["retailers"] }); } });
  const filtered = retailers.filter((r: any) => `${r.shopName || ""} ${r.ownerName || ""} ${r.phone || ""}`.toLowerCase().includes(search.toLowerCase()));
  const canCreate = isOwner(user) || isDesk(user);
  return <div className="page-stack"><PageHeader eyebrow="Retail network" title="Retailers" description="Opted-in shops, usual orders and the beat they belong to." actions={canCreate ? <Button icon={Plus} onClick={() => setShowCreate(true)}>Add retailer</Button> : undefined} />{showCreate && canCreate && <InlineForm title="Add a retailer" onCancel={() => setShowCreate(false)} pending={create.isPending} onSubmit={(event: any) => { event.preventDefault(); const form = new FormData(event.currentTarget); create.mutate({ shopName: form.get("shopName"), phone: form.get("phone"), ownerName: form.get("ownerName") || undefined }); }}><label>Shop name<input name="shopName" required placeholder="e.g. Lakshmi Stores" /></label><label>WhatsApp number<input name="phone" required inputMode="tel" placeholder="+91" /></label><label>Owner name (optional)<input name="ownerName" placeholder="Owner name" /></label></InlineForm>}<div className="retailer-grid">{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : filtered.length === 0 ? <EmptyState icon={ShoppingBag} title="No retailers found" text="Retailers will show here after the distributor API returns their workspace list." /> : filtered.map((retailer: any, index) => <article className="retailer-card panel" key={retailer.id || index}><div className="retailer-card-top"><span className="retailer-avatar">{initials(retailer.shopName || retailer.ownerName)}</span><button className="icon-button" onClick={() => navigate(`/app/retailers/${retailer.id}`)} aria-label={`Open ${retailer.shopName || "retailer"} profile`}><MoreHorizontal size={18} /></button></div><h2>{retailer.shopName || "Unnamed shop"}</h2><p>{retailer.ownerName || "Owner not set"} · {retailer.phone || "No number"}</p><div className="retailer-meta"><span>{retailer.beatName || retailer.beat || "Beat not set"}</span><span>Tier {retailer.tier || "—"}</span></div><div className="retailer-footer"><span>Last order <strong>{dateLabel(retailer.lastOrderAt || retailer.last_ordered_at)}</strong></span><button className="text-button" onClick={() => navigate(`/app/retailers/${retailer.id}`)}>View profile <ArrowRight size={14} /></button></div></article>)}</div></div>;
}

function Runs({ user }: { user: any }) {
  const query = useApiQuery<Data>("runs", "/runs");
  const runs = list(query.data, "runs");
  const create = useMutation({ mutationFn: () => api("/runs/plan", { method: "POST", body: JSON.stringify({ deliveryDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10) }) }), onSuccess: () => void query.refetch() });
  const canPlan = isOwner(user) || roleOf(user) === "delivery manager";
  return <div className="page-stack"><PageHeader eyebrow="Tomorrow’s movement" title="Delivery runs" description="Group confirmed orders by beat, load by capacity, then hand the phone to the driver." actions={canPlan ? <Button icon={Plus} onClick={() => create.mutate()} disabled={create.isPending}>{create.isPending ? "Planning…" : "Plan tomorrow’s runs"}</Button> : undefined} />{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : runs.length === 0 ? <EmptyState icon={Truck} title="No runs planned" text="Plan a run when confirmed orders are ready for tomorrow’s delivery." /> : <div className="run-grid">{runs.map((run: any, index) => <article className="run-card panel" key={run.id || index}><div className="run-card-head"><span className="mono-id">{run.code || run.id}</span><StatusPill label={run.status || "Planned"} /></div><h2>{run.vehicleName || run.vehicle || "Vehicle not assigned"}</h2><p>{run.date || "Delivery date not set"} · {run.driverName || "Driver not assigned"}</p><div className="capacity"><div><span>Capacity</span><strong>{run.capacityUsed ?? "—"} / {run.capacity ?? "—"}</strong></div><div className="capacity-track"><span style={{ width: `${Math.min(Number(run.capacityPercent || 0), 100)}%` }} /></div></div><div className="run-stats"><span><strong>{run.stopCount ?? "—"}</strong> stops</span><span><strong>{run.orderCount ?? "—"}</strong> orders</span><span><strong>{run.beatName || "—"}</strong> beat</span></div><Button variant="quiet" onClick={() => window.location.assign(`/app/runs/${run.id}`)}>Open run <ArrowRight size={15} /></Button></article>)}</div>}</div>;
}

function Tally() {
  const query = useApiQuery<Data>("tally", "/tally");
  const rows = list(query.data, "syncs");
  const queryClient = useQueryClient();
  const retry = useMutation({ mutationFn: (id: string) => api(`/tally/${id}/retry`, { method: "POST" }), onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["tally"] }) });
  return <div className="page-stack"><PageHeader eyebrow="Accounts" title="Tally sync" description="Simulated by default. Every post is visible, retryable and never silently marked as sent." actions={<Button icon={RefreshCw} variant="quiet" onClick={() => query.refetch()}>Refresh log</Button>} /><section className="panel table-panel"><div className="integration-banner"><span className="integration-icon"><FileSpreadsheet size={20} /></span><div><strong>Tally bridge · Simulator mode</strong><p>No live vouchers are posted until the distributor connects a bridge.</p></div><StatusPill label="Simulated" /></div>{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : rows.length === 0 ? <EmptyState icon={FileSpreadsheet} title="No sync history" text="Confirmed orders will appear here when they are posted to the simulated Tally bridge." /> : <div className="data-table-wrap" tabIndex={0} role="region" aria-label="Scrollable data table"><table className="data-table"><thead><tr><th>Order</th><th>Status</th><th>Attempts</th><th>Response</th><th /></tr></thead><tbody>{rows.map((row: any, index) => <tr key={row.id || index}><td className="mono-id">{row.orderCode || row.orderId}</td><td><StatusPill label={row.status || "Pending"} /></td><td>{row.attempts ?? 0}</td><td>{row.responseSummary || "—"}</td><td>{String(row.status).toLowerCase() === "failed" && <button className="text-button" onClick={() => retry.mutate(row.id)} disabled={retry.isPending}><RotateCcw size={14} /> Retry</button>}</td></tr>)}</tbody></table></div>}</section></div>;
}

function Reports() {
  const query = useApiQuery<Data>("reports", "/reports");
  const report = unwrap(query.data) || {};
  const trend = list(report, "byStatus");
  const byBeat = list(report, "bySource");
  return <div className="page-stack"><PageHeader eyebrow="Signals for the owner" title="Reports" description="Trends that help the desk decide where to follow up next." actions={<span className="pill">All seeded data</span>} />{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : trend.length === 0 && byBeat.length === 0 ? <EmptyState icon={BarChart3} title="Reports will appear after orders land" text="The charts use live order, beat and SKU data from this distributor workspace." /> : <Suspense fallback={<LoadingState />}><ReportCharts trend={trend} byBeat={byBeat} /></Suspense>}</div>;
}

function Simulator() {
  const retailerQuery = useApiQuery<Data>("sim-retailers", "/retailers");
  const fixtureQuery = useApiQuery<Data>("sim-fixtures", "/simulator/fixtures");
  const retailers = list(retailerQuery.data, "retailers");
  const fixtures = list(fixtureQuery.data, "fixtures");
  const [retailerId, setRetailerId] = useState("");
  const [text, setText] = useState("");
  const [fixture, setFixture] = useState("");
  const [recording, setRecording] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const loadMessages = useCallback(async () => { if (!retailerId) { setMessages([]); return; } try { setMessages(list(await api(`/simulator/messages?retailerId=${encodeURIComponent(retailerId)}`), "messages")); } catch { setMessages([]); } }, [retailerId]);
  const send = useMutation({ mutationFn: (payload: Data) => api("/simulator/send", { method: "POST", body: JSON.stringify({ retailerId, ...payload }) }), onSuccess: () => { setText(""); setFixture(""); void loadMessages(); } });
  useEffect(() => { void loadMessages(); }, [loadMessages]);
  const startRecording = async () => { if (!retailerId || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return; const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const recorder = new MediaRecorder(stream); chunks.current = []; mediaRecorder.current = recorder; recorder.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); }; recorder.onstop = () => { const blob = new Blob(chunks.current, { type: recorder.mimeType || "audio/webm" }); const reader = new FileReader(); reader.onloadend = () => { const result = String(reader.result || ""); const audioBase64 = result.includes(",") ? result.split(",")[1] : result; if (audioBase64) send.mutate({ audioBase64, audioMime: blob.type || "audio/webm" }); }; reader.readAsDataURL(blob); stream.getTracks().forEach((track) => track.stop()); }; recorder.start(); setRecording(true); };
  const stopRecording = () => { if (mediaRecorder.current?.state === "recording") mediaRecorder.current.stop(); mediaRecorder.current = null; setRecording(false); };
  const selectedRetailer = retailers.find((retailer: any) => retailer.id === retailerId);
  return <div className="page-stack simulator-page"><PageHeader eyebrow="Simulator · no real WhatsApp messages are sent" title="Try a shop conversation" description="Use the demo inbound pipeline. Record a browser voice note or type an order; no live WhatsApp adapter is connected." /><div className="simulator-layout"><section className="phone-frame"><div className="phone-notch" /><div className="phone-head"><span className="shop-avatar">{initials(selectedRetailer?.shopName || "Shop")}</span><div><strong>{selectedRetailer?.shopName || "Choose a shop"}</strong><small>Simulator conversation</small></div><MoreHorizontal size={18} /></div><div className="chat-thread">{messages.length === 0 ? <div className="chat-empty"><MessageCircle size={23} /><p>Pick a retailer to load their thread.</p></div> : messages.map((message: any, index) => <div key={message.id || index} className={`chat-bubble chat-bubble--${message.direction === "inbound" ? "shop" : "desk"}`}><span>{message.body || message.text || message.transcript || "Message"}</span><small>{dateLabel(message.createdAt)} {message.direction !== "inbound" && "✓✓"}</small></div>)}</div><div className="chat-compose"><button className={`record-button ${recording ? "is-recording" : ""}`} onMouseDown={() => void startRecording()} onMouseUp={stopRecording} onMouseLeave={stopRecording} onTouchStart={() => void startRecording()} onTouchEnd={stopRecording} aria-label={recording ? "Release to stop recording" : "Hold to record a voice note"}><Mic size={19} /></button><input value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && text.trim() && retailerId) send.mutate({ text }); }} placeholder="Type a shop order…" /><button className="send-button" onClick={() => send.mutate({ text })} disabled={!text.trim() || !retailerId || send.isPending} aria-label="Send message"><Send size={18} /></button></div></section><aside className="simulator-controls panel"><div className="section-label"><Users size={15} /> Act as a retailer</div><label>Shop conversation<select value={retailerId} onChange={(event) => setRetailerId(event.target.value)}><option value="">Select a seeded shop</option>{retailers.map((retailer: any) => <option key={retailer.id} value={retailer.id}>{retailer.shopName || retailer.name}</option>)}</select></label><div className="sim-note"><Zap size={16} /><p><strong>Safe by design</strong> Simulator messages use the same understanding, confirmation and audit path. Nothing is sent to a real number.</p></div><div className="fixture-section"><div className="section-label"><Volume2 size={15} /> Fixture voice notes</div><p>Choose a fixture from the API to test Kannada, Hindi or mixed-language orders.</p><select aria-label="Fixture voice note" value={fixture} onChange={(event) => setFixture(event.target.value)} disabled={!retailerId || fixtureQuery.isLoading}><option value="">Select a fixture</option>{fixtures.map((entry: any, index) => <option key={entry.id || entry.key || index} value={entry.id || entry.key}>{entry.label || entry.name || entry.id || entry.key}</option>)}</select><button className="fixture-button" disabled={!retailerId || !fixture || send.isPending} onClick={() => send.mutate({ fixture })}><Play size={15} /> Send fixture</button>{fixtureQuery.isError && <p className="picker-hint">Fixtures are not available from the backend yet.</p>}</div><div className="browser-recording"><div><strong>Browser recording</strong><span>Hold the microphone button while speaking</span></div><span className={`recording-state ${recording ? "is-live" : ""}`}>{recording ? "Recording" : "Ready"}</span></div></aside></div></div>;
}
function Settings() {
  const query = useApiQuery<Data>("settings", "/settings");
  const settings = unwrap(query.data, "settings") || {};
  const [name, setName] = useState("");
  const [threshold, setThreshold] = useState("");
  useEffect(() => { if (settings.name != null) setName(settings.name); if (settings.confidenceThreshold != null) setThreshold(String(settings.confidenceThreshold)); }, [settings.name, settings.confidenceThreshold]);
  const save = useMutation({ mutationFn: () => api("/settings", { method: "POST", body: JSON.stringify({ name, confidenceThreshold: threshold }) }), onSuccess: () => void query.refetch() });
  return <div className="page-stack"><PageHeader eyebrow="Workspace controls" title="Settings" description="Keep the operating rules clear for the people who run the desk." />{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : <div className="settings-layout"><section className="panel settings-panel"><div className="settings-section"><div><h2>Distributor</h2><p>The name shown on order slips and confirmation messages.</p></div><label>Workspace name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Distributor workspace" /></label></div><div className="settings-section"><div><h2>Matching threshold</h2><p>Low-confidence lines go to Review. Keep the choice visible to the desk.</p></div><label>High-confidence threshold<input inputMode="decimal" value={threshold} onChange={(event) => setThreshold(event.target.value)} placeholder="0.85" /></label></div><div className="settings-footer"><span>{save.isSuccess ? <><CheckCircle2 size={15} /> Saved just now</> : "Saved preferences; matcher thresholds are not connected in this demo."}</span><Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending && <Loader2 className="spin" size={16} />}Save settings</Button></div></section><aside className="panel settings-side"><div className="side-icon"><ShieldIcon /></div><h2>Demo plan, no billing</h2><p>All simulator and workspace data stays inside this demo distributor. There are no payments or external WhatsApp sends.</p></aside></div>}</div>;
}
function ShieldIcon() { return <CheckCircle2 size={22} />; }
function ActivityPage() { const query = useApiQuery<Data>("activity", "/activity"); const rows = list(query.data, "activity"); return <div className="page-stack"><PageHeader eyebrow="Audit trail" title="Activity" description="A traceable record of matching, confirmation, edits and sync actions." />{query.isLoading ? <LoadingState /> : query.isError ? <ErrorState error={query.error} retry={query.refetch} /> : rows.length === 0 ? <EmptyState icon={ActivityIcon} title="No activity yet" text="Workspace actions will be recorded here as the desk processes orders." /> : <section className="panel activity-list">{rows.map((row: any, index) => <div className="activity-row" key={row.id || index}><span className="activity-icon"><ActivityIcon size={16} /></span><div><strong>{row.message || row.action || "Workspace action"}</strong><p>{row.actorName || row.actor || "System"} · {dateLabel(row.createdAt)}</p></div><span className="mono-id">{row.entityId || "—"}</span></div>)}</section>}</div>; }
function About() { return <div className="page-stack"><PageHeader eyebrow="Patti" title="The order desk, made legible." description="Patti turns a shopkeeper’s voice note into a confirmed, itemised order — and keeps a human in the loop when language is uncertain." /><div className="about-grid"><section className="panel about-card about-card--green"><Logo /><h2>From “ondu litre” to the right pack.</h2><p>Built for distributors who know every shop by name, every beat by memory and every missed line by its cost.</p><a href="https://www.mydesignnexus.in/" target="_blank" rel="noreferrer">Design & developed by mydesignnexus <ArrowUpRight size={14} /></a></section><section className="panel about-card"><div className="section-label"><Palette size={15} /> Order slip style guide</div><div className="swatch-row"><span style={{ background: "var(--primary)" }} /><span style={{ background: "var(--confirmed)" }} /><span style={{ background: "var(--waiting)" }} /><span style={{ background: "var(--review)" }} /><span style={{ background: "var(--surface-2)" }} /></div><h2>Quiet paper. Clear status.</h2><p>Anek type, tabular rupees, visible confidence words and no decoration that gets between the desk and the next decision.</p></section></div></div>; }

function Denied({ title = "Access restricted", text = "Your role does not have access to this workspace view." }: { title?: string; text?: string }) { return <div className="page-stack"><PageHeader eyebrow="Workspace permissions" title={title} description={text} /><section className="panel detail-empty"><LockIcon /><h2>Nothing to do here</h2><p>Ask the workspace owner if you need this role changed.</p></section></div>; }
function LockIcon() { return <SettingsIcon size={28} />; }

export default function Workspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [banner, setBanner] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">(() => (localStorage.getItem("patti-theme") as "light" | "dark") || "light");
  const [searchOpen, setSearchOpen] = useState(false);
  const me = useApiQuery<Data>("me", "/auth/me");
  const authenticatedUser = unwrap(me.data, "user");
  const user = authenticatedUser || {};
  const adminPath = path.startsWith("/admin");
  const admin = isAdmin(user);
  useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); document.documentElement.dataset.theme = theme; localStorage.setItem("patti-theme", theme); }, [theme]);
  useEffect(() => { const handler = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(true); } }; window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler); }, []);
  useEffect(() => { if (!me.isLoading && !authenticatedUser) { navigate(`/login?next=${encodeURIComponent(path + location.search)}`, { replace: true }); return; } if (!me.isLoading && admin && !adminPath && path.startsWith("/app")) navigate("/admin", { replace: true }); }, [admin, adminPath, authenticatedUser, location.search, me.isLoading, navigate, path]);
  if (me.isLoading || !authenticatedUser || (admin && !adminPath && path.startsWith("/app"))) return <div className="workspace-root"><main className="workspace-content" style={{ width: "100%" }}><LoadingState label={me.isLoading ? "Checking workspace session…" : "Opening the right workspace…"} /></main></div>;
  const parts = path.split("/").filter(Boolean);
  const route = adminPath ? "admin" : parts[1] || "today";
  const id = parts[2];
  const deepOrder = route === "orders" && Boolean(id);
  const deepRetailer = route === "retailers" && Boolean(id);
  const deepRun = route === "runs" && Boolean(id);
  const driver = route === "driver" || deepRun;
  const forbidden = adminPath ? !admin : !canSeePath(user, `/${parts[0] || "app"}/${route}`);
  const page = forbidden ? <Denied title={adminPath ? "Admin access required" : "View not available for this role"} text={adminPath ? "Platform administration is separate from distributor operations." : "This role can view the workspace data it needs, but not this operation."} /> : adminPath ? <Operations route="admin" id={parts[1]} user={user} /> : deepOrder ? <OrderPage id={id} user={user} /> : deepRetailer ? <Details id={id} /> : driver ? <Operations route="driver" id={id} user={user} /> : route === "review" ? <Review /> : route === "orders" ? <Orders /> : route === "catalog" ? <Catalog user={user} /> : route === "retailers" ? <Retailers user={user} /> : route === "runs" ? <Runs user={user} /> : route === "tally" ? <Tally /> : route === "reports" ? <Reports /> : route === "simulator" ? <Simulator /> : route === "settings" ? <Settings /> : route === "activity" ? <ActivityPage /> : route === "team" ? <Team user={user} /> : route === "design-system" ? <StyleGuide /> : route === "prices" || route === "beats" || route === "messages" ? <Operations route={route} user={user} /> : route === "about" ? <About /> : <Today user={user} />;
  const go = (target: string) => { setMobileNav(false); navigate(target); };
  return <div className={`workspace-root ${mobileNav ? "mobile-nav-open" : ""}`} data-theme={theme}><Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} path={path} onNavigate={go} user={user} unread={Number(user?.unreadReviewCount || 0)} /><div className="workspace-main"><Topbar onMenu={() => setMobileNav((value) => !value)} onTheme={() => setTheme((value) => value === "dark" ? "light" : "dark")} theme={theme} onSimulator={() => go("/app/simulator")} onSearch={() => setSearchOpen(true)} onLogout={() => { void api("/auth/logout", { method: "POST" }).finally(() => navigate("/login", { replace: true })); }} user={user} canSimulator={canSeePath(user, "/app/simulator")} />{banner && !adminPath && <div className="demo-banner"><div><Zap size={16} /><strong>Demo mode</strong><span>Simulator messages are safe to test — no real WhatsApp messages are sent.</span></div><button onClick={() => setBanner(false)} aria-label="Dismiss demo banner"><X size={16} /></button></div>}<main className="workspace-content">{page}</main></div>{searchOpen && <CommandOverlay user={user} onClose={() => setSearchOpen(false)} onNavigate={(target: string) => { setSearchOpen(false); go(target); }} />}</div>;
}
function CommandOverlay({ onClose, onNavigate, user }: any) { const [search, setSearch] = useState(""); const nav = isAdmin(user) ? ADMIN_NAV : [...businessNav(user).primary, ...businessNav(user).more, ...businessNav(user).tools]; const items = [...nav, { label: "About Patti", path: "/app/about", icon: BookOpen }].filter((item) => item.label.toLowerCase().includes(search.toLowerCase())); return <div className="command-backdrop" onMouseDown={onClose}><div className="command-dialog" onMouseDown={(event) => event.stopPropagation()}><div className="command-input"><Search size={18} /><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Go to a workspace view…" /><kbd>ESC</kbd></div>{items.length ? <div className="command-list">{items.map(({ label, path, icon: Icon }: any) => <button key={path} onClick={() => onNavigate(path)}><Icon size={17} />{label}<ArrowRight size={14} /></button>)}</div> : <p className="command-empty">No workspace view matches “{search}”.</p>}</div></div>; }
