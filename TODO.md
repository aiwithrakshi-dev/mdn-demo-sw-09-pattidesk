<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti handoff TODO

This is an evidence-led implementation plan, not a completion checklist. The source of truth is `docs/REQUIREMENTS.md`; this file preserves the requested phase order and the explicit final criteria. Status vocabulary is deliberately narrow:

- **verified** — evidence is recorded and the behavior was exercised or directly verified.
- **implemented-unverified** — code or a route exists, but the required end-to-end, restart, role, viewport, or audit evidence is not recorded.
- **missing** — the required capability is not present or is explicitly disabled.

No phase below should be read as a full production pass. The demo can be explored with the managed Manus database and simulator; the outstanding production work is substantial.

## Phase plan and outcome

### Phase 1 — Skills and plan
**Criteria:** Read Sections 1–21; record the plan; install/review the requested design skills; log skills in `docs/SKILLS_USED.md`.

**Outcome:** `plan.md`, `DESIGN.md`, `docs/DECISIONS.md`, and the requirements are present. The design-skill repository was cloned for readable local use, but persistent Skills-library registration and the requested `docs/SKILLS_USED.md` evidence are not present.

**Status:** implemented-unverified. **Next:** record the actual skill inventory/installation evidence or explicitly close the gap as not performed.

### Phase 2 — Design system and credits
**Criteria:** Implement Section 6 tokens, fonts, shared components, motion primitives, allowed 3D scenes/fallbacks, style guide, `lint:design`; implement Section 14 shared credits/contact, source headers, bundle banner, visible footers, `check:credits`, and route coverage.

**Outcome:** Token CSS, Anek assets/use, order-slip UI, GSAP/Lenis landing code, credit/contact components, and film badge source exist. Some source files still lack the required header; the fallback 404 and example page are not conformance evidence. Full style-guide states, 3D scene, bundle banner, route-by-route credit check, and audit scripts are not verified.

**Status:** implemented-unverified. **Next:** finish source/bundle/route credit guard, implement or document 3D/fallback scope, run design lint and the full component/state audit.

### Phase 3 — Data, fixtures and seed
**Criteria:** Use the managed database with Drizzle migrations and idempotent seed; provide 300 SKUs, 2,000 aliases, tiers, 120 retailers on six beats, about 3,000 orders over 60 days, review queue, runs, sync history, 40 fixture voice notes, and a second tenant.

**Outcome:** Backend seed evidence verifies 300 SKUs, 2,000 aliases, 120 main retailers, 3,000 orders across 60 days, 25 open reviews, two tenants, 40/15 second-tenant records, and two failed simulated Tally rows. The current public/simulator fixture API exposes one fixture; the requested 40 expected transcript/line fixtures are not present as a verified suite.

**Status:** implemented-unverified. **Next:** add/verify all 40 fixture records and expected results, then run the per-language precision/recall table.

### Phase 4 — Auth, roles, step-up and isolation
**Criteria:** bcrypt/argon2 passwords, session cookie/hash, lockout, audit logging, step-up, hashed single-use reset/invite tokens, tenant isolation, salesman beat limits, encrypted credentials, prompt safety, privacy controls.

**Outcome:** Seven seeded logins are backend-verified; bcrypt cost 12, hashed sessions, 5-failure/15-minute lockout logic, role checks, tenant scoping, salesman beat filtering, and password reset/invite token storage exist. Step-up is implemented for price/team operations. Live credential encryption, webhook secret handling, complete audit/privacy tests, and all role/isolation matrix evidence are not verified.

**Status:** implemented-unverified. **Next:** run Supertest role/cross-tenant/cross-beat tests and complete security/secret/privacy review.

### Phase 5 — Catalogue, aliases, price lists and imports
**Criteria:** SKU and alias CRUD, approved/pending learning, Excel/CSV import mapping, tiers, stock flags, substitutes, and persistence.

**Outcome:** Catalogue GET/POST, CSV UI import, prices GET/PATCH with owner password step-up, aliases GET/POST/approve, seeded tiers, stock flags, and substitute field exist. Excel mapping, full import validation, substitute acceptance, and complete persistence/restart evidence are not verified.

**Status:** implemented-unverified. **Next:** implement the required import mapper/Excel path and test stock/substitution/tier edge cases after restart.

### Phase 6 — Retailers, beats and consent
**Criteria:** Retailer CRUD, six beats, opted-in/opted-out consent, beat permissions, profile/history/conversation, deletion/privacy handling.

**Outcome:** Retailer list/create/detail, seeded beats, beat create route, salesman beat filtering, simulator `STOP`, and profile/history reads exist. Full retailer edit/delete, explicit opt-in flow, deletion request, and all consent/reminder tests are not verified.

