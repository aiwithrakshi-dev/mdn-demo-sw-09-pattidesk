# Pattidesk

**MDN-DEMO-SW-09** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-09 |
| Live demo | https://pattidesk-irzpmxmb.manus.space/ |
| Prompt | https://drive.google.com/file/d/1dqWMTVYL7sQBPctGcqf_MWauYa99FVo9/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1IQWJlURyda8EmnhcD8hncQ1ykZ-9_cyA/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti — Shops speak. Orders appear.

Patti is a distributor order-desk demo for turning shop voice notes or text into a reviewable, priced order. The repository contains a React 19 / TypeScript / Vite client and an Express REST API under `/api/v1`, backed by the Manus-managed MySQL database through Drizzle. The current deliverable is a seeded, simulator-first demo with real persistence for the implemented paths; it is not a production-complete implementation of the full requirements document.

## Current truth at a glance

- The demo has seven seeded accounts, all using `Demo@12345`.
- Seed verification covers 300 SKUs, 2,000 aliases, 120 retailers on the main demo distributor, 3,000 orders dated across 60 days, 25 open review items, two demo tenants, and two failed simulated Tally rows. QA-created records are labelled and do not change those seed-baseline totals.
- The deterministic mixed sample is exactly three lines: two cases of Surya Gold sunflower oil 1 L, five kg of Kaveri sugar 1 kg, and one case of Nandi biscuits 500 g.
- Simulator text, fixture, and confirmation paths persist through the database. `STOP` opts a simulated shop out; an explicit shop reply such as `haudu`, `haan`, `yes`, or `ok` is required before an awaiting order becomes Confirmed.
- New passwords use bcrypt cost 12; sessions use a hashed 32-byte token in the `HttpOnly` `pt_session` cookie. Password reset and invite routes use hashed, single-use database tokens and simulated outbox rows.
- Matching is deterministic in the current build: normalisation plus approved aliases, dictionary quantity/unit parsing, candidate scoring, and explicit ambiguity handling. The generalized parser no longer relies on an exact transcript hardcode. It is not an embeddings matcher and does not claim the full LLM/fuzzy/sounds-like/meaning pipeline.
- WhatsApp and Tally are simulated. No real WhatsApp message, external payment, or external accounting post is performed.
- The 125.52-second draft has 1080p/720p/WebM outputs and seven clips, nine Manus TTS scenes (252 words at 48 kHz), and original Manus music. Fourteen media assets are uploaded to managed storage and wired through client/public/film.json. Focused phone/desktop player tests pass. Loudness is -16.9 LUFS with -1.9 dB true peak. Native final-mix STT gives raw lexical WER 8.27% (including digit/spelling differences) and chapter offsets +340 to +420 ms, outside the +/-200 ms target; visual bullet/click/highlight offsets and per-frame badge/OCR remain unmeasured. Strict film acceptance is blocked; draft:true and syncPassed:false remain.
- 392 populated captures across 28 routes, seven viewport sizes and two themes; zero page-overflow/uncaught-runtime findings and zero violations in the sampled axe runs after targeted repairs. This is a merged initial capture matrix plus focused post-fix and film-route refreshes, not a fresh all-state/manual/worst-case audit or 9/10 score.
- 27/27 selected API checks pass, including controlled simulated Tally failure/retry. Selected order, lines, event count, consent, run stops, approved learned alias and simulated Tally records survived a controlled managed-server restart; the PDF endpoint still works. The local film manifest SHA is unchanged, which is not proof of a database videos catalogue. See docs/RESTART_PERSISTENCE.json. This is not the full click-every-control/role matrix.

The detailed status is in [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md), [docs/FEATURE_MATRIX.md](docs/FEATURE_MATRIX.md), [docs/DESIGN_CONFORMANCE.md](docs/DESIGN_CONFORMANCE.md), and [docs/OUTSTANDING.md](docs/OUTSTANDING.md).

## Setup

