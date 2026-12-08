<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti film QA — draft media review

**Status: DRAFT / NOT PUBLISHED.** The requested media artifacts are rendered and playable, but the production acceptance gate remains intentionally blocked because final-mix lexical WER and chapter onsets fail the raw thresholds, while per-beat visual action offsets and automated per-frame badge/OCR checks remain unmeasured. No pass is claimed for those items.

## Verified

| Check | Result | Evidence |
|---|---|---|
| Structure and timing | Pass | Nine scenes; measured `timeline.json`; 125.52 s total; 0.5 s gaps; 100–130 s target |
| Picture format | Pass | 1920×1080, 30 fps H.264 High/yuv420p master; 1280×720 derivative; VP9/Opus WebM |
| Audio format | Pass | AAC 160 kbps at 48 kHz on MP4; Opus at 48 kHz on WebM; nine finalized WAV inputs retained |
| Loudness | Pass | `LOUDNESS_REPORT.txt`: −16.9 LUFS integrated, LRA 3.9 LU, true peak −1.9 dBFS |
| 1080p file size | Pass | `MEDIA_PROBE.json`: 32.36 MB, below the 40 MB requirement |
| Chapter clips | Pass | Seven `clips/*.mp4`, each includes the measured chapter plus a 3-second contact mini-outro |
| Metadata | Pass | Every final video carries title `Patti product film`, artist `mydesignnexus`, and the full mydesignnexus comment |
| Real app evidence | Pass | `capture-log.json` records eight authenticated Playwright route captures with no request interception, mock UI, or fabricated screenshots |
| Capture hydration | Pass | All final capture body excerpts are free of session/loading states; scene 07 records the persisted `Demo driver`; scene 08 requires a visible `Tally sync` heading after the Reports return |
| Qualitative video review | Pass with note | `docs/VIDEO_REVIEW.md` found populated UI, no visible spinners/errors, readable 720p copy, clear narration, quiet music, and exact outro phone/URL; delivery stop recording is not animated |
| Visual spot checks | Pass | `qa-intro.png`, `qa-chapter-hold.png`, and `qa-outro.png` show unclipped layouts, real app browser content, readable chapter copy, persistent badge, exact WhatsApp contact, and full credit URL |
| Protected inputs | Pass | `storyboard.md`, `voice-sample.wav`, and finalized scene WAVs were not overwritten; auth state is capture-only and is not a delivery artifact |

## Pending / blocked publication gates

| Gate | Status | Honest limitation |
|---|---|---|
| Final STT word timestamps and WER <5% | Raw lexical gate fails | Actual native word timestamps exist in `FINAL_MIX_TRANSCRIPTION.json`; raw WER is 8.27%, including number-format and spelling differences. See `SYNC_MEASUREMENTS.json`. |
| Chapter/bullet/click/highlight offsets | Not accepted | Actual chapter first-word offsets are +340 to +420 ms, outside ±200 ms; bullet/click/highlight visual offsets remain unmeasured. |
| Automated 1 fps badge/OCR audit | Pending | Visual samples were inspected qualitatively; no numeric OCR/per-frame script was run |
| Full feature-matrix acceptance | Draft evidence only | `coverage.md` maps evidence and caveats, but does not claim the Section 15/16 production audit |
| Landing-page storage/embed | Draft wired | Fourteen actual media files uploaded to managed storage; `client/public/film.json` maps stable object addresses with `draft:true` and `syncPassed:false`. Full publication acceptance remains blocked. |

The final media is suitable for parent review as a draft demo film. It must not be labeled production-passed or published as a fully synchronized Section 13 acceptance until the blocked gates above are completed.

Capture version note: final sidebar scrolling/contrast and About/contact-button CSS repairs were made after the film captures. The film remains a draft, not a pixel-identical accepted release recording.
