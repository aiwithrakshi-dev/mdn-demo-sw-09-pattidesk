<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti outstanding work

This list is the honest handoff boundary. It separates what the demo can currently demonstrate from what still blocks production acceptance. No item is silently treated as complete because a route or button exists.

## Functioning demo slices to preserve

These are the behaviors worth keeping stable while completing the gaps:

- Seven seeded accounts use the exact password `Demo@12345`; selected evidence verifies all seven logins, while the complete endpoint-by-role matrix remains open.
- The managed database bootstrap/seed verifies 300 SKUs, 2,000 aliases, 120 retailers on the main demo tenant, 3,000 orders across 60 days, 25 open reviews, a second tenant with 40 SKUs/15 retailers, and two failed simulated Tally rows. QA-created records are labelled and do not change these baseline totals.
- The deterministic mixed sample produces exactly three lines: Surya Gold sunflower oil 1 L (2 cases), Kaveri sugar 1 kg (5 kg), and Nandi biscuits 500 g (1 case).
- Approved-alias deterministic parsing, quantity/unit handling, tier price lookup, case-size multiplication in the general parser, and integer-paise totals are implemented.
- Simulator text/fixture paths persist messages and orders; `STOP` suppresses later simulator outbound messages; explicit shop confirmation is required.
- Review resolution can choose a tenant SKU and approve a learned alias; price edits use owner password step-up; reset/invite routes use hashed single-use tokens and simulated outbox rows.
- Basic dashboard, orders, catalogue, retailer, review, run, driver, simulated Tally, reports, activity, settings, prices, aliases, beats, templates, admin stats, and PDF routes exist.
- Public landing, trial, guides, privacy, terms, contact, shared credits, and no-payment/no-real-send copy exist.
- `pnpm test` evidence is 5 files / 31 tests passing; this is not a full acceptance result.

## Priority P0 — blocks a production or acceptance claim

### P0.1 Baseline checks — repaired, evidence recorded

**Verified:** TypeScript check is clean. The automated suite passes 5 files / 31 tests, including the generalized deterministic parser. The narrow static colour/gradient guard and actual source/bundle credit guard pass; these guards do not prove full route/film/design acceptance.

**Next step:** Preserve these baselines while closing the remaining production gaps.

### P0.2 Run the role, tenant, beat, and consent matrix

**Gap:** Selected evidence now covers all seven logins, Accounts mutation denial, sales beat filtering, tenant isolation, and a separate sixth-failure lockout account. It does not cover every endpoint for every role and both tenants. Cross-beat access, all Accounts actions, broader mutation denial, and the complete consent matrix still need evidence.

**Next step:** Add Supertest/API tests for every endpoint in `FEATURE_MATRIX.md`; include six wrong passwords, Accounts actions, owner/order-desk/delivery/salesman/accounts/admin, both tenants, and STOP before/after sends.

### P0.3 Complete the 40-fixture evidence suite

**Gap:** The generalized parser passes 5/5 deterministic text cases: romanised Kannada, romanised Hindi, English, missing quantity, and unsupported fractional quantity. This is not the required 40 short audio notes with expected transcripts and order lines, speech-recognition accuracy, or language-level precision/recall.

**Next step:** Add the fixture manifest/audio/transcript/expected-lines records, run deterministic/parser/STT flows, and publish language-level precision/recall plus failures.

### P0.4 Close the Section 15 UI audit

**Verified scope:** 392 populated captures across 28 routes, seven viewport sizes and two themes; zero page-overflow/uncaught-runtime findings and zero violations in the sampled axe runs after targeted repairs. This is a merged initial capture matrix plus focused post-fix and film-route refreshes, not a fresh all-state/manual/worst-case audit or 9/10 score.

**Next step:** Implement missing clipping/overlap/token-geometry checks, all dialog/loading/error/long-content states, manual keyboard/screen-reader/zoom/low-end passes and independently recorded screen scores. Do not interpret sampled axe closure as WCAG certification.