Patti expects the web app's managed Manus infrastructure. Use the environment supplied by the project/runtime; do not create or connect an external database. The app reads `DATABASE_URL` through the existing server database helper. The simulator does not need a WhatsApp API key, speech API key, payment account, or Tally credential. A live WhatsApp adapter and a Tally bridge would require their own later configuration and are not present as working external integrations in this build.

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Vite/Express. On first Patti request/startup, the Patti schema is created idempotently and the deterministic demo seed is reconciled. This repository does not currently expose a `pnpm seed` script; `ensurePattiReady()` in `server/patti/core.ts` owns the first-run seed path. Seed edits are intended to survive later boots through `patti_seed_state`.

For a production-style process after building:

```bash
pnpm build
pnpm start
```

Database helpers are available, but use them only with the managed project database:

```bash
pnpm db:migrate
pnpm db:push
```

`db:push` generates and applies Drizzle changes; review generated SQL before using it. Never paste an external connection string into this project.

## Useful commands and audit reality

The scripts currently present in `package.json` are:

```bash
pnpm dev          # NODE_ENV=development tsx watch server/_core/index.ts
pnpm build        # credit guards, Vite client build, bundled Express server, bundle guard
pnpm start        # serve dist/index.js and dist/public/
pnpm check        # TypeScript check
pnpm test         # Vitest suite
pnpm format       # Prettier write
pnpm db:migrate   # Drizzle migrations
pnpm db:push      # Generate and apply schema changes
pnpm dev:static   # Static Vite server
pnpm build:static # Static Vite build
pnpm check:credits # Source credit guard; build also runs the bundle guard
pnpm lint:design   # Narrow static colour/gradient guard
pnpm fixtures:run  # Deterministic fixture runner
pnpm audit:ui      # Populated-route UI audit
pnpm audit:feature # Selected feature/API audit and report generation
pnpm film:draft    # Finite draft film renderer
pnpm film          # Draft renderer plus strict film gate
pnpm check:film    # Strict film gate report
```

There is no click-crawler script. 392 populated captures across 28 routes, seven viewport sizes and two themes; zero page-overflow/uncaught-runtime findings and zero violations in the sampled axe runs after targeted repairs. This is a merged initial capture matrix plus focused post-fix and film-route refreshes, not a fresh all-state/manual/worst-case audit or 9/10 score. Selected order, lines, event count, consent, run stops, approved learned alias and simulated Tally records survived a controlled managed-server restart; the PDF endpoint still works. The local film manifest SHA is unchanged, which is not proof of a database videos catalogue. See docs/RESTART_PERSISTENCE.json. The feature report remains a selected 27-check API suite, not full Section 16 acceptance.

Known evidence supplied for this handoff:

- `pnpm check`: current TypeScript check is clean.
- `pnpm test`: 4 files / 21 tests pass, including generalized deterministic parser tests. This does not establish speech recognition accuracy or full acceptance.
- `docs/FIXTURE_RESULTS.json`: 5/5 deterministic text cases pass, including romanised Kannada, romanised Hindi, English, missing quantity, and unsupported fractional quantity. This is not the required 40-audio-fixture precision/recall suite.
- `docs/FEATURE_AUDIT_REPORT.md` and `docs/FEATURE_AUDIT_RESULTS.json`: 27/27 selected API checks pass, including selected role/tenant/consent flows and the separate controlled simulated Tally failure/retry. The scope is explicitly not exhaustive.
- `docs/UI_AUDIT_RESULTS.json`: 392 populated captures across 28 routes, seven viewport sizes and two themes; zero page-overflow/uncaught-runtime findings and zero violations in the sampled axe runs after targeted repairs. This is a merged initial capture matrix plus focused post-fix and film-route refreshes, not a fresh all-state/manual/worst-case audit or 9/10 score.
- `docs/DESIGN_LINT_RESULTS.json` and the source/bundle credit guard: narrow static guards pass. They do not prove full computed-token, route, export, film-frame, contrast, or accessibility acceptance.

## Demo accounts

All seven accounts use the exact password `Demo@12345`:

| Email | Role | Workspace / scope |
|---|---|---|
| `owner@manjunatha.demo` | Owner | Sri Manjunatha Agencies |
| `desk@manjunatha.demo` | Order desk | Sri Manjunatha Agencies |
| `delivery@manjunatha.demo` | Delivery manager | Sri Manjunatha Agencies |
| `sales@manjunatha.demo` | Salesman | Sri Manjunatha Agencies; seeded beats 1 and 2 |
| `accounts@manjunatha.demo` | Accounts | Sri Manjunatha Agencies |
| `owner@mysurufresh.demo` | Owner | Mysuru Fresh Foods |
| `admin@patti.demo` | Platform admin | Platform scope; separate admin routes |

