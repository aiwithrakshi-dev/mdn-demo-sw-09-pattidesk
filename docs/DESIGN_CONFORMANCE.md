<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti design conformance

This is a conformance handoff, not a visual acceptance report. `DESIGN.md` and Section 6 of `docs/REQUIREMENTS.md` are authoritative. No 9/10 score or full Section 15 pass is claimed.

## Evidence summary

- The intended “order slip” system is documented: off-white paper, dark ink, banana-leaf green, visible status words, tabular Indian rupees, Anek typography, perforated slips, and restrained motion.
- The client has token-oriented workspace and marketing styles, Anek usage in the design source, GSAP/ScrollTrigger/SplitText on landing, Lenis on landing, light/dark toggles, loading/empty/error components, and shared Credit/WhatsApp components.
- The landing hero uses a static WebP counter image. `docs/DECISIONS.md` explicitly says this is not evidence of an interactive WebGL/R3F scene.
- The film source has local Anek fonts and a persistent badge design. A 125.52-second 30-fps draft with 1080p/720p/WebM outputs and seven clips is rendered; final strict sync/WER/loudness/frame and metadata checks remain pending.
- The owner-only Team invite/list screen and living style guide now exist. Complete state and route conformance remains unverified.
- The actual source/bundle credit guard passes for the inspected source/bundle files, and the narrow static colour/gradient design guard passes 81 inspected files. These guards do not prove computed contrast, layout, typography, route, film-frame, export, or accessibility acceptance.
- 392 populated captures across 28 routes, seven viewport sizes and two themes; zero page-overflow/uncaught-runtime findings and zero violations in the sampled axe runs after targeted repairs. This is a merged initial capture matrix plus focused post-fix and film-route refreshes, not a fresh all-state/manual/worst-case audit or 9/10 score.

## Conformance matrix

| ID | Requirement / design rule | Evidence inspected | Status | Honest interpretation / next proof |
|---|---|---|---|---|
| D-01 | Light default theme uses `--bg #F8F6F1`, semantic surfaces, ink, primary, statuses, WhatsApp bubble | `DESIGN.md`; client styles/components; narrow static guard | implemented-unverified | Token intent exists and the narrow literal colour/gradient guard passes; run computed-style/token lint in both themes and check all pages. |
| D-02 | Dark theme is a full semantic replacement | `DESIGN.md`; workspace theme toggle and `data-theme` use | implemented-unverified | Toggle exists; no complete two-theme visual regression/capture closure. |
| D-03 | Anek Latin/Kannada/Devanagari and JetBrains Mono type system | `DESIGN.md`, film local fonts, client style references | implemented-unverified | Intent/assets exist; verify every route/font load and script wrapping. |
| D-04 | Body 16/24, defined headings/labels/figure sizes | `DESIGN.md`; component CSS | implemented-unverified | Source describes scale; no automated computed typography audit. |
| D-05 | 4/8/12/16/20/24/32/40/56/80 spacing tokens; no arbitrary layout drift | `DESIGN.md`; workspace/marketing CSS and inline styles | implemented-unverified | Many components follow tokens and the static guard passes, but inline pixel values are present; lint and targeted viewport rechecks remain. |
| D-06 | 40/48/56 controls and minimum phone touch targets | Workspace/operations button classes and driver controls | implemented-unverified | Component intent exists; touch-target measurements and driver phone audit pending. |
| D-07 | Status/confidence always show a word and icon | `StatusPill`, `Status`, order/review rows | implemented-unverified | Most implemented pills include a dot; no full route/state audit proves all statuses/confidences. |
| D-08 | Indian grouped INR, integer paise, tabular money | `formatPaise`, `money` helpers, parser and price code | implemented-unverified | Code formats en-IN and stores paise; full no-wrap/decimal alignment tests absent. |
| D-09 | No gradients, glass, neon, purple, emoji icons, stock photos, copied WhatsApp identity | `DESIGN.md`, Landing, workspace, simulator; static guard | implemented-unverified | The narrow static guard passes 81 inspected files; computed/layout and generic fallback route checks remain open. |
| D-10 | Perforated slip motif and logo waveform/list mark | `Patti` components, login/workspace styles, landing/order slip | implemented-unverified | Motif/mark are present in key surfaces; all states and print outputs not audited. |
| D-11 | Today is live inbox + detail split on desktop; review is one item at a time | `Workspace.Today`, `Review`; populated captures | implemented-unverified | Layout code and populated captures exist; no complete desktop/mobile capture or interaction closure. |
| D-12 | Driver view is phone-first with 56px actions | `Operations.Driver`, driver CSS | implemented-unverified | Phone-first structure exists; exact computed sizes and low-end Android evidence pending. |
| D-13 | Standard states: loading, empty, error/retry everywhere | `LoadingState`, `EmptyState`, `ErrorState`, page branches | implemented-unverified | Many pages implement all three; inventory records gaps and no route-by-route all-state audit is complete. |
| D-14 | GSAP motion tokens, <=0.5s app motion, reduced-motion fallback | `Landing.tsx`, `client/src/motion/tokens.ts` | implemented-unverified | Landing has GSAP/Lenis and reduced-motion branch; working-screen motion and timing audit pending. |
| D-15 | Lenis landing-only | `Landing.tsx` | verified | Lenis is instantiated in landing component only in inspected code. This does not prove performance. |
| D-16 | 3D only landing/sign-in/onboarding with poster/Save-Data/reduced-motion fallbacks | `Landing.tsx`, `docs/DECISIONS.md` | implemented-unverified | Static poster is used; interactive 3D/R3F scene and all fallback conditions are not implemented/verified. |
| D-17 | Local reusable component set/style guide at `/app/design-system` | Workspace route and components | implemented-unverified | Living style guide now renders real components, semantic palette/type/spacing tokens, and theme previews; complete state matrix and manual conformance audit remain unverified. |
| D-18 | Credits/contact visible on every Patti page, accessible, exact text | `shared/credits.ts`, Landing/Login/PublicPages/Workspace/Operations/PDF code | implemented-unverified | Many surfaces import exact constants and source/bundle guard passes; generic fallback and every-route/theme/focus/contrast proof remain. |
| D-19 | Credit source headers/bundle banner/check script | inspected source headers, `package.json`, source/bundle guard | implemented-unverified | Actual source/bundle guard passes for the inspected source/bundle files; route visibility, generated exports, film frames, and every-source completeness remain outside the narrow guard. |
| D-20 | Film badge every frame, contact outro, captions/chapters, no autoplay | Film source, manifest/media probe, Landing film fallback/player, `docs/VIDEO_REVIEW.md` | implemented-unverified | Fourteen real media assets are uploaded and the focused player test passes. Loudness passes; raw STT WER/chapter onsets fail, visual action offsets and automated frame/OCR gates remain unaccepted. |
| D-21 | PDF credit footer and correct rendering technology | `server/extensions.ts` PDFKit routes | implemented-unverified | Footer exists; implementation uses PDFKit, while requirement calls for Playwright Chromium; content/render audit pending. |
| D-22 | Responsive 360–1920, 200% zoom, 320px reflow, long strings | page CSS/components; 392 populated captures across 28 routes, seven sizes, two themes | implemented-unverified | 392 populated combinations exist with zero recorded page-overflow/runtime findings after targeted repair; manual reflow, all states and worst-case coverage are not complete. |
| D-23 | WCAG 2.2 AA, focus ring, axe, keyboard/screen-reader passes | components and axe captures | implemented-unverified | Zero violations in the sampled axe runs after repairs; full keyboard/screen-reader/manual and all-state WCAG acceptance remain unverified. |
| D-24 | Performance: LCP/INP/CLS, 3D/app budgets, low-cost Android | `docs/PERFORMANCE.json`, landing/image attributes, code | implemented-unverified | Build-only first-authenticated bundle budget passes at 215,029 gzip bytes against 240,000; no measured LCP/INP/CLS, device, or complete 3D/app performance report exists. |