**Status:** implemented-unverified. **Next:** complete consent lifecycle and test every role plus opted-out suppression.

### Phase 7 — Simulator and WhatsApp adapter
**Criteria:** Simulator has generic PhoneFrames, text/audio/fixture input, same pipeline/templates/rules, sent/delivered/read states, and a documented live adapter with webhook/media/signature/template behavior.

**Outcome:** Simulator route supports seeded shop selection, text, browser hold-to-record, fixture selection, persisted messages, and explicit confirmation; it is visibly simulator-only. Templates are stored/read but `pipelineUsesTemplates: false`; delivered/read simulation is not fully evidenced. No working live adapter/webhook is present.

**Status:** implemented-unverified for simulator; missing for live adapter. **Next:** finish simulator state evidence, then implement live adapter behind explicit credentials and signature checks.

### Phase 8 — Speech to text
**Criteria:** Normalize audio with ffmpeg; use Manus/local/self-hosted speech; retain timings/language/confidence; low confidence asks/reviews; retention is configurable.

**Outcome:** Audio is stored privately and sent to the configured Manus transcription helper; transcript rows can include segments. One generated WAV fixture and explicit transcript labeling exist. ffmpeg normalization, confidence/retention jobs, 40-note coverage, and timing evidence are not verified.

**Status:** implemented-unverified. **Next:** add normalization/retention policy and run the complete fixture suite with measured latency.

### Phase 9 — Understanding
**Criteria:** Intent and mentions from validated LLM JSON, deterministic fallback, multilingual number/unit/size dictionaries, no invented quantities.

**Outcome:** Zod input validation, deterministic intent parsing, shared number/unit dictionaries, and no-quantity `ask_shop` behavior exist. The current understanding path is deterministic; built-in LLM JSON, editable Admin dictionaries, and complete intent coverage are not verified.

**Status:** implemented-unverified. **Next:** decide and implement the model path or document the deterministic-only scope, then test all intents and dictionaries.

### Phase 10 — Matching, pricing and checks
**Criteria:** Transliteration, exact/fuzzy/sounds-like/meaning/history candidates, thresholds, price-tier/case/minimum/stock/substitute checks, integer-paise totals.

**Outcome:** Approved-alias deterministic matching, fixture-specific pack handling, tier pricing, case/minimum checks, stock status, and paise totals exist. Embeddings, transliteration, fuzzy/sounds-like/history/meaning scoring, calibrated thresholds, substitute acceptance, and full invariant tests are not verified.

**Status:** implemented-unverified. **Next:** implement or explicitly scope the missing matcher signals and run fixture precision/recall plus pricing invariants.

### Phase 11 — Confirmation, edits, cut-offs and reminders
**Criteria:** Language templates with Confirm/Change/Cancel, retailer confirmation required, voice/text edits create a new version, cut-off rollover, reminders, and audit events.

**Outcome:** Simulator explicit-confirm path, edit-to-awaiting-confirmation behavior, cancel path, and order event/activity writes exist. Full template pipeline, versioned slips, cut-off rollover, reminders, and scheduled jobs are missing/unverified.

**Status:** implemented-unverified. **Next:** implement cut-off/reminder/versioning jobs and prove the full confirmation/edit lifecycle.

### Phase 12 — Today, orders and review desk
**Criteria:** Today inbox/KPIs, order detail with audio/transcript/line highlights/history, review one-at-a-time with SKU picker, audio-from-word, alias approval, and keyboard shortcuts.

**Outcome:** Today, orders, detail, review list, SKU search, alias approval, `R`/`N` shortcuts, loading/empty/error states, and order actions exist. The UI uses a simple audio element/waveform rather than verified `wavesurfer.js` word highlighting; review audio-from-word, full dialog states, and click-every-control evidence are not verified.

**Status:** implemented-unverified. **Next:** complete transcript/word alignment and run the route/state/keyboard/accessibility audit.

### Phase 13 — Delivery runs, PDFs and driver view
**Criteria:** Capacity-aware beat runs, pick list/loading sheet/shop slips as PDFs, phone-first driver view, delivered/partly/returned records, and shop updates.

**Outcome:** Run planning, stops, delivery/partial/return actions, driver view, order/run PDF endpoints, and PDF footer exist. Planning does not prove vehicle capacity or beat sequencing; PDF output uses PDFKit while the requirement calls for Playwright Chromium; outbound shop updates and full PDF content evidence are not verified.

**Status:** implemented-unverified. **Next:** implement capacity/sequence logic, Chrome PDF generation, delivery messaging, and document-content tests.

### Phase 14 — Tally sync, bridge and fake server
**Criteria:** Simulated sync plus real outbound WebSocket bridge to TallyPrime/fake Tally, XML, bridge token, status/failure/retry.

