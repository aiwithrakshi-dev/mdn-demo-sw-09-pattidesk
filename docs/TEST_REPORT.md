<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Final demo verification evidence and limits

This is a functional partial-demo verification report, not a production acceptance certificate. The complete source criteria remain in `REQUIREMENTS.md`; compound acceptance rows remain open.

## Code checks

The final TypeScript check, build, source/bundle credit guard and narrow static design guard pass. Vitest passes **4 files / 21 tests**, including ten generalized deterministic parser tests. These cover romanised Kannada/Hindi/English samples, missing quantity, explicit edit quantity, approved aliases, segment isolation, fractional safety, whole-token units and case pricing. They do not measure speech recognition accuracy.

The credit guard checks actual source headers, package author, NOTICE/humans metadata and JS/CSS banners. It is not an all-route/film-frame/export guard. The design guard passes 81 inspected files and checks literal colours/gradients; it does not prove computed spacing, typography or interaction geometry.

## Selected API flows

`FEATURE_AUDIT_RESULTS.json` records **27/27 selected checks**: seven logins, selected Accounts/tenant/admin/beat isolation, retailer create/readback, unconfirmed order, explicit shop confirmation, itemised outbound slip, run load/start and partial-stop reason, human alias approval/next match, money recomputation, STOP suppression, price password denial, single-use invite/reset, sixth-failure lockout on an isolated QA account, real PDF responses and controlled simulated Tally failure/retry. This is not the full endpoint-by-role or click-every-control suite.

The original interrupted run was superseded. A stop assertion was corrected from order enum `partly_delivered` to stop enum `partly`; independent persisted API readback confirmed the stop and reason. The correction remains documented in the evidence.

## Text fixtures

`FIXTURE_RESULTS.md` and JSON record **5/5 deterministic text cases**: romanised Kannada, romanised Hindi, English, missing quantity and unsupported fractional quantity. The required 40 audio fixtures and language-level STT/matching precision/recall are not delivered or measured.

## Populated UI captures

`UI_AUDIT_RESULTS.json` contains **392 combinations: 28 populated routes × seven sizes × two themes**. After exact-finding repairs, there are **zero page-overflow/uncaught-runtime findings and zero violations in the sampled axe runs** (axe at 390 and 1440 px). The set combines the initial matrix with targeted post-fix captures and a landing/guides refresh after media integration. It is not a fresh global all-state pass.

Repairs included phone marketing/header/settings layout, semantic status backgrounds, fixture naming, sidebar navigation overflow with pinned readable credits, About/contact button contrast and sign-in semantic theme/contrast. Full clipping/overlap/token geometry, every dialog/loading/empty/error/worst-case state, manual accessibility, low-end device work and 9/10 scores remain unverified.

Direct-development screenshots mirror only the actual counter image and final poster bytes locally because a direct dev-port URL bypasses the managed storage gateway. This is not gateway/range/CORS evidence.

## Controlled restart persistence

A managed `web` process restart completed successfully. `RESTART_PERSISTENCE.json` confirms unchanged selected order/line/event-count, retailer consent, run/stop/reason, approved learned alias and simulated Tally records through API readback; the PDF endpoint still returns a real PDF. The unchanged SHA of local `client/public/film.json` is explicitly a file check, not proof of a database videos catalogue or object-storage durability. Every required mutation/audio path was not tested across restart.

## Film and player

The draft is 125.52 seconds, 1920×1080 at 30 fps, with 720p, WebM and seven chapter clips. It uses nine Manus narration inputs (252 words, 48 kHz) and original Manus music. FFmpeg evidence measures **−16.9 LUFS integrated / −1.9 dB true peak**; the master is 32.36 MB. Fourteen real media files were uploaded to managed storage and indexed in `film/STORAGE_MANIFEST.json` and `client/public/film.json`.

`FILM_INTEGRATION_RESULTS.json` passes at 390 and 1440 px: user-initiated playback, phone 720p selection, desktop WebM/MP4, measured duration, captions/chapters, chapter seeking, transcript control and seven guides clips. It uses actual rendered bytes mirrored with a local range handler, not fabricated business data; this is not a deployed storage gateway/CORS/range acceptance test.

Native whole-film video analysis found populated UI, clear narration/quiet music, readable main 720p copy and exact contact details; small app table text is softer. Native final-mix word STT was also run: raw lexical WER is **8.27%** (including recognized phone-number formatting and spelling differences), and chapter first-word onsets are **+340 to +420 ms** after cuts, outside ±200 ms. See `film/FINAL_MIX_TRANSCRIPTION.json`, `SYNC_MEASUREMENTS.json` and `SYNC_REPORT.md`. Visual bullet/click/highlight offsets, automated every-second badge/OCR and full feature coverage are not accepted.

`pnpm check:film` therefore **fails intentionally and correctly**. Real partial metrics are recorded in `film/acceptance.json`; unmeasured values are not invented. The player remains `draft:true`, `syncPassed:false`, and the site is not published.

## Performance and security scope

The final shared JS is 176,613 gzip bytes and Workspace is 38,416; their **215,029-byte** total is below 240,000. Reports adds 105,786 bytes only when opened, and Login is 3,429. These are build bytes, not browser network/Lighthouse/LCP/INP/CLS/Android/voice-latency results.

`SECURITY_SCAN_RESULTS.json` records no matches in the bounded forbidden-dependency/import/credential patterns and no environment/auth-state files in the repository candidate set. This is not exhaustive security assurance. CSRF/Origin policy, live webhook/credential flows, privacy exports, retention, graceful shutdown and the full role matrix remain open.

## Production blockers

No complete click crawler, manual/all-state UI acceptance, 40-audio benchmark, live WhatsApp adapter, Tally bridge/fake server, durable row-locked jobs, advanced LLM/embedding matcher, template-driven pipeline, numbered choices, cut-off/reminder/substitution flows, capacity planning, required R3F experience or Chromium PDFs is accepted. `OUTSTANDING.md` gives the exact next steps. The handoff is Preview/checkpoint only, not a production release.

## 2026-12-04 — authentication layout correction
The subsequent auth-focused correction is documented in `AUTH_AUDIT_REPORT.md` and `AUTH_IMPLEMENTATION.md`. New evidence: 90 default + 20 non-default auth combinations with no recorded geometry/axe findings, 18 interaction scenarios plus observed keyboard order, 7 supplemental route checks, 31/31 Vitest tests and passing TypeScript/build/design/credit guards. `/signup` is invitation entry, not public registration. This update does not publish a new production release or close the original outstanding product/film/security gates.
