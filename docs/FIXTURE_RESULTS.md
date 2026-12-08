<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Fixture subset results

This is a deterministic **text-only** subset. The Kannada and Hindi cases are romanised mixed-language input. It does not measure audio transcription or establish precision/recall across the required 40 voice notes.

| Language/case | Count | Exact SKU name + quantity result |
|---|---:|---|
| Kannada (romanised, mixed) | 3 | pass |
| Hindi (romanised, mixed) | 3 | pass |
| English | 3 | pass |
| Missing quantity safety | 1 | pass |
| Fraction safety | 1 | pass |

The five exact expected cases are recorded in FIXTURE_RESULTS.json. Null quantity is the expected safe result for missing or unsupported fractional quantities. Price totals remain integer paise.

Full per-language precision and recall: **not measured**; 40 voice fixtures and expected transcripts are outstanding. The generated demo voice sample is not a native-speaker benchmark.