### P0.5 Close the Section 16 feature audit

**Verified scope:** 27/27 selected API checks plus the separate selected restart proof. Selected order, lines, event count, consent, run stops, approved learned alias and simulated Tally records survived a controlled managed-server restart; the PDF endpoint still works. The local film manifest SHA is unchanged, which is not proof of a database videos catalogue. See docs/RESTART_PERSISTENCE.json.

**Next step:** Add the role-based click crawler and exhaustive endpoint/role, mutation, scheduled-job and Section 5 flow evidence. Existing selected checks do not close the full feature matrix.

### P0.6 Finish or explicitly gate the product film

**Measured draft:** The 125.52-second draft has 1080p/720p/WebM outputs and seven clips, nine Manus TTS scenes (252 words at 48 kHz), and original Manus music. Fourteen media assets are uploaded to managed storage and wired through client/public/film.json. Focused phone/desktop player tests pass. Loudness is -16.9 LUFS with -1.9 dB true peak. Native final-mix STT gives raw lexical WER 8.27% (including digit/spelling differences) and chapter offsets +340 to +420 ms, outside the +/-200 ms target; visual bullet/click/highlight offsets and per-frame badge/OCR remain unmeasured. Strict film acceptance is blocked; draft:true and syncPassed:false remain.

**Next step:** Re-time the audio-leading silence/cuts using measured word onsets, audit digit/spelling normalization without hiding raw WER, record genuine word-aligned UI actions, measure visual cue offsets, run frame badge/OCR and coverage gates, then re-render and recheck. Keep unpublished until accepted.

## Priority P1 — production behavior gaps

### P1.1 Implement the live WhatsApp adapter, but keep it off by default

Implement webhook verification/signature/replay handling, encrypted credentials, media download/statuses, approved templates, provider IDs, opt-in/STOP enforcement, retries, and an explicit disabled state. Document a real test-number run. Until then, `/app/simulator` is the only safe path. See `docs/WHATSAPP.md`.

### P1.2 Implement the Tally bridge and fake server

Add `examples/tally-bridge`, `examples/fake-tally`, outbound WebSocket connection, bridge token, XML request/response, failure/retry behavior, and end-to-end evidence. Keep the current simulated mode visibly separate; the selected simulated failure/retry is not a live bridge.

### P1.3 Implement durable jobs and cron

The admin stats response currently says `Synchronous request pipeline; durable job queue not implemented`. Add managed database-backed jobs with row locking, retries, concurrency, job runs, outbox delivery, and workers for transcription, understanding, reminders, cut-off rollover, run planning, PDFs, Tally, embeddings refresh, retention, and simulated delivery.

### P1.4 Complete understanding/matching depth

The current parser is deterministic and approved-alias based. Implement or deliberately scope and document the missing built-in LLM JSON path, transliteration, fuzzy/Jaro-Winkler/trigram, sounds-like, meaning/history signals, calibrated thresholds, local embeddings, and editable dictionaries. Keep the invariant that quantity is never silently invented.

### P1.5 Complete import/pricing/catalogue behavior

Implement Excel/CSV ImportMapper with validation/preview/errors, price-list import, stock/substitute acceptance, minimum/case-only rules, audit entries, and restart persistence. The current UI CSV import is not evidence of the complete requirement.

### P1.6 Complete confirmation, messages, and reminders

Connect saved Kannada/Hindi/English templates to the actual pipeline (currently `pipelineUsesTemplates:false`), implement numbered medium-confidence replies, voice edits, versioned slips, cut-off rollover, two-hour reminders, opted-in usual-order watch, and customer-facing delivery updates.

### P1.7 Replace or reconcile PDF generation

The current endpoints generate PDFs with PDFKit. The requirement specifies Playwright Chromium. Decide whether to implement the required ChromePDF path or record an approved scope change; then test pick lists, loading sheets, delivery slips, page breaks, footer, Indian money, long names, and script content.

### P1.8 Complete admin surfaces

