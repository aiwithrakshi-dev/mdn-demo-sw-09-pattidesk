/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { Check, CircleAlert, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { Credit, Money, StatusPill, WhatsAppButton } from "@/components/Patti";
import "../styles/owner-pages.css";
import tokenCss from "../styles/tokens.css?raw";

const palette = [
  ["--bg", "Page background", "var(--bg)"],
  ["--surface", "Surface", "var(--surface)"],
  ["--surface-2", "Secondary surface", "var(--surface-2)"],
  ["--line", "Line", "var(--line)"],
  ["--ink", "Ink", "var(--ink)"],
  ["--ink-2", "Muted ink", "var(--ink-2)"],
  ["--primary", "Primary", "var(--primary)"],
  ["--confirmed", "Confirmed", "var(--confirmed)"],
  ["--waiting", "Waiting", "var(--waiting)"],
  ["--review", "Review", "var(--review)"],
  ["--danger", "Danger", "var(--danger)"],
  ["--wa", "WhatsApp accent", "var(--wa)"],
] as const;
const spacing = ["--s-1", "--s-2", "--s-3", "--s-4", "--s-5", "--s-6", "--s-8", "--s-10", "--s-14", "--s-20"] as const;
const typeScale = [
  ["--display", "Display", "Large marketing/display text"],
  ["--h1", "H1", "Page titles"],
  ["--h2", "H2", "Panel and section titles"],
  ["--h3", "H3", "Small headings"],
  ["--body", "Body", "Default interface text"],
  ["--transcript", "Transcript", "Conversation content"],
  ["--body-sm", "Body small", "Secondary copy"],
  ["--label", "Label", "Metadata and eyebrows"],
  ["--figure-xl", "Figure XL", "Large data figures"],
] as const;

function themeValues(dark: boolean) {
  const block = dark ? tokenCss.match(/\.dark\s*\{([^}]+)\}/)?.[1] : tokenCss.match(/:root\s*\{([^}]+)\}/)?.[1];
  const value = (name: string) => block?.match(new RegExp("--" + name + ":\\s*([^;]+)"))?.[1].trim() || `var(--${name})`;
  return { bg: value("bg"), surface: value("surface"), surface2: value("surface-2"), line: value("line"), ink: value("ink"), ink2: value("ink-2"), primary: value("primary") };
}
const previewTokens = { light: themeValues(false), dark: themeValues(true) };

export default function StyleGuide() {
  const [activeButton, setActiveButton] = useState("Ready for an action");
  const [showDetails, setShowDetails] = useState(false);
  const toggleButton = (label: string) => setActiveButton((current) => current === label ? `${label} · toggled off` : `${label} · toggled on`);
  return (
    <div className="owner-page styleguide-page page-stack">
      <header className="page-header">
        <div><div className="eyebrow">Patti foundations</div><h1>Style guide</h1><p>A small living reference for the tokens and components used in the order desk.</p></div>
        <div className="styleguide-live-theme"><span className="section-label">Live app theme</span><span>{document.documentElement.classList.contains("dark") ? <Moon size={14} /> : <Sun size={14} />} Toggle it from the workspace top bar</span></div>
      </header>

      <section className="panel styleguide-section">
        <div className="owner-panel-heading"><div><div className="section-label">Palette</div><h2>Semantic color tokens</h2><p>These swatches resolve through the active workspace token scope.</p></div></div>
        <div className="styleguide-palette">{palette.map(([token, label, color]) => <div className="styleguide-swatch" key={token}><span style={{ background: color }} /><strong>{label}</strong><code>{token}</code></div>)}</div>
      </section>

      <div className="styleguide-two-column">
        <section className="panel styleguide-section"><div className="owner-panel-heading"><div><div className="section-label">Typography</div><h2>Type scale</h2><p>Font sizes are named in the token file.</p></div></div><div className="styleguide-type-list">{typeScale.map(([token, label, detail]) => <div key={token}><span style={{ fontSize: `var(${token})` }}>{label}</span><code>{token}</code><small>{detail}</small></div>)}</div></section>
        <section className="panel styleguide-section"><div className="owner-panel-heading"><div><div className="section-label">Spacing</div><h2>Measured rhythm</h2><p>Use named spacing values instead of one-off numbers.</p></div></div><div className="styleguide-spacing-list">{spacing.map((token) => <div key={token}><span style={{ width: `var(${token})` }} /><code>{token}</code><small>var({token})</small></div>)}</div></section>
      </div>

      <section className="panel styleguide-section"><div className="owner-panel-heading"><div><div className="section-label">Theme snapshots</div><h2>Light and dark token previews</h2><p>These panels use the same values declared by the app token file; the page itself follows the existing workspace theme toggle.</p></div></div><div className="styleguide-theme-grid">{(Object.keys(previewTokens) as Array<keyof typeof previewTokens>).map((theme) => { const values = previewTokens[theme]; return <div className="styleguide-token-preview" key={theme} style={{ "--preview-bg": values.bg, "--preview-surface": values.surface, "--preview-surface-2": values.surface2, "--preview-line": values.line, "--preview-ink": values.ink, "--preview-ink-2": values.ink2, "--preview-primary": values.primary } as React.CSSProperties}><div><strong>{theme === "light" ? <Sun size={15} /> : <Moon size={15} />} {theme} token snapshot</strong><code>--bg {values.bg}</code></div><div className="styleguide-token-card"><span>Order value</span><strong><Money paise={123450} /></strong><small>Surface, line and ink follow this snapshot.</small></div><div className="styleguide-token-card styleguide-token-card--accent"><span>Primary action</span><button type="button" onClick={() => toggleButton(`${theme} preview`)}>Interactive preview</button></div></div>; })}</div></section>

      <section className="panel styleguide-section"><div className="owner-panel-heading"><div><div className="section-label">Components</div><h2>Actions, status and money</h2><p>Examples are live controls, not static screenshots.</p></div></div><div className="styleguide-component-grid"><div className="styleguide-example"><strong>Buttons</strong><div className="styleguide-button-row"><button className="patti-button patti-button--primary" type="button" onClick={() => toggleButton("Primary")}>Primary</button><button className="patti-button patti-button--secondary" type="button" onClick={() => toggleButton("Secondary")}>Secondary</button><button className="patti-button patti-button--quiet" type="button" onClick={() => toggleButton("Quiet")}>Quiet</button><button className="patti-button patti-button--warning" type="button" onClick={() => toggleButton("Warning")}><CircleAlert size={16} />Warning</button></div><p className="styleguide-interaction" role="status"><Check size={15} />{activeButton}</p></div><div className="styleguide-example"><strong>Status pills</strong><div className="styleguide-pill-row"><StatusPill status="confirmed" /><StatusPill status="awaiting_confirmation" /><StatusPill status="needs_review" /><StatusPill status="failed" /></div><strong className="styleguide-subheading">Money</strong><p className="styleguide-money"><Money paise={123450} /> <span>INR, paise-backed display</span></p></div><div className="styleguide-example"><strong>Real Patti components</strong><p className="styleguide-component-copy">The credit and WhatsApp contact use the shared production components.</p><Credit compact /><WhatsAppButton>Chat on WhatsApp</WhatsAppButton><button className="text-button" type="button" onClick={() => setShowDetails((current) => !current)}>{showDetails ? "Hide component note" : "Show component note"}</button>{showDetails && <p className="styleguide-interaction">This contact opens the configured WhatsApp destination in a new tab.</p>}</div></div></section>
    </div>
  );
}
