<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Patti final-mix sync audit — draft, not accepted

Native Manus STT was run on the actual final 1080p mix. Raw lexical WER is **8.27%** (21 edits / 254 reference tokens). Normalization removes case/punctuation only; it does not equate spoken digit words with the single recognized phone-number token, catalogue/catalog, or brand spellings. These STT differences are not proof that narration omitted those spoken words.

Chapter offsets compare the actual aligned STT first word with the measured scene cut. Native timestamps may themselves be imperfect. A failing offset is not hidden. Second-beat scene times are reference context, not invented visual cue times. Word-aligned bullet/click/highlight timings are still unmeasured, so this report cannot pass the full production sync gate.

| Scene / beat | Intended event | Scene cut (s) | STT first word (s) | Chapter offset (ms) | Chapter onset / action status |
|---|---|---:|---:|---:|---|
| 01 / 1 | intro headline | 0.000 | 0.400 | 400 | fail / visual action unmeasured |
| 01 / 2 | intro callout | 0.000 | 8.180 | — | not_applicable / visual action unmeasured |
| 02 / 1 | simulator route appears | 14.740 | 15.120 | 380 | fail / visual action unmeasured |
| 02 / 2 | fixture voice note is selected | 14.740 | 20.420 | — | not_applicable / visual action unmeasured |
| 03 / 1 | chapter opens | 29.960 | 30.320 | 360 | fail / visual action unmeasured |
| 03 / 2 | details | 29.960 | 33.260 | — | not_applicable / visual action unmeasured |
| 04 / 1 | draft reply settles in chat | 42.540 | 42.920 | 380 | fail / visual action unmeasured |
| 04 / 2 | edit and confirm state appears | 42.540 | 47.260 | — | not_applicable / visual action unmeasured |
| 05 / 1 | review item enters | 56.320 | 56.740 | 420 | fail / visual action unmeasured |
| 05 / 2 | SKU picker and alias approval hold | 56.320 | 61.420 | — | not_applicable / visual action unmeasured |
| 06 / 1 | chapter starts | 69.900 | 70.320 | 420 | fail / visual action unmeasured |
| 06 / 2 | feature details | 69.900 | 77.900 | — | not_applicable / visual action unmeasured |
| 07 / 1 | chapter opens | 84.080 | 84.420 | 340 | fail / visual action unmeasured |
| 07 / 2 | details | 84.080 | 87.880 | — | not_applicable / visual action unmeasured |
| 08 / 1 | chapter opens | 97.260 | 97.640 | 380 | fail / visual action unmeasured |
| 08 / 2 | details | 97.260 | 104.320 | — | not_applicable / visual action unmeasured |
| 09 / 1 | credit line appears | 111.000 | 111.360 | 360 | fail / visual action unmeasured |
| 09 / 2 | contact pill holds through fade | 111.000 | 115.160 | — | not_applicable / visual action unmeasured |

Evidence: `FINAL_MIX_TRANSCRIPTION.json`, `SYNC_MEASUREMENTS.json`, `timeline.json`, `script.json`. Reproduce with `python3 scripts/film-sync-audit.py`. The film remains `draft:true`, `syncPassed:false`, and unpublished.