`/admin/stats` is functional. Admin plans, dictionary editing, watermark editing, queue/system detail, latency, job runs, and distributor management are not complete. Implement distinct routes and server authorization rather than allowing all admin nav entries to render the same generic Admin component. The current console was corrected to avoid an invalid distributor-settings fetch and now explicitly labels platform configuration read-only.

### P1.9 Complete the screen/component implementation

The living style guide and owner-only Team invite/list screen now exist. Complete screen-state coverage remains unverified. Confirm or remove unused `Home.tsx`/generic `NotFound.tsx` starter content. Implement missing state variants, word-level audio highlighting, required dialogs/sheets, and visible disabled-control reasons.

## Priority P2 — hardening and delivery evidence

### P2.1 Credits and asset guard

The actual source/bundle credit guard now passes, and the required `check:credits` script is present. This remains a narrow guard: run and retain checks for every hand-written source header, package/project metadata, bundle banners, exact wording, route visibility, PDF/export/CREDITS.txt rules, social image, and film-frame badge. Keep the credit out of shop messages and Tally vouchers.

### P2.2 Responsive/accessibility/performance proof

The populated UI capture run and initial axe/layout findings are recorded, with targeted repair running for 58 exact failed combinations. Run keyboard/screen-reader/manual passes, axe, contrast, focus, 320px/200% zoom/text-spacing, reduced motion, low-end Android, slow 4G, long strings, 500-order inbox, 60-stop run, and film readability. Record LCP/INP/CLS, JS/3D budgets, and route-specific findings. The build-only bundle budget is not a substitute for these checks.

### P2.3 Security/privacy/reliability proof

Add request IDs, an explicit Origin/CSRF policy compatible with secure cross-site Preview cookies, masked logs/exports, secret scanning, encrypted credential verification, webhook idempotency, graceful shutdown, environment validation, audio retention deletion, retailer deletion/opt-out handling, and dependency/source scans.

### P2.4 Publish the evidence pack

Deliver the live URL, exact demo accounts, final film/clips and links, screenshots of all main screens including simulator/review/driver phone views, fixture result table, pick/loading/delivery PDFs, Tally log, all named docs, and a residual-risk statement. The current deliverable remains in Preview with a saved checkpoint and autopublish false; it is not published because the acceptance and strict film gates remain unmet.

## Explicit non-claims at handoff

- No full production pass.
- No full all-state/manual UI audit or feature-execution audit; populated captures and selected API evidence are not complete acceptance.
- No 9/10 screen scores.
- No verified live WhatsApp adapter or real send.
- No verified live Tally bridge, fake server, or external accounting post.
- No embeddings or complete advanced matcher.
- No durable row-locked job queue/cron workers.
- No full 40-audio-fixture precision/recall report.
- Film loudness and raw WER/onsets are measured, but full sync, visual cue, frame-badge/OCR, all-text 720p readability and production publication acceptance are not passed.
- No claim that PDFKit satisfies the required ChromePDF implementation.
- No verified cut-off rollover, numbered choices, substitutions, reminders, vehicle capacity, 3D implementation, or complete CSRF/security proof.
- No external database, payment gateway, analytics, or API key requirement for the simulator demo.

## 2026-12-04 authentication correction (focused, not full acceptance)
Login’s accidental second grid row is repaired using a shared isolated auth shell. Invitation-only `/signup`, activation, recovery and reset share form geometry and honest success/error states. Evidence: 90 default and 20 non-default combinations in both themes, 18 interactions, 7 supplementary checks and 31 tests. See `AUTH_AUDIT_REPORT.md` and `AUTH_IMPLEMENTATION.md`.

Live auth still requires explicit demo seed/credential/link gating, real out-of-band delivery, CSRF/origin protection, durable throttling (including invites), atomic invite/outbox writes and revoke/reissue/concurrent-token handling. Manual screen-reader, real-device/soft-keyboard and full zoom checks were not performed. Earlier all-product/film blockers remain open.
