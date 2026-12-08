# MASTER PROMPT: Build "Patti", a production-ready voice ordering agent for kirana stores and their distributors

You are the full engineering, product, design, motion, video and QA team. Read this whole prompt before writing code. Then plan, build and test; **apply the mydesignnexus credit, watermark and WhatsApp contact everywhere (Section 14)**; **audit the UI screen by screen (Section 15) and every feature against the backend and database (Section 16)**; **produce the narrated product film in the exact format of Section 13 and place it right after the landing introduction**; fix, and repeat until every item in the Final Acceptance Checklist (Section 20) passes. This is production code: no placeholder screens, dead buttons, "coming soon", lorem ipsum, TODOs, hard-coded demo arrays in the UI or leftover mocks.

**Product:** Patti (ಪಟ್ಟಿ, "list", as in a shop's saamaan patti). Keep the name in one constant (`APP_NAME`).

**Pitch:** FMCG distributors in towns like Hubballi take hundreds of kirana orders a day as phone calls and WhatsApp voice notes ("eradu case Surya Gold ondu litre, aidu kg sakkare, ek peti Nandi biscuit…"), then retype them, so items are missed, packs are wrong and orders arrive late. With Patti, the shopkeeper simply sends a voice note or text in Kannada, Hindi, English or any mix; Patti **transcribes** it, **matches** local product names to the distributor's SKUs and price list, **confirms** the itemised order on WhatsApp in the shopkeeper's language, sends anything unsure to a **review desk**, then batches confirmed orders into **delivery runs** and **syncs them to Tally**.

**Credits and contact:** Design & developed by mydesignnexus (https://www.mydesignnexus.in/); contact on WhatsApp +91 8861 241984. Section 14 says exactly where these must appear.

---

## 0. How to work

1. Read Sections 1 to 21 fully. Do Section 2 (skills), Section 6 (design system) and Section 14 (credits) before any feature code.
2. Write `docs/PLAN.md` mapping each phase in Section 18 to tasks; tick them off as you go.
3. Build in the Section 18 order. After each phase, run the app, click through it, run the design conformance check (Section 6.9), the credits check (Section 14) and the quick UI audit (Section 15), fix what is broken, then continue.
4. When feature-complete, run the full UI audit (Section 15) and the feature execution audit (Section 16) until both are clean, then produce the product film (Section 13) on the final interface, pass its sync check, embed it after the introduction, and deliver Section 21.
5. When something is ambiguous, choose what a careful order-desk manager would (never guess a quantity, always confirm with the shop, make fixing a mistake one tap), log it in `docs/DECISIONS.md`, and keep going.

---

## 1. Non-negotiable constraints

These win over anything else in this prompt.

1. **Frontend:** React 18+ with TypeScript and Vite, Tailwind CSS driven only by the Section 6 tokens, shadcn/ui (Radix) restyled to the tokens, React Router, TanStack Query and Table (virtualised), React Hook Form with Zod, Recharts, `wavesurfer.js` (audio playback with word highlights), lucide-react, **GSAP 3 with `@gsap/react`** (ScrollTrigger, Flip, SplitText, DrawSVG; all free in the standard `gsap` package) for motion and the product film, **React Three Fiber with drei** for 3D, and Lenis on the landing page only.
2. **Backend:** Node.js 20+, Express with TypeScript, REST under `/api/v1`, Zod on every input, pino, node-cron, a database-backed job queue (row locking, retries, concurrency), `ffmpeg-static` (audio normalisation and the film), `@indic-transliteration/sanscript` (Kannada and Devanagari to Latin for matching), local embeddings with `@huggingface/transformers` on CPU, SheetJS and `papaparse` (catalogue import), `ws` (Tally bridge), and Playwright's Chromium for PDFs and the film.
3. **Database: use the database that Manus provisions and manages for this web app (Manus's built-in database).** Do not use Supabase. Do not use Firebase, MongoDB Atlas, PlanetScale, Neon, Redis or any other external database or queue. Never ask the user to create a database account, paste a connection string or connect anything. Use Drizzle ORM with the dialect matching the SQL engine Manus provides, with real migrations and a real seed script. Store audio and files in Manus's built-in file storage.
4. **Works with dummy data from the first minute:** a seeded distributor with 300 SKUs, 2,000 local-language aliases, three price tiers, 120 retailers on six beats, 60 days of orders from voice notes and texts, a review queue, delivery runs and Tally sync history (Section 8), plus a **WhatsApp simulator** with fixture voice notes, so every screen is meaningful and every button does something real.
5. **Working login:** email-and-password authentication for the distributor's team (Section 10) with seeded demo accounts; retailers never log in, they use WhatsApp.
6. **No payments:** no Stripe, Razorpay, payment gateway, UPI collection or checkout. Orders show amounts; collection stays in the distributor's existing process. Plans are quotas set by the platform admin, labelled "Demo plan, no billing".
7. **No API keys required:** WhatsApp runs through a built-in **simulator** (Section 9.1) with a documented live WhatsApp Business Cloud API adapter that stays off until the distributor adds their own credentials. Speech-to-text uses **Manus's built-in speech-to-text**, or a local open Whisper model, or a self-hosted endpoint (Section 9.2). Order understanding uses **Manus's built-in LLM** with a deterministic parser as the fallback. Tally sync is simulated, with a real Tally bridge that needs no key.
8. **Never guess silently:** every order is confirmed with the shop before it counts; low-confidence lines go to a person; quantities and prices are never invented; every correction is recorded and can teach a new alias only after approval.
9. **Production quality:** strict TypeScript, no console errors, responsive from 360 px to 1920 px (order-desk staff and salesmen work on phones), keyboard accessible, WCAG 2.2 AA, light and dark themes, loading, empty and error states everywhere, 60 fps motion, good Core Web Vitals, and a clean Section 15 audit.
10. **Multi-tenant, one repository:** every distributor is a workspace, every row carries `distributor_id`, every query is scoped on the server. npm workspaces `client/`, `server/`, `film/` (Section 13), `shared/` (schemas, number words, units, normalisers, message templates) and `examples/` (fixture voice notes, the fake Tally server and the Tally bridge); Express serves client, API and simulator from one origin.
11. **Product film:** a narrated 100 to 130 second product video in the exact layout, pacing and audio standard of Section 13, voiced by Manus, with picture and sound checked against each other, stored in the app and embedded on the landing page directly after the introduction.
12. **mydesignnexus credit, watermark and contact:** "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" in all code and on every page, the "mydesignnexus" watermark badge on every frame of every video, and "WhatsApp Contact: +91 8861 241984" on the landing page, public pages and videos (Section 14).

---
## 2. Install and use the design skills (first)

Use the open-source skill library **https://github.com/aiwithrakshi-dev/claude-design-skills**. Each skill is a folder with a `SKILL.md`, at `plugins/<plugin>/skills/<skill>/SKILL.md`.

### 2.1 Install into the Manus Skills library

1. On the Skills page, click **+ Add → Import from GitHub** and paste each skill folder URL: `https://github.com/aiwithrakshi-dev/claude-design-skills/tree/main/plugins/<plugin>/skills/<skill>`
2. If a folder URL is not accepted, clone the repository, zip each skill folder on its own (with `SKILL.md` at the top of the zip), and add it with **+ Add → Upload a Skill**.
3. Review each `SKILL.md` and any scripts before use; never run a script you have not read.
4. Also clone the repo into your sandbox and read each listed `SKILL.md` in full before the phase that uses it.

### 2.2 Skills to install, by phase (paths relative to `plugins/`)

**Design foundations:** `website-dev-ux-product/skills/ux-design-from-scratch`, `ux-color`, `ux-typography`, `ux-layout-spacing-grids`, `ux-iconography` (all in `website-dev-ux-product/skills/`), `website-dev-design-taste/skills/design-taste-frontend`, `website-dev-mengto-collection/skills/no-ai-design-slop` (a quality gate on every screen), `website-dev-mengto-collection/skills/beautiful-shadows`.

**Motion and 3D:** from `website-dev-gsap/skills/`: `gsap-core`, `gsap-react`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`; from `website-dev-mengto-collection/skills/`: `animation-systems`, `cinematic-gsap-lenis-motion-system`, `gsap-scrolltrigger-storytelling`, `masked-reveal`, `3d-feature-objects`, `build-threejs-scroll-worlds`, `optimize-web-animations`; from `website-dev-emil-motion/skills/`: `emil-design-eng`, `animation-performance`, `choreograph`, `remove-animations`.

**Screens and components** (in `website-dev-ux-product/skills/`): `ux-login-signup`, `ux-onboarding`, `ux-dashboard`, `ux-tables`, `ux-cards`, `ux-inputs-and-forms`, `ux-selection-controls`, `ux-buttons`, `ux-navigation`, `ux-menus`, `ux-search`, `ux-modals-and-dialogs`, `ux-tooltips`, `ux-empty-states`, `ux-loaders-and-progress`, `ux-error-recovery`, `ux-notifications-and-toasts`, `ux-activity-feed`, `ux-settings`, `ux-microcopy`, `ux-contact-support`, `ux-landing-page`; plus `website-dev-mengto-collection/skills/product-proof-saas`.

**Audit and verification (used in Sections 15 and 16):** `ux-heuristics-audit`, `ux-accessibility-audit`, `ux-aesthetics-audit`, `ux-mobile-responsiveness-audit`, `ux-microcopy-audit`, `ux-information-architecture-audit`, `ux-dark-patterns-audit`, `ux-design-review` (in `website-dev-ux-product/skills/`); `website-dev-interface-guidelines/skills/web-interface-guidelines`; `improve-ui`, `baseline-ui`, `fixing-accessibility`, `fixing-metadata`, `fixing-motion-performance` (in `website-dev-ui-polish/skills/`); `website-dev-emil-motion/skills/break-ui`; and from `website-dev-mengto-collection/skills/`: `audit-ai-design-slop`, `stitched-full-page-capture` (reliable full-page screenshots), `workflow-score-to-target` (score every screen out of 10 and raise it), `audit-verify-explain-grade-5` (prove every claim with evidence) and `iterate-until-verified` (the final loop).

Skip `ux-checkout-payment`. Record in `docs/SKILLS_USED.md` each skill, how it was installed, and which screens or systems it shaped.

---

## 3. The product

**Problem:** at 9 pm the order desk of a Hubballi distributor has 140 unread voice notes. A clerk retypes them into Tally; "Surya ondu litre" becomes the 5-litre can, "Nandi peti" becomes a single packet, and two shops that always order on Mondays are simply forgotten.

### 3.1 Key definitions (use these exact meanings everywhere)

- **Distributor:** the workspace: a business with SKUs, price lists, retailers, beats, vehicles, staff and a WhatsApp number.
- **Retailer:** a shop (name, owner, WhatsApp number, preferred language, beat, price tier, credit limit, location) that has **opted in** to ordering on WhatsApp.
- **SKU:** a product the distributor sells (code, name, brand, category, pack size and unit, case size, MRP, weight, stock flag), with **aliases**: the names shops actually say, in any script ("sakkare", "ಸಕ್ಕರೆ", "cheeni", "चीनी").
- **Price list:** prices per SKU for a tier (A, B, C) with validity dates; retailers belong to one tier.
- **Message:** an inbound or outbound WhatsApp message (text, voice note, button reply) in a retailer's conversation, with its transcript for voice.
- **Mention:** a phrase in a message that refers to a product, with quantity, unit and size words.
- **Order line:** a mention matched to a SKU with quantity, unit, price and **match confidence** (High, Medium or Low) and how it was matched (alias, fuzzy, sounds-like, meaning, history).
- **Order:** lines from one or more messages with a status: **Understood → Awaiting confirmation → Confirmed → Packed → Out for delivery → Delivered**, or **Needs review**, **Cancelled** or **Partly delivered**.
- **Beat and delivery run:** a beat is a named group of shops visited on set days; a run is one vehicle's trip on a date with stops, a pick list and a loading sheet.
- **Tally sync:** a confirmed order posted to Tally as a sales order, with its status.

### 3.2 Roles and permissions (enforce on the server for every endpoint)

| Permission | Platform admin | Owner | Order desk | Delivery manager | Salesman | Accounts |
|---|---|---|---|---|---|---|
| Admin console, plans, number-word and unit dictionaries, watermark | Yes | No | No | No | No | No |
| Distributor settings, team, WhatsApp and Tally connections | No | Yes | No | No | No | No |
| SKUs, aliases, price lists | No | Yes | Edit aliases | View | View | View |
| Retailers and beats | No | Yes | Yes | Beats | Their beat | View |
| Review desk, confirm, edit and cancel orders | No | Yes | Yes | No | Their beat | No |
| Place orders on behalf of a shop | No | Yes | Yes | No | Their beat | No |
| Delivery runs, pick lists, driver view | No | Yes | View | Yes | No | View |
| Tally sync and reports | No | Yes | View | View | Their beat | Yes |
| Reset demo data, delete distributor | No | Yes | No | No | No | No |

Hide controls a role cannot use, or disable them with a tooltip saying why.

---

## 4. Routes

**Public:** `/` landing (Section 12.1) with the product film right after the introduction (Section 13), `/try` (record or type a sample order against the demo catalogue, rate-limited), `/login`, `/forgot-password`, `/reset-password/:token`, `/invite/:token`, `/guides` (feature clips), `/privacy`, `/terms`, `/humans.txt`, 404; `/webhooks/whatsapp` (live adapter), `/bridge` (Tally bridge WebSocket).

**App:** `/app` (today: live order inbox and KPIs), `/app/orders` and `/app/orders/:id` (transcript, audio, lines, history), `/app/review` (review desk), `/app/retailers` and `/app/retailers/:id` (profile, usual items, order history, conversation), `/app/catalog` (SKUs, aliases, import), `/app/prices` (price lists and tiers), `/app/beats`, `/app/runs` and `/app/runs/:id` (stops, pick list, loading sheet), `/app/driver/:runId` (phone-first delivery view), `/app/tally`, `/app/reports`, `/app/messages` (templates in Kannada, Hindi and English), `/app/simulator` (WhatsApp simulator), `/app/activity`, `/app/design-system`, `/app/about`, and settings (distributor, cut-off times, confidence thresholds, team, connections, data, account).

**Platform admin:** `/admin`, `/admin/distributors`, `/admin/plans`, `/admin/dictionaries` (number words, units, size words, common aliases), `/admin/watermark`, `/admin/system` (queues, transcription and understanding latency, job runs, simulated outbox).

**App shell:** collapsible sidebar (bottom bar on phones): Today, Review, Orders, Retailers, Catalog, Runs, Reports, Settings; top bar with a live unread count, "Open simulator", command menu (Ctrl or Cmd + K), notifications, user menu and a dismissible demo banner; the Section 14 credit at the foot of the sidebar.

---

## 5. Core flows that must work end to end

1. **Demo sign-in** with "Try a demo account" chips, landing on Today.
2. **Voice order:** in the simulator, a shop records (browser microphone) or picks a fixture voice note in Kannada; within seconds Today shows the order understood with a transcript, highlighted mentions and matched lines.
3. **Confirm on WhatsApp:** the shop receives the itemised order with pack sizes, prices and total in Kannada, replies "haudu" or taps Confirm; or replies "sakkare 10 kg madi" and the order updates and is confirmed again.
4. **Unsure items:** a Medium-confidence line asks the shop to choose from numbered options; a Low-confidence line goes to the review desk, where staff play the audio from that word, pick the SKU and approve the new alias.
5. **Text, Hindi and mixed orders,** "repeat last order", "ಪಟ್ಟಿ" for the catalogue link, status questions and cancelling before the cut-off.
6. **Catalogue:** import SKUs and a price list from Excel, add aliases, set tiers and stock flags; an out-of-stock line offers a substitute for the shop to accept.
7. **Delivery:** confirmed orders for tomorrow group by beat into runs that respect vehicle capacity; print the pick list and loading sheet; the driver marks stops delivered or partly delivered on a phone; shops get WhatsApp updates.
8. **Tally:** confirmed orders post as sales orders (simulated, or real through the bridge with the fake Tally server).
9. **Insights:** orders by day, beat and SKU, missed lines, and "usually orders on Monday, nothing yet" with a reminder the owner can send to opted-in shops.
10. **Salesman:** a salesman places an order for a shop on his beat by voice from his phone; the shop still confirms it.
11. **Invite, password reset and reset demo data** work end to end in demo mode (Section 10, item 3).
---

## 6. Design system (follow it exactly)

The source of truth for every pixel and motion. Write it into `DESIGN.md` before feature code, implement it as tokens (Section 6.9), and build every screen only from these tokens and components. If a skill suggests a change, log it in `docs/DECISIONS.md` and update `DESIGN.md` first.

### 6.1 Theme: "The order slip"

Practical, fast and friendly, like a well-run counter book in a busy godown: off-white paper, dark ink, banana-leaf green for action, and status colours a clerk can read at a glance on a cheap phone in sunlight. Big tap targets, numbers that line up, no decoration that slows anyone down. Light is the default; dark is a full theme for the late-night order desk. No surface gradients, glass, neon, purple, emoji icons, cartoon shopkeepers or stock photos.

### 6.2 Colour tokens

| Token | Light (default) | Dark | Use |
|---|---|---|---|
| `--bg` | `#F8F6F1` | `#101311` | App background |
| `--surface` | `#FFFFFF` | `#181C19` | Cards, order slips |
| `--surface-2` | `#EEEBE3` | `#202521` | Hover, inputs at rest, stripes |
| `--line` | `#DCD7CC` | `#2D332E` | Hairlines |
| `--ink` | `#151815` | `#ECEDE8` | Text |
| `--ink-2` | `#5C615C` | `#A5AAA3` | Secondary text |
| `--primary` | `#17663A` | `#5BD08B` | Primary buttons, links, focus ring, High confidence |
| `--on-primary` | `#FFFFFF` | `#04210F` | Text on primary |
| `--confirmed` | `#2F5E9E` | `#86AEEA` | Confirmed, out for delivery |
| `--waiting` | `#A16207` | `#FACC15` | Awaiting confirmation, Medium confidence |
| `--review` | `#C2410C` | `#FB923C` | Needs review, Low confidence |
| `--danger` | `#B42318` | `#F47067` | Cancelled, failed sync, destructive actions |
| `--wa` | `#E7F6EC` | `#16301F` | Simulator chat bubbles (shop side) |

Rules: text meets WCAG 2.2 AA and graphics 3:1 in both themes; statuses and confidence always show a word and an icon; amounts use tabular figures and Indian grouping (₹1,24,560.00).

### 6.3 Typography

**Anek Latin**, **Anek Kannada** and **Anek Devanagari** (400 to 700) everywhere, so every script shares one design; **JetBrains Mono** (400) for SKU codes, IDs and timings. Only these weights, `font-display: swap`.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 64 / 68 (clamp 40 to 64) | 700 | Landing hero only |
| `h1` | 28 / 34 | 700 | Page titles |
| `h2` | 20 / 28 | 600 | Section titles |
| `h3` | 16 / 24 | 600 | Card titles |
| `body` | 16 / 24 | 400 | Default text (16, not 15, for phones in daylight) |
| `transcript` | 17 / 28 | 400 | Transcripts and chat bubbles (Kannada and Hindi 18 / 30) |
| `body-sm` | 13 / 20 | 400 | Tables, meta |
| `label` | 12 / 16 | 600 | Labels, pills (sentence case) |
| `figure-xl` | 40 / 44 | 700, tabular | KPIs and order totals |

Formats: "2 case · Surya Gold sunflower oil 1 L pouch (12)", "₹2,184.00", "9:42 pm", "Beat 3 · Old Hubli"; SKU codes in mono; sentence case.

### 6.4 Space, layout, shape and depth

- Spacing tokens 4, 8, 12, 16, 20, 24, 32, 40, 56, 80. Page padding 24 (16 on phones); 24 between page header and content; 32 between sections; 16 inside cards; 8 between an icon and its label.
- 12-column grid, 24 px gutters (16 on phones), max width 1440 px; Today is a live inbox plus order detail split on desktop; the review desk is one item at a time with large controls; the driver view is single-column with 56 px action buttons.
- Control heights 40, 48 and 56; touch targets at least 48 × 48 on phones. Radius 6 (inputs, pills), 10 (buttons, cards), 16 (dialogs, phone frames). Shadows from `beautiful-shadows`: `shadow-1` (popovers), `shadow-2` (dialogs, phone and browser frames).
- **Slip motif:** order slips have a subtle perforated top edge; the logo is a small list with a sound wave as its first line; no other decorative shapes.

### 6.5 Components and states

Build once in `client/src/components/ui/`: the standard set (Button, form controls, Tabs, Dialog, Sheet, Popover, Tooltip, Toast, CommandMenu, Skeleton, EmptyState, ErrorState, StatusPill, KPI, ChartCard, DataTable, PageHeader) plus **OrderSlip** (lines, totals, status, source), **TranscriptView** (words with highlighted mentions linked to lines), **AudioBar** (`wavesurfer.js`, play from a word), **LineRow** (mention, SKU, quantity stepper, unit, price, confidence, method), **ConfidencePill**, **SkuPicker** (search by any alias or script, with pack sizes), **ReviewCard**, **AliasChip** (learned, approved, pending), **RetailerCard** (usual items, last order, beat, tier), **UsualOrderHint**, **ChatThread** and **PhoneFrame** (simulator), **RecordButton** (hold to record), **QuickReplies**, **RunBoard** (capacity bar, stops), **PickList**, **StopCard** (driver), **TallyStatus**, **ImportMapper**, **SimulatedBanner**, **BrowserFrame** (film), **Credit** and **WhatsAppButton** (Section 14). Every interactive component has hover, active, focus-visible (2 px `--primary` ring, 2 px offset), disabled and loading states.

### 6.6 Motion system (GSAP)

Motion is quick and useful. Tokens in `client/src/motion/tokens.ts` (the film uses `film/tokens.ts`): durations `xs` 0.1 s, `sm` 0.18 s, `md` 0.3 s, `lg` 0.5 s, `hero` 0.9 to 1.2 s (landing only); eases `power3.out` (enter) and `power2.in` (exit); stagger 0.03 s (max 20 items); entrance offsets 8 to 12 px.

**Primitives** (scoped `useGSAP`): `<Reveal>`, `<Stagger>`, `usePageTransition`, `useFlipList`, `<DrawLine>`, `useCountTo`.

**Signature moments:** (1) **Voice to list:** a voice note's waveform settles into the order slip's lines, each mention sliding to its matched row. (2) **Tick:** confirmed lines tick in order and the total counts up. (3) **Alias learned:** an approved correction flies into the SKU's alias chips. (4) **Load the run:** orders Flip into a delivery run and the capacity bar fills.

**Rules:** animate only `transform`, `opacity` and SVG strokes; nothing in the app over 0.5 s; never delay data behind animation; final values always in the DOM immediately for screen readers; `gsap.matchMedia()` makes everything instant under reduced motion; kill ScrollTriggers on route change. Smooth on a low-cost Android phone.

### 6.7 3D system (React Three Fiber)

Only on the landing page, the sign-in side panel, and the onboarding finish screen; never in working screens.

- **"The counter":** a low-poly kirana counter with sacks, tins and shelves; speech bubbles float up from a phone on the counter, turn into a paper list, and the list turns into boxes that load onto a small tempo truck that drives off along a curved road. Scrubbed on the landing page, a slow pointer-tilted drift (up to 6°) on sign-in, one settle at onboarding finish.
- **Build and fallbacks:** simple geometry, instanced boxes, one warm key light, a contact shadow, token colours; lazy (under 200 KB gzip); `<Canvas dpr={[1, 1.5]} frameloop="demand">`, paused off screen; a WebP poster without WebGL, under reduced motion or Save-Data, or with 4 GB of memory or less. LCP never waits for 3D.

### 6.8 Icons and imagery

lucide-react at 1.5 px stroke, 16 or 20 px. WhatsApp, Tally and product brands are named in plain text, never with their logos; the simulator looks like a generic chat app, not a copy of WhatsApp. Demo brands, shops, people and voices are fictional.

### 6.9 Enforcement and the living style guide

1. **Single source:** `client/src/styles/tokens.css` holds every variable for both themes; `tailwind.config.ts` **replaces** (not extends) the colour, font size, radius, shadow and spacing scales; PDFs and the film read the same tokens.
2. **Lint:** `npm run lint:design` fails on colour literals and pixel font sizes outside the token files, on Tailwind arbitrary values, and on `gsap` calls that skip the motion tokens.
3. **Living style guide** at `/app/design-system`: tokens with contrast ratios, every component in every state (each order status, confidence level and sync state), motion with replay, the 3D scene, the film layouts and the Credit component.
4. **Visual regression:** Playwright screenshots of the style guide, twelve key screens, the simulator and the driver view, and one frame of each film layout in both themes, locked after the Section 15 audit.
5. **Design conformance check** after every phase, logged in `docs/DESIGN_CONFORMANCE.md`.

---

## 7. Data model (Manus database through Drizzle ORM)

Tables in `server/src/db/schema/`, migrations with drizzle-kit applied on boot. Every tenant table has `id`, indexed `distributor_id`, `created_at`, `updated_at`; money in integer paise; messages, order events and the audit log are append-only.

**Identity:** `users`, `sessions`, `distributors` (name, town, WhatsApp number, cut-off times, confidence thresholds, default language, settings), `memberships` (role, beat_ids for salesmen), `invites`, `password_resets`.

**Catalogue:** `skus` (code, name, brand, category, pack_size, unit, case_size, mrp_paise, weight_g, active, stock_status, substitute_sku_id), `sku_aliases` (sku, text, script, language, normalised, phonetic_key, source (seed, manual, learned), status (approved, pending), uses), `sku_embeddings` (sku, vector), `price_lists` (tier, valid_from, valid_to), `price_list_items` (sku, price_paise, min_qty, case_only).

**Retailers:** `beats` (name, days, sequence), `retailers` (shop_name, owner_name, phone (unique per distributor), language, beat, tier, credit_limit_paise, outstanding_paise (from Tally or entered), lat, lng, opted_in_at, opted_out_at, notes), `retailer_usuals` (sku, typical_qty, typical_weekday, last_ordered_at).

**Conversations:** `messages` (retailer, direction, kind (text, audio, button, list, template), body, media_path, duration_s, wa_message_id, status (received, sent, delivered, read, failed), template_name), `transcripts` (message, engine, language, text, words JSON with timings, confidence), `understandings` (message, engine, mentions JSON, intent (order, edit, confirm, cancel, repeat, status, catalogue, other), latency_ms).

**Orders:** `orders` (retailer, status, source (voice, text, salesman, repeat), placed_by, delivery_date, total_paise, confirmed_at, cut_off_at, run_id, tally_status), `order_lines` (order, sku, mention_text, message_id, word_start, word_end, quantity, unit, price_paise, line_total_paise, confidence, method, status (ok, ask_shop, review, out_of_stock, substituted, removed)), `order_events` (order, kind, actor, detail JSON), `review_items` (line, status, resolved_by, chosen_sku, alias_approved).

**Delivery and sync:** `vehicles` (name, capacity_kg, capacity_cases), `runs` (date, vehicle, beat_ids, status, driver_name), `run_stops` (run, order, sequence, status (pending, delivered, partly, returned), reason, delivered_at), `tally_sync` (order, voucher_type, status, attempts, response_summary), `bridges` (status, last_seen_at), `integrations` (kind (whatsapp, tally, asr), mode (simulated, live), settings, credentials ciphertext).

**System:** `message_templates` (name, language, body, buttons), `reminders` (retailer, reason, sent_at), `usage_events`, `notifications`, `audit_log`, `jobs`, `job_runs`, `outbox`, `videos` (kind, chapter, files, captions, chapters, poster, duration, app version, sync_passed).

**Invariants (unit-tested):** no order becomes Confirmed without the shop's confirmation message (or, for salesman orders, the shop's confirmation too); no line is priced without a price list entry for the retailer's tier; quantities in lines always come from the shop's words or a person's edit, never a default; an alias becomes approved only through a person; every inbound message produces exactly one understanding or a recorded failure; opted-out shops receive no messages; totals equal the sum of lines; cross-distributor access is impossible.

---

## 8. Seed data

`npm run seed` is idempotent (demo distributors only), deterministic (`faker.seed(25)`) and dates everything relative to today; Settings → Data → "Reset demo data" re-runs it. Brands, shops, people and voices are fictional.

**Distributor: Sri Manjunatha Agencies (demo), Hubballi:** 300 SKUs from fictional brands across staples, edible oils, biscuits, snacks, beverages, soaps, detergents and personal care (for example Surya Gold sunflower oil, Nandi biscuits, Kaveri atta, Shubra detergent), each with realistic pack sizes and case sizes; 2,000 aliases in Kannada script, Devanagari and Latin (including common local names and misspellings); price tiers A, B and C; 120 retailers on six beats in Hubballi and Dharwad with languages split across Kannada, Hindi and English; three vehicles; 60 days of about 3,000 orders from voice notes, texts, repeats and salesmen across every status; a review queue with 25 items; past runs with deliveries and returns; Tally sync history with two failures; reminders sent.

**Fixture voice notes:** 40 short orders in `examples/voice-notes/` (Kannada, Hindi, English and code-mixed, with background shop noise on some), generated with Manus's voice output in each language where available, each with its expected transcript and expected order lines for tests. Where a language voice is unavailable, include the transcript fixture and mark it.

A second distributor, **Mysuru Fresh Foods (demo)**, with 40 SKUs and 15 retailers, proves isolation.

**Demo accounts (password `Demo@12345` for all):**

| Email | Role | Distributor |
|---|---|---|
| `owner@manjunatha.demo` | Owner | Sri Manjunatha Agencies |
| `desk@manjunatha.demo` | Order desk | Sri Manjunatha Agencies |
| `delivery@manjunatha.demo` | Delivery manager | Sri Manjunatha Agencies |
| `sales@manjunatha.demo` | Salesman (beats 1 and 2) | Sri Manjunatha Agencies |
| `accounts@manjunatha.demo` | Accounts | Sri Manjunatha Agencies |
| `owner@mysurufresh.demo` | Owner | Mysuru Fresh Foods |
| `admin@patti.demo` | Platform admin | All (admin console) |

With `DEMO_MODE=true` the sign-in page shows "Try a demo account" chips, and the simulator lets anyone act as any seeded shop.

---

## 9. Channels, understanding, matching, confirmation, delivery and Tally

Business logic lives in `server/src/domain/` and `shared/` as pure, unit-tested functions; routes only validate, authorise and call them.

### 9.1 WhatsApp: the simulator and the live adapter

- **Simulator** (`/app/simulator`, always labelled "Simulator: no real WhatsApp messages are sent"): a grid of PhoneFrames, one per chosen shop, each a generic chat with text input, **hold-to-record voice notes** (browser `MediaRecorder`), fixture voice-note picker, reply buttons and numbered lists. It goes through the same inbound pipeline, templates and rules as live messages, and outbound messages appear in the shop's phone with sent, delivered and read ticks.
- **Live adapter** (`docs/WHATSAPP.md`, off until the owner adds a WhatsApp Business Cloud API number, token and app secret, stored encrypted): webhook verification, signature checking on every payload, media download, delivery statuses, interactive buttons and lists, and approved templates for messages outside the customer-service window. Without credentials the app never pretends to send.
- **Consent:** a shop must opt in (first message plus a "Yes, take my orders on WhatsApp" reply, or opt-in recorded by staff with the date); "STOP" opts out at once; reminders go only to opted-in shops and at most once a day.

### 9.2 Speech to text

Normalise audio with `ffmpeg` (16 kHz mono, loudness-normalised, silence trimmed), then transcribe with the distributor's engine: **Manus's built-in speech-to-text** (default), a **local open Whisper model** (`whisper.cpp` or `@huggingface/transformers`, no key), or a **self-hosted endpoint** that accepts audio over an OpenAI-compatible transcription API (for example a server running an Indian-language speech model). Keep word timings, the detected language and confidence; if confidence is low, reply asking the shop to repeat or type, and send the note to review. Audio is kept 90 days (configurable), transcripts with the order.

### 9.3 Understanding a message

1. **Intent:** order, edit ("sakkare 10 kg madi", "Nandi beda"), confirm ("haudu", "haan", "ok", button), cancel, repeat ("last time thara", "pichli baar jaisa"), status, catalogue ("ಪಟ್ಟಿ"), or other (forwarded to the desk).
2. **Mentions:** the built-in LLM returns JSON validated by Zod: each mention's exact words, quantity, unit, size words and brand words, with the transcript span. A **deterministic parser** in `shared/` handles the same with dictionaries, and is used when the model is unavailable and to cross-check quantities: number words in Kannada (ondu, eradu, mooru … hattu, ardha, kaalu, mukkaalu), Hindi (ek, do, teen … das, aadha, paav, sawa, dedh, dhai) and English; units and their local names (case, peti, dabba, packet, kg, gram, litre, dozen, kattu, chila, bori); size words (chikka, dodda, chhota, bada). Dictionaries are editable in Admin.
3. **Quantities are never invented:** if a mention has no quantity, the line is "ask the shop", not "1".

### 9.4 Matching mentions to SKUs

1. **Normalise:** transliterate Kannada and Devanagari to Latin with `sanscript`, lowercase, strip punctuation, collapse doubled vowels, and compute a sounds-like key.
2. **Candidates:** exact approved aliases; fuzzy matches (trigram and Jaro-Winkler) over SKU names and aliases; sounds-like matches; meaning matches over local embeddings.
3. **Score:** combine the signals with the shop's history (what this shop usually buys and in which pack), unit and size compatibility (a "litre" mention cannot match a 500 g pack), brand words and stock; produce a calibrated confidence.
4. **Decide:** High (default 0.85 and above) becomes a line; Medium (0.6 to 0.85) asks the shop with up to three numbered options ("1. Surya Gold 1 L pouch 2. Surya Gold 5 L can"); Low goes to the review desk. Thresholds are per distributor.
5. **Learn:** a person's choice in review, or a shop's numbered choice, creates a **pending alias**; the order desk approves it (one tap) before it is used for others. Every alias records its source and uses.

### 9.5 Pricing and checks

Price each line from the retailer's tier price list; enforce case-only items and minimum quantities by asking, not by changing; flag out-of-stock lines and offer the SKU's substitute for the shop to accept; warn the desk (never the shop) when a confirmed order would exceed the shop's credit limit; compute totals in paise. Tax is shown only as the distributor configured it for each SKU, never calculated as advice.

### 9.6 Confirmation and edits

Reply in the shop's language from `message_templates` (Kannada, Hindi, English): the itemised order (quantity, pack, price), the total, the delivery day and the cut-off, with buttons **Confirm**, **Change** and **Cancel**. Edits by voice or text are understood like orders and produce a new version of the slip; the order is confirmed only by the shop's explicit confirmation. Unconfirmed orders remind the shop once after 2 hours and alert the desk; orders after the cut-off move to the next delivery day with that stated. Salesman orders follow the same confirmation.

### 9.7 Review desk

One item at a time: the AudioBar plays from the mention's first word, the transcript highlights the span, the SkuPicker searches across every alias and script, and the shop's usual items are suggested. Resolve, split into two lines, mark "not a product", or message the shop. Keyboard shortcuts for speed; target under 10 seconds per item.

### 9.8 Delivery runs

For a delivery date, group confirmed orders by beat, then fill vehicles by weight and case capacity (first-fit by beat sequence); order stops by the beat's sequence and then nearest neighbour on the seeded coordinates (shown as a simple stop list and schematic, no map service). Produce the **pick list** (totals per SKU and pack), the **loading sheet** (stops in reverse load order) and per-shop delivery slips as PDFs. The **driver view** marks each stop delivered, partly delivered (per line, with a reason) or returned; shops get "out for delivery" and "delivered" messages.

### 9.9 Tally

Confirmed orders post to Tally as sales orders mapped to the distributor's ledger and stock-item names. **Simulated** by default (realistic responses, failures and retries). **Real path:** `examples/tally-bridge/` runs on the PC with TallyPrime, connects outbound to `wss://<app>/bridge` with a bridge token, and sends Tally XML requests to TallyPrime's local HTTP server (port 9000 by default); `examples/fake-tally/` mimics it for tests. The sync log shows each order's voucher status and lets Accounts retry.

### 9.10 Insights and reminders

Orders and value by day, beat, shop and SKU; voice versus text; understanding accuracy (lines changed after confirmation); review rate; alias growth; fill rate and returns. **Usual-order watch:** from each shop's history, list shops whose usual day has passed without an order, with a one-tap reminder (opted-in shops only) and their usual items as a "repeat" suggestion.

### 9.11 Jobs (database queue and node-cron, logged in `job_runs`; idempotent and locked)

Transcription, understanding, matching, confirmation reminders, cut-off rollover, run planning, PDFs, Tally sync and retries, usual-order watch, embeddings refresh, audio retention cleanup and simulated message delivery.

---

## 10. Authentication and security

1. **Passwords and sessions:** bcrypt (cost 12) or argon2id, at least 10 characters with a letter and a number, common passwords rejected; a random 32-byte token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie `pt_session`, 12 hours sliding, only its hash stored; lockout for 15 minutes after 5 failed attempts; sign-ins audit-logged.
2. **Step-up:** connecting WhatsApp or Tally, changing price lists, bulk-messaging reminders and deleting retailers ask for the password again (valid 10 minutes).
3. **Reset and invites:** hashed, single-use tokens (reset 30 minutes, invites 7 days) sent to the simulated outbox; with `DEMO_MODE=true` the link also shows on screen, labelled "Demo mode: this link would be emailed."
4. **Isolation:** `requireDistributor` scopes every query and salesmen are limited to their beats; tests try cross-distributor and cross-beat access and expect 404; every confirmation, edit, cancellation, alias approval, price change and sync is audit-logged.
5. **Webhooks and secrets:** the live WhatsApp webhook rejects unsigned or stale payloads; WhatsApp and Tally credentials are encrypted with AES-256-GCM under `MASTER_KEY` and never shown again.
6. **Prompt safety:** transcripts and texts go to the model as quoted data; only the validated JSON is used; a message can never change prices, thresholds or other shops' data.
7. **Privacy:** follow the principles of India's Digital Personal Data Protection Act: phone numbers and voice notes are used only for ordering, audio is deleted after its retention period, shops can opt out and ask for deletion, and phone numbers are masked in logs and exports for roles that do not need them.

---

## 11. API (`/api/v1`)

REST JSON with shared Zod schemas; errors as `{ error: { code, message, fields? } }`; cursor pagination (max 100); a live inbox over Server-Sent Events (`GET /stream`).

Resource groups: `auth`, `distributors`, `team`, `retailers`, `beats`, `skus`, `aliases` (approve, merge), `prices`, `imports` (Excel and CSV mapping), `messages`, `simulator` (send as a shop, record, fixtures), `orders` (edit lines, confirm on behalf with reason, cancel, events), `review`, `runs` (plan, stops, PDFs), `driver`, `tally` (sync, retry, bridge tokens), `templates`, `reminders`, `reports`, `integrations`, `notifications`, `activity`, `videos` and `admin/*`; `POST /webhooks/whatsapp` for the live adapter.

---

## 12. Screens

Every screen has loading skeletons, an empty state with one clear next action, an error state with retry, and works at 360 px.

- **Today:** KPIs (orders, value, awaiting confirmation, needs review, voice share), the live inbox of OrderSlips, and the selected order with AudioBar, TranscriptView and LineRows.
- **Review:** ReviewCards one at a time with shortcuts and a progress count.
- **Orders:** filterable list by status, beat, date and source; order detail with versions and events.
- **Retailers:** RetailerCards by beat; retailer page with usual items, history, the conversation and opt-in status.
- **Catalog and prices:** SKUs with aliases and stock, ImportMapper, price lists by tier.
- **Runs and driver:** RunBoard, PickList and loading sheet; the phone-first driver view with StopCards.
- **Tally, reports, templates, simulator, activity, settings, admin, about and design system:** as in Sections 4, 6.9 and 14.

### 12.1 Landing page (for FMCG distributors and their order desks)

Sections in order:

1. **Introduction (hero):** "Shops speak. Orders appear." with the kirana-counter 3D scene, a one-line explanation, "Try a voice order" and "Watch the product film" (smooth-scrolls to the film and focuses its play button).
2. **Product film, immediately after the introduction** (Section 13.8). Nothing may be placed between the hero and this section.
3. The problem in three short statements.
4. The pinned scroll story: a voice note in Kannada, the transcript, matched items, confirmation on WhatsApp, the review desk, a loaded tempo and a Tally entry.
5. "Try a voice order": record or type an order against the demo catalogue and see the slip (rate-limited, labelled).
6. Languages and local names: Kannada, Hindi, English and mixed, with real examples of aliases.
7. For the godown: delivery runs, pick lists and the driver view.
8. Trust: every order confirmed by the shop, nothing guessed, shops' consent and opt-out.
9. FAQ; final call to action.
10. Contact us: WhatsApp +91 8861 241984 (Section 14.3).
11. Footer with the mydesignnexus credit and contact (Section 14).

Use SplitText for the hero line once and Lenis for smooth scroll. No invented customer logos, testimonials, statistics or brand logos.

---

## 13. Product film (professional narrated SaaS video)

Make one polished product film that explains every main feature: narrated, chapter by chapter, with the message on the left and the real app in a browser frame on the right, in the format of mydesignnexus's product videos. **If a reference video (for example `swagata-desk-demo.mp4`) is attached to this task, study it frame by frame and match its layout, pacing and sound; this section describes it.** Produce the film after the Section 15 and 16 audits pass. Everything lives in the `film/` workspace; `npm run film` runs the whole pipeline, sync check included.

### 13.1 Format

| Property | Requirement |
|---|---|
| Size and rate | 1920 × 1080, 30 fps (plus a 1280 × 720 version) |
| Length | 100 to 130 seconds |
| Structure | Introduction, seven feature chapters numbered "02 / 08" to "08 / 08", then a contact outro |
| Chapter length | 11 to 15 seconds, cut on the first word of the chapter's narration |
| Narration | Generated by Manus, about 140 words a minute, about 250 to 300 words in total |
| Sound | Voice over a soft royalty-free music bed, mixed continuously from first frame to the fade-out |
| Persistent elements | Logo and product name top left, chapter counter top right, the "mydesignnexus" badge bottom right on every frame |

### 13.2 Layouts (pixel positions at 1920 × 1080; build them as React scenes in `film/`)

**Introduction (01, about 12 seconds):** like the reference, the introduction and chapters use the light theme and the outro uses the dark theme. Light `--bg` background with two large soft circles (pale leaf green cut off at the top right, pale turmeric at the bottom left). Left column from x 110: logo tile (60 px, the list with a sound wave) and "Patti" in Anek Latin 44 px bold; an uppercase eyebrow pill ("VOICE ORDERS FOR DISTRIBUTORS"); a 68 px Anek Latin bold headline, at most four lines ("Shops speak. Orders appear."); a 30 px subline in `--ink-2`; outlined chips ("Kannada · Hindi · English", "Confirmed on WhatsApp", "Synced to Tally"). Right: a BrowserFrame (about 860 × 620, radius 16, `shadow-2`, window dots, URL pill "patti.app/app") showing Today with a voice order turning into a slip. At about 4 seconds a `--primary` callout card pops in over the frame's lower left corner ("Voice note to order in seconds" / "Confirmed by the shop").

**Feature chapter (02 to 08):** same background without circles. Logo tile (40 px) and name at x 80, y 44; counter pill "03 / 08" top right. Left column x 80 to 620: eyebrow pill; a 50 px Anek Latin bold headline, at most three lines; three 26 px bullets with 28 px filled `--primary` check circles, each at most two lines; at y 840 a highlight card (525 × 110, white, 2 px `--primary` border, 8 px accent bar inside the left edge, 26 px bold `--primary` title, 20 px subline). Right: a BrowserFrame from x 660, y 132 to x 1840, y 940, URL pill showing the real route, playing the chapter's screen clip.

**Contact outro (about 10 seconds):** full-bleed dark `--bg` (`#101311`) with two large, slightly lighter circles. Centred: white logo tile (76 px) and "Patti" in white Anek Latin 60 px bold; the two-line tagline "Speak the list. / We'll do the rest." (52 px, white, bold); a 26 px line "Kirana stores · Distributors · Salesmen | Kannada, Hindi, English and everything in between"; a white pill (about 980 × 78): "WhatsApp Contact: +91 8861 241984 · Start Free Today" in `#17663A` Anek Latin 30 px bold; below it "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" in 24 px bold light green.

**Badge:** 192 × 52, radius 8, 24 px from the bottom and right edges, deep green `#0B3A21`, "mydesignnexus" in white 20 px bold over "mydesignnexus.in" in 14 px, on every frame (semi-transparent white outline on the outro).

### 13.3 Chapters

| # | Eyebrow | Headline | Highlight card | Screen clip (real route) |
|---|---|---|---|---|
| 02 | SPEAK THE ORDER | Shops just send a voice note | Kannada, Hindi, English or mixed | The simulator: a shop records a Kannada voice note |
| 03 | UNDERSTOOD | From voice to items in seconds | Local names matched to your SKUs | Today: transcript with highlighted mentions and matched lines |
| 04 | CONFIRMED ON WHATSAPP | Every order confirmed in their language | Change it by just replying | The simulator: the slip, an edit by voice, then Confirm |
| 05 | REVIEW DESK | Unsure items come to you | Every fix teaches a new name | Review: play from the word, pick the SKU, approve the alias |
| 06 | CATALOGUE & PRICES | Your products, your prices | Tiers and stock per shop | Import from Excel, aliases, a substitute offered |
| 07 | DELIVERY RUNS | Batch orders into routes | Pick lists and a driver view | RunBoard filling a tempo, the pick list, the driver view |
| 08 | TALLY & INSIGHTS | Orders flow into Tally | Spot shops that didn't order | The Tally sync log, then the usual-order watch |

Write three bullets per chapter from the real features in Sections 3 to 12 (each under 60 characters). Every feature in the feature matrix (Section 16) must appear in a headline, bullet, highlight or narration line; record this in `film/coverage.md`, and fail the build if any row is missing.

### 13.4 Narration (generated by Manus)

- Write `film/script.json`: per chapter, its on-screen text and narration beats, each beat one sentence tied to one on-screen event (the cut, a bullet, a click in the clip, the highlight card).
- The first line: "Welcome to Patti. Your shops just speak their order, and it lands in your system, priced and confirmed." Then the value line, two or three sentences per chapter, a credit line ("Designed and developed by MyDesignNexus.") and the close: "Contact us on WhatsApp at plus nine one, eight eight six one, two four one nine eight four, to get started free today."
- Speak only what is on screen, in the order it appears; plain, warm, confident Indian-English; no claims the product cannot back up.
- Generate the speech with **Manus's own voice output (text to speech)**, one WAV per beat at 48 kHz, with correct pronunciation of Patti ("put-tee"), Hubballi, kirana and Tally. Only if Manus voice output is unavailable, use a bundled offline Piper voice; never an API key, never a real person's voice. Note the voice and settings in `film/README.md`.

### 13.5 Timing: audio first, then picture

1. Measure each beat's duration and word timestamps (Manus speech to text, or bundled offline whisper.cpp) into `film/timeline.json`; leave 0.5 to 1.2 seconds between chapters.
2. Build one paused GSAP master timeline from `timeline.json`: the chapter cut lands on its first word; the headline rises in over 0.4 seconds; each bullet fades and slides in (12 px) as its phrase begins; the highlight card appears with the chapter's final clause; the browser frame eases from 0.98 to 1.0 scale over the chapter; cuts between chapters are hard cuts (or a 6-frame crossfade); the intro callout card pops in with its sentence; the outro holds until the audio has faded.
3. Record each chapter's screen clip from the real app and seeded workspace (headed Chromium under Xvfb at 1440 × 934, the frame's aspect ratio, captured with ffmpeg `x11grab` at 30 fps; Playwright `recordVideo` only as a noted fallback), driven by the same timeline so each click lands on the word that names it; frozen clock, cursor dot with click ripples, no demo banner; log each action's time, route and anchor text.

### 13.6 Render and mix

- Render frame by frame: open the film page in headless Chromium at 1920 × 1080, seek the master timeline and each embedded clip (`currentTime`, wait for `seeked`) for every frame at 30 fps, capture, and pipe the frames to ffmpeg.
- Music: a calm royalty-free bed the project owns (generated by Manus if it can make music, otherwise a soft pad synthesised in code), continuous, 10 to 12 dB under the voice while speaking and never louder than the voice.
- Master to −16 to −17 LUFS integrated with true peak at or below −1.5 dBTP; fade the voice and music out over the last 1.5 seconds.

| File | Format |
|---|---|
| `patti-product-film-1080p.mp4`, `-720p.mp4` | H.264 High, CRF 20, yuv420p, AAC 160 kbps at 48 kHz, `+faststart`; 1080p under 40 MB |
| `patti-product-film-1080p.webm` | VP9 with Opus |
| `clips/<chapter>.mp4` | Each chapter on its own with a 3-second mini outro (contact pill and credit), for `/guides` |
| `poster.webp`, `captions.en.vtt`, `chapters.vtt`, `transcript.md` | Poster from the intro once the callout card is visible; text from the script and measured timings |

MP4 metadata on every file: `title`, `artist` ("mydesignnexus") and `comment` ("Design & developed by mydesignnexus — https://www.mydesignnexus.in/").

### 13.7 Sync and quality check (must pass before publishing)

1. Transcribe the final mix with word timestamps and compare with `script.json`, the timeline and the recorder log: word error rate under 5 %; chapter cuts within ±200 ms of their first word; bullets and clicks within ±250 ms of their words; highlight cards within ±300 ms; the counter matching the chapter.
2. Sample one frame per second: the badge is present on every sample; OCR finds "+91 8861 241984" and "mydesignnexus.in" on the outro and the right headline on each chapter.
3. Sound: loudness and true peak within target; no clipping; no silence over 1.4 seconds before the final fade; music at least 10 dB under speech.
4. Watch and listen to the whole film with Manus's video understanding and confirm, chapter by chapter, that what is said is what is shown, in the same order, and that text is readable at 720p.
5. Write `film/SYNC_REPORT.md` (one row per beat: expected, actual, offset, status) and `film/QA.md`; fix and re-render until every row passes. Re-run `npm run film` whenever the interface changes.

### 13.8 On the landing page, directly after the introduction

- A section `id="film"` headed "See Patti in 2 minutes" (duration from the metadata) with a reserved 16:9 frame (max width 1120 px, radius 16, `shadow-2`), the poster and a large play button on an order slip.
- `<video controls playsinline preload="none">` with WebM then MP4 sources (720p below 768 px), English captions on by default and chapters; loads only when played; never autoplays with sound.
- Chapter chips that seek, "Read the transcript", "Voiceover generated with AI", and a "Questions? Chat on WhatsApp" button (Section 14.3).
- `/guides` shows the chapter clips; each landing feature section links to its clip. Store everything in Manus file storage with metadata in `videos`, served with range requests and immutable caching; `VideoObject` JSON-LD for each video; the hero, never the film, is the LCP element.

---

## 14. mydesignnexus credit, watermark and contact (in all code, every page and every video)

Patti is designed and developed by mydesignnexus. Add the credit, the "mydesignnexus" watermark and the WhatsApp contact in Phase 2, before feature code, so every file, screen and video starts with them.

### 14.1 One source of truth

`shared/credits.ts` holds the only copy of the wording and the contact; every other place imports it or is generated from it:

```ts
export const CREDIT = {
  name: 'mydesignnexus',
  url: 'https://www.mydesignnexus.in/',
  line: 'Design & developed by mydesignnexus — https://www.mydesignnexus.in/',
  watermark: 'mydesignnexus',
  watermarkSub: 'mydesignnexus.in',
  contact: {
    label: 'WhatsApp Contact',
    whatsapp: '+91 8861 241984',
    link: 'https://wa.me/918861241984?text=Hi%2C%20I%20would%20like%20to%20know%20more%20about%20Patti',
  },
} as const;
```

### 14.2 Watermark in all code

**Header in every hand-written source file** (`.ts`, `.tsx`, `.js`, `.css`, `.html`, migrations, scripts, Markdown), as its first lines, in that language's comment syntax:

```ts
/*!
 * Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
```

Use `/*!` so minifiers keep it, `<!-- … -->` in HTML and emails, `--` in SQL and `#` in shell and YAML; add it to file generators too. Then:

1. **Built bundles:** a Vite and Rollup `banner` on every JS and CSS chunk, with esbuild `legalComments` set to keep it.
2. **Package and project files:** `"author": "mydesignnexus (https://www.mydesignnexus.in/)"` in every `package.json`; a Credits section in `README.md`; a `NOTICE` file; `/humans.txt`; `<meta name="author" content="mydesignnexus">` and `<link rel="author" href="/humans.txt">` on every page; an `X-Built-By: mydesignnexus` header on API responses; one `console.info` line at start-up with the credit.
3. **Guard:** `npm run check:credits` fails the build if any source file lacks the header, any bundle lacks the banner, any route lacks the visible credit or contact (checked by Playwright), any film frame sample lacks the badge, or the wording or number anywhere differs from `shared/credits.ts`. It runs in every build and in the Section 15 audit.

### 14.3 Visible credit, watermark and contact

| Where | What |
|---|---|
| Landing, `/try`, sign-in, password pages, `/guides`, privacy, terms, 404 | Footer line "Design & developed by mydesignnexus — https://www.mydesignnexus.in/" (the URL is a link that opens in a new tab with `rel="noopener"`) and "WhatsApp Contact: +91 8861 241984" |
| App shell | The credit at the foot of the sidebar (a tooltip icon when collapsed) and in the phone "More" sheet; credits, contact and version on `/app/about` |
| Every video (product film and chapter clips) | The "mydesignnexus" badge from first frame to last (Section 13.2) and the contact outro or mini outro with the WhatsApp pill and the credit line |
| Delivery slips, pick lists and loading sheets (PDF), and the driver view | A small footer line "Patti · Design & developed by mydesignnexus"; no floating button |
| WhatsApp messages, emails, exports and Tally | **Never inside messages to shops** (they belong to the distributor's relationship with their retailers); the credit line in email footers; a `CREDITS.txt` in every zip and in the Tally bridge download; the `X-Built-By` header on API responses; never inside Tally vouchers |
| Social share image | Small "mydesignnexus" text on the Open Graph image |
| Contact us | A "Contact us" section on the landing page just before the footer, with the number shown as text, a WhatsApp button (`CREDIT.contact.link`, click-to-chat with the message pre-filled, no API or tracking) and a `tel:+918861241984` link; a 56 px floating WhatsApp button on Patti's public marketing pages (never in the simulator, the review desk or the driver view) that never covers video controls, page content or the phone bottom bar; the same contact in the help menu |

### 14.4 Rules

- The credit and contact use `body-sm` in `--ink-2` with at least 4.5:1 contrast in both themes, are keyboard-focusable, have accessible names ("Chat with mydesignnexus on WhatsApp"), and follow the spacing tokens; the Section 15 audit checks them on every route and viewport.
- Never hide them: no `display: none`, zero opacity, text smaller than 12 px, background-coloured text or covering elements.
- The `Credit` and `WhatsAppButton` components appear in the living style guide in both themes.

---

## 15. Post-build UI audit (after development, before delivery)

When every feature is built, stop and audit the whole interface; nothing ships until this passes. During development, run `npm run audit:ui -- --quick` on changed routes after each phase.

### 15.1 Screen inventory

`docs/SCREEN_INVENTORY.md`: every route, tab, dialog, sheet, menu and toast (`/try`, the simulator, the driver view, delivery PDFs and `/guides` included) with its states (loading, empty, error, populated, long content, permission-limited), its roles and an ID (S-01 …) used in every finding.

### 15.2 Capture matrix

Capture every inventory item at 360 × 740, 390 × 844, 768 × 1024, 1024 × 768, 1280 × 800, 1440 × 900 and 1920 × 1080, light and dark, with seeded data (full pages via `stitched-full-page-capture`), plus `break-ui` worst cases: a 3-minute voice note with 40 items, long Kannada and Hindi transcripts, SKU names of 80 characters, a 120-line order, 500 orders in the inbox, 60 stops in a run, very long shop and owner names, zero items, counts over 99, a low-cost Android phone in bright light, slow 4G.

### 15.3 Automated layout checks (`scripts/ui-audit.ts`, Playwright)

It visits every item at every viewport and theme, writes JSON and Markdown results, boxes offending elements in red on the screenshots, and fails on:

1. **Overflow:** page `scrollWidth` wider than the viewport; elements past the viewport or their scroll container; flex or grid children wider than their parent (usually a missing `min-width: 0`); fixed widths that do not fit at 360 px.
2. **Clipping:** text overflowing its box unless deliberately truncated with an ellipsis and a tooltip; line clamps only where designed.
3. **Overlap:** interactive elements, labels or icons whose boxes intersect; sticky headers, the phone bottom bar, toasts or floating buttons covering content or the focused element (WCAG 2.4.11).
4. **Spacing:** every computed margin, padding and gap is a spacing token (Section 6.4); equal siblings have identical gaps; page, header and section gaps match Section 6.4; no content touches a container edge.
5. **Alignment:** header, content and cards share grid edges; row items share a centre line or baseline; icons are optically centred; table numbers are right-aligned; form labels and inputs line up.
6. **Sizing:** buttons 32, 40 or 48 px high; icon-only buttons square; touch targets at least 44 × 44 px on phones and 24 × 24 px on desktop (WCAG 2.5.8); inputs 40 px; loading buttons keep their width.
7. **Typography:** family, size, weight and line height come from the type scale; at most three sizes in one card; body lines 45 to 80 characters; headings use `text-wrap: balance`.
8. **Colour and focus:** every computed colour is a token value; axe-core contrast passes; every focusable element shows the focus ring.
9. **Images and media:** every image, logo, poster and canvas has dimensions or `aspect-ratio` set; aspect ratio matches the file within 2 % unless `object-fit: cover` is intended; no upscaling beyond 1.25 ×; `srcset` and `sizes` on raster images; lazy below the fold, eager with `fetchpriority="high"` for the LCP image; meaningful `alt` or `alt=""`; token spacing between images and their text.
10. **Flex and grid health:** `gap`, not margins, between children; wrapped rows keep their gaps; equal-height cards in a row; grids collapse at the documented breakpoints without orphan cards; no nested scroll areas on phones except tables.
11. **Stability:** CLS under 0.05 per screen, both on load and when data arrives; skeletons match the final layout's dimensions; no interaction causes a long task over 50 ms.
12. **States:** the loading, empty, error and long-content versions of each inventory item exist and render correctly.
13. **Orders, transcripts and money:** amounts align on the decimal point with Indian grouping and never wrap; transcript highlights line up with their order lines; confidence and status always show a word and icon; quantity steppers and 56 px driver buttons are easy to hit with a thumb; Kannada and Devanagari text wraps correctly; the simulator label is always visible.
14. **Credits and contact:** the mydesignnexus credit and the WhatsApp contact are present, linked, readable (4.5:1) and evenly spaced on every route, viewport and theme; the floating WhatsApp button never overlaps content or controls (Section 14).

### 15.4 Component audit (by eye, against Sections 6.4 and 6.5)

- **Buttons:** one primary per view; sentence-case verb labels; 16 px icons with an 8 px gap; destructive actions styled and confirmed; consistent placement (page actions top right, dialog primary bottom right with Cancel to its left, the main phone action sticky above the safe area); disabled buttons explain why.
- **Forms:** labels above fields, helper text below, errors replace helper text with an icon and a fix; 16 px between fields and 32 px between groups; field widths match the expected input.
- **Cards, tables, dialogs:** consistent card padding; 44 px table rows with sticky headers and truncation tooltips; dialogs 480, 640 or 800 px wide with 24 px padding and a scrolling body, never a scrolling footer.
- **Navigation, toasts and empty states:** clear active states, one toast position, and every empty state with an illustration, one sentence and one action.

### 15.5 Expert review and scores

Run the Section 2.2 audit skills on every screen, then score each out of 10 with `workflow-score-to-target` on layout and spacing, alignment, hierarchy, typography, colour, components and states, responsiveness, accessibility, motion and copy. Target: at least 9 on every line.

### 15.6 Manual passes

Keyboard only through every Section 5 flow; a screen reader on sign-in, Today with new orders announced politely, an order with its transcript and lines, the review desk (audio controls, SKU picker and shortcuts), the simulator's record button, the driver view and the landing film (captions, chapters and transcript); 200 % zoom and 320 px reflow (WCAG 1.4.10); the text-spacing override (WCAG 1.4.12); and the review desk, simulator and driver view on a low-end Android profile (4 × CPU slowdown, slow 4G).

### 15.7 Report and fix loop

Log every finding in `docs/UI_AUDIT_REPORT.md`: ID, screen, viewport, theme, issue, the rule it breaks (a section here or a WCAG criterion), severity (Critical: blocks a task or breaks layout; High: obvious defect or accessibility failure; Medium: off the design system; Low: polish), annotated screenshot, fix and status. Fix every Critical, High and Medium finding; fix or justify each Low. Re-run and re-capture with `iterate-until-verified` until a full run shows zero failures, then lock the visual baselines. Include before-and-after pairs for the 15 biggest fixes and a plain-language summary written with `audit-verify-explain-grade-5`.

---

## 16. Feature execution audit (frontend, backend and database)

After the UI audit, prove that every feature really works end to end.

1. **Feature matrix:** `docs/FEATURE_MATRIX.md` lists every feature, screen control and Section 5 flow with its API endpoints, the tables it reads and writes, the roles allowed, and the automated test that proves it. No row may have an empty cell.
2. **Click-every-control crawler (`scripts/click-audit.ts`):** as each role in a freshly seeded sandbox workspace, it visits every route, opens every tab, menu and dialog, and uses every enabled button, link, toggle, option and row action. It fails on a dead control (no request, navigation or visible change), an unexpected 4xx or 5xx, a console error or unhandled rejection, a spinner over 10 seconds, a form that accepts invalid or rejects valid data, and a disabled control with no reason.
3. **Persistence:** after every create, update and delete, reload the page and see the change, read it back through the API, then restart the server and see it again. This proves the data lives in the Manus database, not in memory or `localStorage`. Orders, voice notes, transcripts, aliases, runs, sync logs and the product film must still work after a restart.
4. **No fake data:** remove hard-coded business data, `Math.random` in components and placeholder text from the client; change seed values and confirm every number changes with them.
5. **Roles and isolation:** generated tests call every endpoint as every role and from another workspace, and expect exactly the 200, 403 or 404 that Section 3.2 implies.
6. **Flow runs:** Playwright runs every Section 5 flow on desktop and phone viewports, including every fixture voice note producing its expected lines, text, Hindi and mixed orders, a Medium line answered by the shop's numbered choice, a Low line resolved in review with the alias approved and then matched automatically next time, a voice edit and a confirmation, a cancellation before cut-off, an order after cut-off moved to the next day, an out-of-stock substitute accepted, a salesman order confirmed by the shop, an opted-out shop receiving nothing, a planned run with PDFs and a partly delivered stop, Tally sync through the bridge and the fake Tally server with a failure and retry, and a usual-order reminder; it triggers every scheduled job by hand and checks its effect in the database.
7. **Orders, money and consent:** recompute every order total from its lines and price lists; confirm no order is Confirmed without a matching confirmation message; confirm no line quantity lacks a source word or a person's edit; run the parser and matcher on every fixture and compare with the expected lines (report precision and recall per language); confirm no message went to an opted-out shop; confirm no phone number or credential appears unmasked in logs or exports for roles that should not see it;
8. **Report:** `docs/FEATURE_AUDIT_REPORT.md` shows every matrix row passing; fix failures and re-run until clean.

---

## 17. Production readiness

- **Tests:** Vitest for number words and units in every language, the deterministic parser, transliteration and sounds-like keys, the matcher (fixtures with expected SKUs, thresholds, history boosts, unit compatibility), pricing and totals in paise, confirmation and edit flows, cut-off rollover, run planning against capacity, PDF content, Tally XML building and parsing, the WhatsApp signature check, opt-out handling and the credits check; Supertest for auth, step-up, isolation and salesman beat limits; the 40 fixture voice notes end to end (transcript, lines, confirmation) with precision and recall reported per language; the bridge against the fake Tally server; Playwright for Sections 15 and 16, a short film run with the sync check, and visual regression. Results in `docs/TEST_REPORT.md`.
- **Performance budgets:** a 30-second voice note to an understood order in under 10 seconds with the built-in engines (measured and shown); matching a 20-item order under 300 ms; the inbox handles 500 orders a day with live updates; a run plan for 200 orders under 2 seconds; app JS under 240 KB gzip on first load; 3D under 200 KB and lazy; landing LCP under 2.5 s, INP under 200 ms, CLS under 0.1 with the film section in place; Lighthouse 90+ on the landing page and 95+ Accessibility on app screens.
- **Reliability and code:** error boundaries; request IDs; idempotent handling of repeated webhook deliveries; retries with backoff for speech, understanding and Tally; graceful shutdown; validated environment variables (`SESSION_SECRET`, `MASTER_KEY`, `APP_URL`, `DEMO_MODE`); ESLint, Prettier, `lint:design` and `check:credits` clean; zero TypeScript errors; scripts `audit:ui`, `audit:click`, `film` and `fixtures:run`.
- **Deploy** on Manus hosting with migrations, fixture voice notes and seed on first deploy; confirm the simulator, the bridge WebSocket and the webhook verification route work from outside the app; show queue depths and per-stage latency on `/admin/system`.

---

## 18. Build phases

1. Skills and plan. 2. Design system (tokens, fonts, components, motion, 3D, style guide, `lint:design`) and the credits module with headers, banner, footers, contact and `check:credits` (Section 14). 3. Data, fixtures and seed. 4. Auth, roles, step-up and isolation. 5. Catalogue, aliases, price lists and imports. 6. Retailers, beats and consent. 7. The simulator and the WhatsApp adapter. 8. Speech to text. 9. Understanding (model and deterministic parser). 10. Matching, pricing and checks. 11. Confirmation, edits, cut-offs and reminders. 12. Today, orders and the review desk with alias learning. 13. Delivery runs, PDFs and the driver view. 14. Tally sync, the bridge and the fake Tally server. 15. Reports, usual-order watch, settings, admin and jobs. 16. Landing page with the film section, `/try`, `/guides` and Contact us. 17. Tests, performance and hardening. 18. Post-build UI audit (Section 15) until clean. 19. Feature execution audit (Section 16) until clean. 20. Product film (Section 13): script, Manus voiceover, timing, screen clips, render, sync check, embed after the introduction. 21. Checklist and deliverables.

---

## 19. Do not

Use Supabase or any external database or queue, or ask the user to connect one. Add payments, UPI collection, credit or lending, checkout or third-party analytics. Require any API key, or pretend to send real WhatsApp messages without the owner's credentials. Confirm an order without the shop's confirmation, invent a quantity or price, approve an alias without a person, or message a shop that has not opted in or has opted out. Give tax advice or calculate tax beyond what the distributor configured. Copy WhatsApp's look or logo, or use real product brands, shops or people. Put the mydesignnexus credit inside messages to shops or Tally vouchers, or remove, hide or shorten it on Patti's own pages and videos. Publish a film that skips a feature, lacks the badge, or is out of sync; autoplay it with sound, or put anything between the hero and the film. Skip or shorten the Section 13, 15 or 16 work. Ship placeholders, dead buttons, hard-coded demo data, "coming soon" or lorem ipsum. Use emoji icons, purple gradients, glassmorphism or decorative 01/02/03 markers outside the film's chapter counter.

---

## 20. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All seven demo accounts sign in; a sixth wrong password locks the account; the salesman sees only beats 1 and 2; Accounts cannot edit orders.
- [ ] A Kannada voice note recorded in the simulator becomes an understood order with transcript, highlighted mentions and priced lines; every fixture voice note produces its expected lines (precision and recall reported per language).
- [ ] The shop gets the slip in its language, edits by voice, and confirms; nothing is Confirmed without that; an order after cut-off moves to the next day with the shop told.
- [ ] A Medium line is resolved by the shop's numbered reply; a Low line is resolved in review, its alias approved, and the same phrase matches automatically next time.
- [ ] Imports, tiers, stock flags and substitutes work; totals always equal their lines.
- [ ] Runs respect vehicle capacity; pick lists, loading sheets and slips print; the driver view records delivered, partly delivered and returned stops; shops get updates.
- [ ] Tally sync works simulated and through the bridge with the fake Tally server, including a failure and retry.
- [ ] Opted-out shops receive nothing; the usual-order watch lists the right shops and sends reminders only to opted-in ones.
- [ ] **Product film:** 100 to 130 seconds in the Section 13 layouts; Manus voiceover in sync (`film/SYNC_REPORT.md` all passing, every feature in `film/coverage.md`); sound within limits; the badge on every frame; directly after the landing introduction with poster, captions, chapters and transcript; clips on `/guides`; no sound autoplay or layout shift.
- [ ] **Credits and contact:** `check:credits` passes; the full credit and the WhatsApp contact show on Patti's own pages and in the app; PDFs carry the small credit; messages to shops and Tally vouchers stay clean.
- [ ] `docs/UI_AUDIT_REPORT.md`: the layout checks pass at all seven viewports in both themes, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open.
- [ ] `docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data survives a server restart.
- [ ] `lint:design`, the style guide and visual regression pass; reduced motion is respected; 3D only on the three allowed screens with fallbacks; performance targets met; all tests pass; zero serious or critical axe violations.
- [ ] The repository contains no Supabase, payment, analytics or third-party database code or dependency, and no secret in any file.

---

## 21. Deliverables

Report back with: (1) the live URL and demo accounts; (2) the product film and clip files, links to `/#film` and `/guides`, and `film/coverage.md`, `SYNC_REPORT.md` and `QA.md`; (3) screenshots of the landing hero, film and Contact us sections, and every main screen (the simulator, review desk and driver view at phone size included); (4) the fixture results table by language, a sample pick list, loading sheet and delivery slip, and a Tally sync log; (5) `README.md` (setup, environment, scripts, architecture, Section 3.1 definitions, the Section 9.3 and 9.4 pipeline, dictionaries, thresholds, `docs/WHATSAPP.md` for going live, running the Tally bridge, re-rendering the film); (6) `DESIGN.md` and every `docs/` file named above; (7) anything not completed, why, and the exact next step, or a statement that nothing is outstanding.