With the demo mode UI, `/login` shows chips that prefill these accounts. Retailers do not log in; the simulator acts as a seeded shop.

## Architecture and data boundaries

- `client/src/pages/` contains the landing, login, public, workspace, operations, detail, and fallback page components.
- `server/patti/core.ts` owns the Patti schema bootstrap, seed, bcrypt/session helpers, tenant context, and audio-storage/transcription handoff.
- `server/patti/parser.ts` implements the current generalized deterministic order parser; the mixed sample is test evidence, not an exact-transcript parser branch.
- `server/patti/routes.ts` exposes public sample/try, auth, dashboard, orders, catalogue, retailers, review, runs, simulated Tally, reports, settings, activity, and simulator routes.
- `server/extensions.ts` adds password reset, invites, team listing, prices, aliases, beats, templates, retailer detail, PDFs, and admin statistics/dictionary reads.
- `drizzle/patti-schema.ts` and the idempotent DDL define tenant-scoped tables for users, sessions, distributors, SKUs, aliases, prices, retailers, messages, transcripts, orders, lines, review, runs, stops, Tally sync, settings, and activity.
- Private audio is stored with a private storage key; order detail requests a short-lived signed URL and does not render a stable public media URL.
- The application uses the Manus-provisioned database. There is no Supabase, Firebase, external queue, payment gateway, or required third-party API key in the demo path.

## Definitions used in the UI and API

These meanings come from Section 3.1 of `docs/REQUIREMENTS.md`:

- **Distributor:** a workspace containing catalogue, price lists, retailers, beats, staff, and a WhatsApp number.
- **Retailer:** an opted-in shop with contact, language, beat, price tier, credit limit, and location/context.
- **SKU:** a sellable product with code, name, brand, category, pack size/unit, case size, MRP, weight, stock flag, and aliases.
- **Price list:** prices per SKU for tier A, B, or C with validity dates; a retailer belongs to one tier.
- **Message:** an inbound or outbound text, audio, button, list, or template message in a retailer conversation.
- **Mention:** a phrase in a message referring to a product, including quantity, unit, and size words.
- **Order line:** a mention mapped to a SKU with quantity, unit, price, confidence, and match method.
- **Order:** lines from messages moving through `Understood`, `Awaiting confirmation`, `Confirmed`, `Packed`, `Out for delivery`, and `Delivered`, or `Needs review`, `Cancelled`, and `Partly delivered`.
- **Beat / delivery run:** a beat groups shops visited on set days; a run is a vehicle trip with stops and loading/pick information.
- **Tally sync:** a confirmed order represented in the simulated sync log as a sales order post.

## Current understanding and matching pipeline

1. Input is normalised with NFKC, lowercasing, punctuation removal, and whitespace collapsing.
2. Quantity words currently come from the shared deterministic dictionary for English, Hindi, and Kannada examples; missing quantity stays `null` and becomes `ask_shop` rather than silently becoming one.
3. Unit detection covers case/local case words, packet, kg, gram, litre, and dozen forms in the shared helper.
4. Approved aliases are loaded for the tenant and matched deterministically; multiple mentions are isolated so pack-size words are not misread as a second quantity.
5. Prices come from the retailer's tenant price tier. Case lines apply the SKU case size when the parsed unit is `case`; missing price, minimum quantity, and case-only incompatibility do not invent a price or quantity.
6. A low/uncertain result is represented as a review/ask-shop line. Human review can choose a tenant SKU and, when requested, persist a learned alias.

The requirements also describe a built-in LLM, transliteration, fuzzy/sounds-like/history/embedding matching, calibrated thresholds, jobs, and editable dictionaries. Those are not all implemented in this handoff; see the feature matrix and outstanding work.

## Credits and contact

The required source/footer notice is:

> Design & developed by mydesignnexus — https://www.mydesignnexus.in/

