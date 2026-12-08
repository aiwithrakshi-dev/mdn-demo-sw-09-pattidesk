<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti implementation plan

Build a single-origin React 19 / TypeScript / Vite application with Express REST endpoints under `/api/v1` and Drizzle against the Manus-provisioned MySQL database. The demo is a real seeded workspace, not a UI mock. All mutations persist server-side. Live WhatsApp is disabled and labelled; simulated messages must never be represented as real sends. No payments, external database, or external API key requirement.

## Design
The user's “order slip” system is authoritative: off-white paper (#F8F6F1), dark ink (#151815), banana-leaf green (#17663A). Anek Latin, Kannada, Devanagari; JetBrains Mono for IDs. Friendly, practical, precise. An asymmetric hero places a large four-line typographic message beside the miniature kirana counter and a sample order slip. Thin rules and perforated slips are the signature motifs. Avoid gradients, glass, testimonials and invented statistics. The film section directly follows the hero. Use GSAP for short entrances respecting reduced motion, and Lenis only on the landing page. Light is default; dark uses semantic replacements. The custom logo combines a waveform with two list lines.

## Structure
- `client/src/pages/Landing.tsx`: marketing page, film section, public trial and contact.
- `client/src/pages/Workspace.tsx`: responsive operational shell, Today, orders, review, catalog, retailers, runs, simulator and settings.
- `client/src/components/Patti.tsx`: logo, credits, status, order slip and shared controls.
- `client/src/styles/tokens.css`: design tokens and semantic sizes.
- `server/patti/`: scoped REST API, password sessions, seed, parser, mutations and reports.
- `drizzle/`: managed MySQL migrations and schema.
- `shared/credits.ts`, `shared/patti.ts`: wording, app identity and resource contracts.
- `film/`: narration, production script and render assets.
- `docs/`: requirement tracking and observed limitations.

## Build sequence
Follow the supplied phases: foundation and credits; data/seed; auth/isolation; catalog and retailers; simulator and understanding; pricing and confirmation; Today/review; runs/Tally; reports/settings; landing; checks; audits; product film; handoff. Work in parallel only on non-overlapping modules, retaining dependency order within each module. The public trial uses an explicit demo workspace. Never guess a missing quantity or allow desk confirmation to replace the retailer's consent.

## Acceptance status
The attachment is the full requested scope. Track actual completion in docs/ACCEPTANCE.md and report remaining work honestly rather than declaring broad production, audit or timing claims without evidence.
