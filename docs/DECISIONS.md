<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Implementation decisions

The user’s explicit design system overrides conflicting defaults in the imported design library, including its typography, exact real WhatsApp contact, no brand-logo copying, demo labels and status colours. The library was cloned for readable local use; registration in the user’s persistent Manus Skills library was not performed.

Manus provisions a MySQL-compatible database. Use Drizzle mysql2 and the existing idle-connection pool. Preserve seed edits on restart; a version record marks successful seeding. Never expose query details in client errors.

Custom email/password is used because the attachment explicitly requests it. Preview HTTPS uses a secure SameSite=None application-owned session cookie to support embedded Preview; plain localhost has a separate local cookie configuration.

Text understanding uses a deterministic multilingual dictionary parser. Quantity comes from a number or number word; ambiguity must go to the review desk. Live WhatsApp and live Tally must remain disabled until configured and verified.

The generated kirana illustration is an original static poster, not evidence of an interactive WebGL scene. No interactive 3D claim is made until such a scene is implemented and checked.

The demo voice sample contains romanised Kannada and uses the Indian-English library voice en-in-storyteller-1. It is fictional; it must not be described as a native-language pronunciation benchmark.

The large specification is tracked verbatim in REQUIREMENTS.md. Completion reports distinguish tested working demo functionality from unimplemented production safeguards and strict audit requirements.

## 2026-12-04 — Focused auth alignment correction
Isolate authentication from workspace and marketing cascades rather than add global overrides. Existing specification provides owner-created invites, not open registration: `/signup` is invitation entry, `/invite/:token` is activation. Distinguish explicit demoLink responses from normal success messages. Demo credentials/simulated delivery and broader security work remain production blockers. Focused browser checks are not complete Section 15 or WCAG certification. Discard initial blank captures (stale Vite optimized dependencies); separate app and film optimizer caches.