The public contact is:

> WhatsApp Contact: +91 8861 241984

These values are sourced by `shared/credits.ts` where the implemented components import them. The narrow actual-source and bundle credit guards pass, but coverage of every required route, export, email, video frame, and social image is not yet audited; do not shorten or move the credit into shop messages or Tally vouchers.

## WhatsApp simulator and going-live boundary

`/app/simulator` is always labelled as a simulator. It can select a seeded shop, send text, hold to record browser audio, choose an API fixture, and display persisted inbound/outbound messages. A shop's explicit confirmation is the only confirmation path in the current order pipeline. `STOP` records opt-out and suppresses later outbound simulator messages.

The intended live adapter contract and exact missing work are documented in [docs/WHATSAPP.md](docs/WHATSAPP.md). There is no verified live webhook, signature checker, media downloader, encrypted credential flow, or real send in this demo. No API key is needed to explore the simulator.

## Tally bridge boundary

The UI and API expose simulated Tally statuses and a retry action. `server/patti/routes.ts` reports `mode: "simulated"` and `liveBridge: false`. The selected audit includes a controlled simulated failure/retry, not an external accounting post. The required outbound WebSocket bridge, fake Tally server integration, XML request/response path, bridge token, and retry worker are not verified here.

## Product film

The film workspace contains a nine-scene script, exact layout copy, a capture plan, local Anek fonts, audio slots, and a renderer. The current rendered draft is 125.52 seconds at 30 fps with 1080p, 720p, and WebM outputs and seven clips. It uses nine Manus TTS scenes totalling 252 words at 48 kHz plus the original Manus music track at approximately 126 seconds. The native video review found populated app content, legible 720p framing, a persistent badge during the app demonstration, clear narration, and the exact contact outro; that review is draft assessment only and supplies no numeric sync/WER/loudness gate.

The 125.52-second draft has 1080p/720p/WebM outputs and seven clips, nine Manus TTS scenes (252 words at 48 kHz), and original Manus music. Fourteen media assets are uploaded to managed storage and wired through client/public/film.json. Focused phone/desktop player tests pass. Loudness is -16.9 LUFS with -1.9 dB true peak. Native final-mix STT gives raw lexical WER 8.27% (including digit/spelling differences) and chapter offsets +340 to +420 ms, outside the +/-200 ms target; visual bullet/click/highlight offsets and per-frame badge/OCR remain unmeasured. Strict film acceptance is blocked; draft:true and syncPassed:false remain.

## Further handoff documents

- [TODO.md](TODO.md): phases, exact acceptance criteria, and next actions.
- [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md): criterion-by-criterion status; not a full-pass declaration.
- [docs/FEATURE_MATRIX.md](docs/FEATURE_MATRIX.md): controls, endpoints, tables, roles, evidence, and status.
- [docs/SCREEN_INVENTORY.md](docs/SCREEN_INVENTORY.md): route/state inventory derived from code; not a completed viewport audit.
- [docs/WHATSAPP.md](docs/WHATSAPP.md): simulator behavior and live adapter handoff.
- [docs/DESIGN_CONFORMANCE.md](docs/DESIGN_CONFORMANCE.md): token/design evidence and unverified audit items.
- [docs/OUTSTANDING.md](docs/OUTSTANDING.md): prioritised production gaps versus functioning demo behavior.

## Final verification commands and delivery boundary

`pnpm check`, `pnpm test`, `pnpm build`, `pnpm check:credits`, `pnpm lint:design`, `pnpm fixtures:run`, `pnpm audit:feature`, and `pnpm audit:ui` are runnable. `pnpm film:draft` renders the draft media. `pnpm film` invokes the renderer and strict film gate, while `pnpm check:film` reports the remaining film acceptance state. Do not interpret a successful draft encode, the narrow static design guard, or the source/bundle-only credit guard as production acceptance.

The measured build-only budget in `docs/PERFORMANCE.json` passes for the first authenticated bundle, but this is not Lighthouse, LCP, INP, CLS, Android, or voice-latency evidence.

The deliverable remains in Preview with a saved checkpoint and autopublish false. It is not published because full all-state/manual/feature acceptance and strict film gates remain unmet.