**Outcome:** Simulated Tally rows, visible failures, and retry route/UI exist. Live bridge, fake Tally server, XML, bridge token, and durable retry are missing.

**Status:** implemented-unverified for simulator; missing for bridge. **Next:** build examples and end-to-end bridge tests without requiring a cloud API key.

### Phase 15 — Reports, usual-order watch, settings, admin and jobs
**Criteria:** Reports by day/beat/SKU, usual-order watch/reminders, settings, admin distributors/plans/dictionaries/watermark/system, durable row-locked jobs and cron.

**Outcome:** Basic status/source reports, settings, activity, admin stats, and a view-only dictionary response exist. Admin plans/dictionary/watermark editing are incomplete; usual-order watch, jobs/cron, queue metrics, and full reports are missing. Admin stats explicitly reports synchronous pipeline and disabled live integrations.

**Status:** implemented-unverified. **Next:** implement durable jobs/cron, complete admin surfaces, and test report correctness.

### Phase 16 — Landing, film section, `/try`, `/guides`, Contact us
**Criteria:** Landing order, film immediately after hero, public trial, guides, local-language examples, contact/credit, no invented claims, film media metadata and captions.

**Outcome:** Landing, `/try`, `/guides`, privacy, terms, contact section, credit, and simulator-safe copy exist; the film section falls back to a poster/walkthrough until `/film.json` media exists. `/humans.txt` and a real final embedded film are not verified. The landing includes a static WebP counter poster, not interactive 3D.

**Status:** implemented-unverified. **Next:** complete final film media and public metadata, then audit every public route at all required viewports/themes.

### Phase 17 — Tests, performance and hardening
**Criteria:** Vitest/Supertest/Playwright/film tests, performance budgets, error boundaries/request IDs/retries/graceful shutdown, strict lint/checks, and deploy verification.

**Outcome:** Existing Vitest/platform tests pass in the parent audit; ErrorBoundary and basic validation exist. Full 40-fixture tests, Supertest role suite, Playwright audits, performance budgets, request IDs, durable retries, lint scripts, and deploy checks are not verified.

**Status:** implemented-unverified. **Next:** add the missing test/measurement scripts and record reproducible results.

### Phase 18 — Post-build UI audit
**Criteria:** Inventory every route/control/state; capture seven viewports and both themes; automated overflow/clipping/spacing/alignment/typography/contrast/state checks; expert scores at least 9; fix all Critical/High/Medium findings.

**Outcome:** This handoff contains a code-derived screen inventory and conformance notes. `scripts/ui-audit.mjs` is now running a partial 27-route/378-check UI pass, with roughly 350 checks reached; the first pass lacked seeded runs and no final report or expert scoring is present.

**Status:** implemented-unverified. **Next:** rerun after frontend/parser repair with seeded runs, complete all required states/viewports/themes, publish `docs/UI_AUDIT_REPORT.md`, and do not report a score until evidence exists.

### Phase 19 — Feature execution audit
**Criteria:** Complete feature matrix, click every enabled control per role, prove persistence after reload/API/server restart, prove no fake data, test roles/isolation, run every Section 5 flow, and produce a passing feature audit report.

**Outcome:** The feature matrix is now a handoff map, not a passing report. `scripts/feature-audit.mjs` and `docs/FEATURE_AUDIT_REPORT.md` exist; the current selected API report records 13/23 checks passing, while the initial run was disrupted by a server restart and must be rerun after parser work. No full restart matrix or all-controls result is present.

**Status:** implemented-unverified. **Next:** rerun the selected API suite after the parser agent finishes, then expand to role-based control crawling, persistence/restart checks, all Section 5 flows, and a row-linked report.

### Phase 20 — Product film
**Criteria:** Produce 100–130 second 1920×1080/30fps and 720p film with Manus narration, measured audio-first timeline, real UI clips, continuous music, badge every frame, coverage, sync/WER/loudness/readability checks, and landing embed immediately after hero.

**Outcome:** `film/script.json`, scene source, local fonts, coverage, capture plan, and draft QA exist. Parent TTS/audio/render was active; final synchronization is unknown and must remain pending. One generated WAV fixture is present, but final film outputs and `film/SYNC_REPORT.md` are not verified.

**Status:** implemented-unverified for source; missing for final deliverables. **Next:** finish nine WAVs, capture stable real UI, render, run STT/media audits, publish metadata, and re-run after UI changes.

### Phase 21 — Checklist and deliverables
**Criteria:** Report live URL/accounts, film and clips, screenshots, fixture results, PDFs, Tally log, all named docs, and anything incomplete.

**Outcome:** Accounts and this handoff set are documented. No claim is made that all screenshots, fixtures, final film, live URL, or audit reports are delivered.

