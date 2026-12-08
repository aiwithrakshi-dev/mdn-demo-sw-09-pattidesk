/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  Check,
  CheckCheck,
  Clock3,
  CircleAlert,
  MessageCircle,
  Mic,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { APP_NAME, CREDIT } from "@shared/credits";
export function Logo({
  small = false,
  light = false,
}: {
  small?: boolean;
  light?: boolean;
}) {
  return (
    <Link
      to="/"
      className={`patti-logo ${small ? "small" : ""} ${light ? "light" : ""}`}
      aria-label={`${APP_NAME} home`}
    >
      <span className="logo-tile">
        <svg
          width="28"
          height="28"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 9v3m4-7v11m4-9v7m4-5v3M6 20h16M20 10h2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span>
        {APP_NAME}
        <span className="local-name">ಪಟ್ಟಿ</span>
      </span>
    </Link>
  );
}
export function Credit({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`credit ${compact ? "compact" : ""}`}>
      <span>
        Design & developed by{" "}
        <a href={CREDIT.url} target="_blank" rel="noopener noreferrer">
          {CREDIT.name}
          {!compact && <ArrowUpRight size={13} />}
        </a>
        {" "}—{" "}
        <a href={CREDIT.url} target="_blank" rel="noopener noreferrer">
          {CREDIT.url}
        </a>
      </span>
      <a
        href={CREDIT.contact.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with mydesignnexus on WhatsApp"
      >
        {CREDIT.contact.label}: {CREDIT.contact.whatsapp}
      </a>
    </div>
  );
}
export function WhatsAppButton({
  floating = false,
  children,
}: {
  floating?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <a
      href={CREDIT.contact.link}
      target="_blank"
      rel="noopener noreferrer"
      className={floating ? "whatsapp-floating" : "btn btn-primary"}
      aria-label="Chat with mydesignnexus on WhatsApp"
    >
      <MessageCircle size={floating ? 24 : 18} strokeWidth={1.5} />
      {!floating && (children || "Chat on WhatsApp")}
    </a>
  );
}
export function Money({ paise }: { paise: number }) {
  return (
    <span className="money">
      {new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
      }).format(paise / 100)}
    </span>
  );
}
export function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase().replaceAll("_", " ");
  const kind = s.includes("review")
    ? "review"
    : s.includes("await") || s.includes("waiting")
      ? "waiting"
      : s.includes("cancel") || s.includes("fail")
        ? "danger"
        : s.includes("confirm") || s.includes("deliver")
          ? "confirmed"
          : "high";
  const Icon =
    kind === "review" || kind === "danger"
      ? CircleAlert
      : kind === "waiting"
        ? Clock3
        : CheckCheck;
  return (
    <span className={`status-pill ${kind}`}>
      <Icon size={13} />
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}
export function Waveform({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`waveform ${compact ? "compact" : ""}`} aria-hidden="true">
      {Array.from({ length: compact ? 30 : 48 }, (_, i) => (
        <span
          key={i}
          style={{
            transform: `scaleY(${0.2 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.23)) * 0.8})`,
          }}
        />
      ))}
    </div>
  );
}
export type SlipData = {
  id?: string | number;
  shopName?: string;
  status?: string;
  totalPaise?: number;
  lines?: Array<{
    id?: string | number;
    name?: string;
    skuName?: string;
    quantity?: number;
    unit?: string;
    packSize?: string;
    lineTotalPaise?: number;
    totalPaise?: number;
    confidence?: string | number;
  }>;
};
export function OrderSlip({
  order,
  compact = false,
}: {
  order: SlipData;
  compact?: boolean;
}) {
  return (
    <div className={`order-slip ${compact ? "compact" : ""}`}>
      <div className="slip-heading">
        <div>
          <span className="eyebrow">Order understood</span>
          <h3>{order.shopName || "Your itemised order"}</h3>
        </div>
        <span className="slip-mark">
          <Check size={17} />
        </span>
      </div>
      <div className="slip-lines">
        {order.lines?.map((line, i) => (
          <div className="slip-line" key={line.id || i}>
            <span className="line-check">
              <Check size={13} />
            </span>
            <div>
              <strong>{line.skuName || line.name}</strong>
              <span>
                {line.quantity ?? "?"} {line.unit || "pack"}
                {line.packSize ? ` · ${line.packSize}` : ""}
              </span>
            </div>
            <Money paise={line.lineTotalPaise ?? line.totalPaise ?? 0} />
          </div>
        ))}
      </div>
      <div className="slip-total">
        <span>Order total</span>
        <strong>
          <Money paise={order.totalPaise ?? 0} />
        </strong>
      </div>
      <div className="slip-foot">
        <Mic size={14} />
        <span>From a voice note</span>
        <StatusPill status={order.status || "Awaiting confirmation"} />
      </div>
    </div>
  );
}