## Required conformance run still outstanding

The populated capture run is complete, but the findings and required worst-case/manual proof are not closed:

1. Preserve the recorded zero sampled findings; expand beyond populated-route smoke checks to the unmeasured all-state/manual geometry and accessibility criteria.
2. Exercise long audio/transcripts, 120-line orders, 500 inbox rows, 60 stops, long names, zero data, counts over 99, slow 4G, reduced motion, 200% zoom, 320px reflow, and text-spacing overrides.
3. Measure overflow, clipping, overlap, token spacing, alignment, sizing, typography, contrast, focus, media dimensions, CLS, long tasks, and states.
4. Run keyboard/screen-reader/manual checks and retain axe evidence after repair; the narrow static design guard is not a substitute.
5. Do not publish 9/10 scores until the evidence exists. The target of 9/10 is a requirement, not a current score.

## Final evidence addendum

392 populated captures across 28 routes, seven viewport sizes and two themes; zero page-overflow/uncaught-runtime findings and zero violations in the sampled axe runs after targeted repairs. This is a merged initial capture matrix plus focused post-fix and film-route refreshes, not a fresh all-state/manual/worst-case audit or 9/10 score.

The 125.52-second draft has 1080p/720p/WebM outputs and seven clips, nine Manus TTS scenes (252 words at 48 kHz), and original Manus music. Fourteen media assets are uploaded to managed storage and wired through client/public/film.json. Focused phone/desktop player tests pass. Loudness is -16.9 LUFS with -1.9 dB true peak. Native final-mix STT gives raw lexical WER 8.27% (including digit/spelling differences) and chapter offsets +340 to +420 ms, outside the +/-200 ms target; visual bullet/click/highlight offsets and per-frame badge/OCR remain unmeasured. Strict film acceptance is blocked; draft:true and syncPassed:false remain.