**Status:** implemented-unverified. **Next:** complete the acceptance and outstanding-gap evidence pack after phases 18–20.

## Exact Section 20 acceptance criteria

These are copied from `docs/REQUIREMENTS.md` Section 20. The status is intentionally explicit rather than a blanket tick.

| Requirement clause | Status | Evidence / gap |
|---|---|---|
| All seven demo accounts sign in; a sixth wrong password locks the account; the salesman sees only beats 1 and 2; Accounts cannot edit orders. | implemented-unverified | Seven account login is backend-verified; lockout, salesman boundary, and Accounts mutation denial need a recorded role test matrix. |
| A Kannada voice note recorded in the simulator becomes an understood order with transcript, highlighted mentions and priced lines; every fixture voice note produces its expected lines (precision and recall reported per language). | implemented-unverified | Audio/storage/transcription path and fixture handling exist; parser generalisation/multilingual checks are in progress, while highlighted UI, 40-fixture set, and precision/recall are not complete. |
| The shop gets the slip in its language, edits by voice, and confirms; nothing is Confirmed without that; an order after cut-off moves to the next day with the shop told. | implemented-unverified | Explicit confirmation and text edit guards exist; voice edit, full template pipeline, cut-off rollover, and reminder evidence are absent. |
| A Medium line is resolved by the shop's numbered reply; a Low line is resolved in review, its alias approved, and the same phrase matches automatically next time. | implemented-unverified | Review/alias routes exist; numbered-choice workflow and automatic next-time proof are not recorded. |
| Imports, tiers, stock flags and substitutes work; totals always equal their lines. | implemented-unverified | CSV/catalogue, tiers, stock, and paise totals exist; Excel/import mapper, substitute acceptance, and invariant suite remain. |
| Runs respect vehicle capacity; pick lists, loading sheets and slips print; the driver view records delivered, partly delivered and returned stops; shops get updates. | implemented-unverified | Run/driver/PDF routes exist; capacity algorithm, ChromePDF requirement, and outbound updates are not verified. |
| Tally sync works simulated and through the bridge with the fake Tally server, including a failure and retry. | implemented-unverified | Simulated status/failure/retry works in code; bridge/fake server/XML evidence is missing. |
| Opted-out shops receive nothing; the usual-order watch lists the right shops and sends reminders only to opted-in ones. | implemented-unverified | STOP suppression exists; usual-order watch and reminder job are missing. |
| Product film: 100 to 130 seconds in the Section 13 layouts; Manus voiceover in sync (`film/SYNC_REPORT.md` all passing, every feature in `film/coverage.md`); sound within limits; the badge on every frame; directly after the landing introduction with poster, captions, chapters and transcript; clips on `/guides`; no sound autoplay or layout shift. | implemented-unverified | Script/coverage/source and poster fallback exist; final render, sync, media checks, clips, and embed metadata are pending. |
| Credits and contact: `check:credits` passes; the full credit and the WhatsApp contact show on Patti's own pages and in the app; PDFs carry the small credit; messages to shops and Tally vouchers stay clean. | implemented-unverified | Shared credit and several visible surfaces/PDF footer exist; guard script and every-route verification are absent. |
| `docs/UI_AUDIT_REPORT.md`: the layout checks pass at all seven viewports in both themes, every screen scores at least 9 on every line, and no Critical, High or Medium finding is open. | missing | No full UI report or scores are claimed. |
| `docs/FEATURE_AUDIT_REPORT.md`: every feature matrix row passes, the crawler finds no dead controls or errors, and data survives a server restart. | missing | No full feature report/crawler/restart evidence is claimed. |
| `lint:design`, the style guide and visual regression pass; reduced motion is respected; 3D only on the three allowed screens with fallbacks; performance targets met; all tests pass; zero serious or critical axe violations. | implemented-unverified | Some motion/theme/source code and current tests exist; lint, style guide, visual regression, 3D, performance, and axe evidence are absent. |
| The repository contains no Supabase, payment, analytics or third-party database code or dependency, and no secret in any file. | implemented-unverified | No such demo integration is claimed; run a dependency/secret scan before production sign-off. |

## Authentication alignment correction — 4 December 2026
**Criteria (latest request):** Audit positioning/alignment of login and signup and provide corrected production-quality code. Preserve invitation-based team access, working reset/login, both themes, 360–1920 responsiveness and exact credits/contact. Do not claim full product production acceptance.
**Status:** Verified within this focused UI scope. Shared auth layout and invitation entry implemented; 90 default + 20 state combinations pass recorded geometry/axe checks, 18 interaction scenarios and 7 supplementary route checks pass; TypeScript/build and 31 tests pass. Evidence: `docs/AUTH_AUDIT_REPORT.md`. Live-authentication and broader production acceptance remain open.
