# Patti product film workspace

Deterministic React + GSAP + Playwright + FFmpeg source for the Section 13 narrated product film. The film is 1920×1080 at 30 fps, with a 1280×720 export, seven feature chapters, a contact outro, and the persistent `mydesignnexus` badge.

## Source layout

- `index.html` — Vite entry for the standalone film page.
- `src/main.tsx` — React scene renderer, paused GSAP timeline, measured-timeline scene selection, real-capture browser frames, and `window.__filmSeek` bridge.
- `src/styles.css` — local Anek Latin fonts and exact 1920×1080 layout tokens. No runtime CDN font dependency.
- `script.json` — exact scene copy, narration, beats, routes, and nominal timing.
- `timeline.json` — measured WAV durations and 0.5-second inter-chapter gaps.
- `capture-real-ui.mjs` — Playwright capture/audit plan for the real app; it authenticates the owner per context, records timestamped route observations and optional simulator-safe actions, never intercepts requests, and never fabricates UI screenshots.
- `render.mjs` — finite frame-by-frame Playwright screenshot + FFmpeg pipeline; it refuses to render until nine WAV files and a measured timeline exist.
- `coverage.md` — feature-matrix mapping and scope caveats.
- `assets/fonts/` — locally fetched Anek Latin 400/500/600/700 WOFF2 files.
- `audio/` — parent-provided `01.wav` … `09.wav` (Manus source generated at 24 kHz, normalized to 48 kHz PCM16 for the Section 13 mix) plus the parent-provided Manus instrumental bed.
- `captures/` — final Playwright PNGs and optional WebM recordings of the real app routes.
- `clips/` and `out/` — generated outputs only.

## Required package script

Do not edit the root `package.json` in this preparation pass. Parent should add:

```json
"film": "node film/render.mjs"
```

The root project needs Playwright available to the command environment. The renderer uses the project's existing React, GSAP, Vite, and FFmpeg-compatible toolchain; no backend or database files are touched.

## Run order after the app is stable

1. Parent supplies `film/audio/01.wav` through `09.wav` using Manus TTS voice `en-in-storyteller-1`; the finalized source was generated at 24 kHz and normalized to 48 kHz PCM16 for the film.
2. Start the app on `http://127.0.0.1:3000`, authenticate the owner through the app's supported login/API flow, and run the capture plan. Set `FILM_BASE_URL`, `FILM_AUTH_STATE`, and optionally `FILM_SCENES` when needed. Capture only the routes listed in `script.json`; log action anchors and times. Use `FILM_ALLOW_MUTATIONS=1` only when explicitly permitting simulator-safe mutations; use `FILM_RECORD_VIDEO=1` for Playwright WebM recordings.
3. Measure WAV durations and write `film/timeline.json` from `timeline.template.json`, keeping the full film between 100 and 130 seconds.
4. Run `npm run film` (or `node film/render.mjs`). The renderer seeks each scene's GSAP timeline for every 30-fps frame, writes PNGs to a temporary directory, and pipes the frames to FFmpeg. It uses `audio/patti-original-bed.mp3` when present and falls back to an owned soft pad only when that bed is unavailable.
5. Run the generated sync and media checks. The renderer leaves `QA.md` and `SYNC_REPORT.md` as honest reports; it does not claim app coverage or sync until real-route captures and final STT comparison have completed.

## Current preparation status

Source and script are ready for a **draft demo film**. The current rendered files use real Playwright captures from `/app`, `/app/simulator`, `/app/review`, `/app/catalog`, `/app/runs`, and `/app/tally`; the persisted run capture records the actual `Demo driver` label and the Tally capture is gated on a visible `Tally sync` heading. `storyboard.md` and `voice-sample.wav` are protected and were not overwritten. `client/public/film.json` remains intentionally untouched. Full transcript word-timestamp/STT comparison, feature-matrix acceptance, and publication gates remain pending; see `QA.md` and `SYNC_REPORT.md`.

## Final handoff evidence update

Rendered video derivatives are excluded from Git and indexed by actual stable object addresses in `STORAGE_MANIFEST.json` and `../client/public/film.json`. The final mix has native word timestamps in `FINAL_MIX_TRANSCRIPTION.json`; run `python3 scripts/film-sync-audit.py` from the project root to reproduce raw WER/chapter measurements. Raw WER is 8.27%, chapter offsets +340–420 ms, and strict sync remains blocked. Loudness is measured at -16.9 LUFS / -1.9 dB true peak. Real partial acceptance metrics, not invented passes, are in `acceptance.json`. The film is a draft and is not published.
