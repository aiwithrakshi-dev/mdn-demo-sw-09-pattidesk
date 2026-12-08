<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti backend

The Patti backend is an Express REST API mounted at `/api/v1`. It uses the managed MySQL `DATABASE_URL` through the existing `server/db.ts` Drizzle pool. The additive tables are defined in `drizzle/patti-schema.ts`; `drizzle/0001_patti.sql` is the checked-in migration, and the same additive DDL is applied idempotently on first Patti request/startup. Seed completion is recorded in `patti_seed_state`, so later boots do not overwrite catalogue, retailer, alias, order, or settings edits.

## Contract highlights

Public routes are `GET /public/sample`, `GET /public/fixtures`, `GET /simulator/fixtures`, and `POST /try`. `/try` accepts text or `{audioBase64,audioMime}` (also `mimeType` for browser compatibility), is limited to ten requests per source IP per minute, and returns the same labelled deterministic demo shape as the sample. Public audio is stored under private storage and sent to the configured Manus speech endpoint; an unavailable speech service is returned as an error rather than presented as a pretend transcript. The demo fixture transcript is labelled `fixture-transcript`.

Authentication is email/password with a 12-hour sliding, hashed `pt_session` cookie. New password hashes use bcrypt cost 12; the seeded first-run hashes and any legacy scrypt hashes remain verifiable for a non-destructive transition. Demo password: `Demo@12345`. `GET /auth/me` returns `{user:null}` when logged out. Cookies use `SameSite=None; Secure` when the forwarded public request is HTTPS (including Preview) and Lax for local HTTP.

Business routes include dashboard, orders/detail/actions, catalogue, retailers, review/resolve, runs/plan/actions, simulated Tally, reports, activity, settings, and simulator messages/send. All tenant queries include the authenticated distributor ID. Platform-admin sessions are deliberately rejected by ordinary tenant routes; parent-owned admin extensions should use the exported auth/database helpers for separate `/admin/*` routes. Salesman reads and simulator sends are limited to their seeded beat IDs.

Simulator inbound messages are persisted and parsed through the same deterministic path. `STOP` immediately records opt-out and suppresses all later outbound messages. Explicit shop replies (`haudu`, `haan`, `yes`, `ok`) are the only way an awaiting order becomes Confirmed; staff confirm actions return `SHOP_CONFIRMATION_REQUIRED`. Fulfilment transitions are guarded: confirmed → packed → out for delivery → delivered/partly delivered. Staff edits recompute all line totals and order total, reset the order to Awaiting confirmation, and clear confirmation/Tally state. Missing quantity, missing tier price, minimum quantity, and incompatible case-only rules produce `ask_shop` lines rather than invented values. Review resolution uses the retailer tier; approving an alias stores it as an approved human-learned alias.

Audio messages persist a private storage key and a `patti_transcripts` row with engine, detected language, text, and word/segment timings. Order detail attempts a 5-minute signed private audio URL and returns `null` when storage signing is not configured; private keys are never rendered as public stable URLs.

## Demo data verified

The v2 seed currently verifies 300 demo SKUs, 2,000 demo aliases, 120 Hubballi/Dharwad retailers, a second tenant with 40 SKUs and 15 retailers, 3,000 demo orders dated across the prior 60 days, explicit seeded shop-confirmation messages/events for confirmed historical orders, 25 open review items, demo settings, and two failed simulated Tally rows. The mixed fixture phrase `eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit` deterministically produces exactly three lines: Surya Gold sunflower oil 1 L (2 cases), Kaveri sugar 1 kg (5 kg), and Nandi biscuits 500 g (1 case). Case line prices include the SKU case size.

## Verification

`pnpm test` passes the existing platform tests plus the Patti primitive tests. Focused `tsc --noEmit` is clean for `server/patti/**`, `shared/patti.ts`, `drizzle/patti-schema.ts`, and server registration. The complete project check still has a pre-existing unrelated frontend implicit-`any` diagnostic in `client/src/pages/Workspace.tsx`; frontend ownership is outside this backend task.

## Remaining limitations

The live WhatsApp Cloud adapter, Tally bridge WebSocket, background row-locked job queue/cron workers, PDF generation, embeddings, full import pipeline, vehicle table/vehicle-capacity planning, password reset/invites, and admin dictionary/configuration surfaces are not claimed by this backend core. Parent-owned `server/extensions.ts` supplies additional routes such as reset/password, prices, aliases, beats, templates, admin stats, and PDFs. Demo audio is a provided WAV fixture with an explicit transcript label; generated multilingual voice coverage is not claimed. No payment or real WhatsApp send is performed.
