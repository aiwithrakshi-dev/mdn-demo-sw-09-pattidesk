<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti WhatsApp handoff

## Boundary

Patti currently provides a built-in simulator, not a verified live WhatsApp Business Cloud API integration. The simulator is the safe demo path and is always labelled:

> Simulator: no real WhatsApp messages are sent.

No API key is needed to explore the simulator. A distributor must not infer that a simulated outbound row was delivered to a real phone, and a simulated Tally row is not a real accounting post.

## Simulator behavior that exists

`/app/simulator` uses the same server-side order path for seeded demo shops:

1. The user selects a retailer returned by `GET /api/v1/retailers`.
2. The client loads the persisted thread with `GET /api/v1/simulator/messages?retailerId=...`.
3. The user can type a message, hold the microphone button to send browser audio, or choose an API fixture from `GET /api/v1/simulator/fixtures`.
4. `POST /api/v1/simulator/send` validates the payload with the shared Zod schema, checks tenant and salesman beat scope, writes the inbound message, and sends it through the deterministic parser.
5. An order with usable lines is persisted with order lines, an order event, and an outbound simulator message. Missing quantity or a review condition does not silently become quantity one.
6. A reply matching `haudu`, `haan`, `yes`, `ok`, or the supported confirmation forms finds the latest awaiting order for that shop, writes a `shop_confirmed` event, marks the order Confirmed, queues a simulated Tally row, and writes a simulator outbound confirmation.
7. A cancel reply can cancel an awaiting/review order. A text edit is parsed through the same path; staff edits reset the order to Awaiting confirmation.
8. The UI displays the thread in a generic phone frame. It does not copy WhatsApp's logo or visual identity.

The current fixture API exposes one deterministic `kn-basic` fixture with the transcript:

> eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit

The exact parser result is three lines. The requirements call for 40 fixture voice notes with expected transcripts/lines; that broader set is not present as verified evidence.

## Consent behavior

- `STOP`, `unsubscribe`, `ರukिए`/supported local stop forms are handled by `POST /api/v1/simulator/send` as an immediate opt-out.
- The server records `optedOutAt` on `patti_retailers` and stores the inbound message.
- Later simulator processing checks `retailer.optedOutAt` and does not write outbound messages.
- The current seed records demo retailers with `optedInAt`, but the complete opt-in conversation flow, deletion request flow, reminder once-per-day job, and privacy masking audit are not complete.
- The credit is intentionally not inserted into messages to shops; shop-facing copy belongs to the distributor relationship.

## Current template limitation

`server/extensions.ts` exposes `/templates` and `/templates/:id` for a saved template library. The response explicitly reports `pipelineUsesTemplates: false`, and the simulator currently writes built-in reply strings. Editing a saved template therefore does not prove that subsequent simulator messages use that edited template. This is an identified gap, not a hidden live-send claim.

## Live adapter contract from the requirements

The intended future adapter, kept off until configured and verified, must provide all of the following:

- `GET/POST /webhooks/whatsapp` verification/challenge handling as appropriate for the provider.
- Signature verification on every inbound payload, rejection of stale/unsigned requests, request IDs, and idempotent handling of repeated webhook deliveries.
- Encrypted storage of the owner's WhatsApp Business Cloud API number, token, and app secret under the application master key; secrets are never shown again.
- Media download for audio messages, private storage, ffmpeg normalisation, transcription, and retention/deletion policy.
- Inbound text, audio, button, and list messages through the same parser, matcher, review, pricing, confirmation, and audit paths as the simulator.
- Delivery/read statuses and provider message IDs, with failed-send handling and retries.
- Approved templates for messages outside the customer-service window.
- Consent/opt-out enforcement before every outbound send.
- No external send when credentials are absent; the app must say disabled/simulated rather than pretending success.

## Going-live steps when implementation is complete

1. Keep `DEMO_MODE` on until adapter tests and a real provider test number have passed.
2. Add the provider number, access token, app secret, `APP_URL`, and master key through the managed deployment secret/configuration path. Do not commit or paste secrets into source, logs, or this document.
3. Register the provider callback URL for the eventual `/webhooks/whatsapp` route and verify its challenge/signature contract.
4. Verify encrypted-at-rest credentials, masked logs, provider message IDs, replay rejection, and idempotent retries.
5. Verify retailer opt-in and STOP on a non-production test shop before enabling outbound traffic.
6. Run the same Section 5 simulator scenarios through the provider adapter: order, missing quantity, medium choice, low review, edit, confirm, cancel, opt-out, failure/retry.
7. Confirm that an absence of credentials leaves the UI in simulated/disabled state and never reports a real send.
8. Only then enable the adapter for a distributor, with a documented rollback that returns to simulator mode.

## Evidence and blockers

| Area | Current status | Evidence / blocker |
|---|---|---|
| Simulator text and confirmation | implemented-unverified | Route and persistence code exist; full Playwright click/state/role audit not recorded. |
| Simulator browser audio | implemented-unverified | MediaRecorder and private storage/transcription helper exist; configured STT and 40-fixture evidence pending. |
| STOP suppression | implemented-unverified | Route writes opt-out and suppresses outbound simulator messages; reminder/opt-in test suite pending. |
| Template edits connected to sends | missing | `pipelineUsesTemplates: false`. |
| Live webhook/signature/media/status adapter | missing | No working adapter route/implementation verified. |
| Encrypted provider credentials | missing | No verified live integration credential flow. |
| External WhatsApp send | missing by design | Must remain off until the complete adapter and consent audit pass. |
