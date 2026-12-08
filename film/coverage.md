# Patti film coverage

This matrix maps the product-film scenes to the implemented demo features. It is intentionally evidence-led: simulator fixtures and simulated integrations are named as such, and no live WhatsApp or live Tally delivery is claimed.

| Product area | Film evidence | Scene | Scope note |
|---|---|---:|---|
| Voice notes and multilingual input | Simulator fixture selector and Kannada/mixed copy | 02 | Simulator only; no real WhatsApp message is sent |
| Built-in transcription | Voice-note transcript and one generated fixture transcript | 01–03 | Transcript words are not timed in this preparation pass |
| Deterministic approved-alias matching | Exact catalogue packs, quantity, and priced lines | 03 | Approved aliases only; do not imply perfect matching |
| Retailer price tiers | Configured tier price before confirmation and `/app/prices` copy | 03, 06 | Seeded catalogue / tier data only |
| Explicit confirmation | Simulator conversation and explicit Confirm copy | 04 | Confirmation remains a shop action |
| Corrections and revised slip | Simulator correction path | 04 | Capture must show the revised state where seeded |
| Review desk | Read original phrase, choose SKU/pack, approve alias | 05 | Person-in-the-loop; no silent guessing |
| Catalogue and aliases | CSV import, catalogue records, aliases, pack sizes | 06 | Excel import is not claimed |
| Delivery runs | Plan a run, stop/status view, run PDFs | 07 | No capacity algorithm claim |
| Tally sync | Simulated sync status and retry path | 08 | **Simulated demo sync**, live bridge needs setup |
| Reports | Daily and beat report scope | 08 | No usual-order watch claim |
| Credit and contact | Persistent badge and outro contact pill | 01–09 | Present on every rendered frame |

## Build gate

The render/check workflow should fail if a script scene has no coverage row, if a chapter is missing one of its three checked bullets, or if a screen clip has no route. The final draft has authenticated real-route captures in `capture-log.json`; full feature acceptance, final STT, WER, and action sync remain pending until the production audit is completed.
