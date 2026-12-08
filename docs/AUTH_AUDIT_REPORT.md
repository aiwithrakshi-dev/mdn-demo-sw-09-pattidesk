<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Authentication layout audit and correction

**Date:** 4 December 2026. **Scope:** login, invitation-based signup entry, team activation and password recovery/reset. **Result:** corrected UI and focused checks pass; this is not a full-product production release or WCAG certification.

## What was actually wrong

| Severity | Finding | Correction |
|---|---|---|
| High | The desktop login grid had three direct children: an empty `.login-noise` div, the story panel and the form. The empty div consumed the first cell, so the story occupied the right cell and the form started on the next row. At 1440 × 900, the first input was at y=1107, below the viewport. An overflow-only audit missed this because nothing overflowed horizontally. | A reusable shell has exactly two grid children: story and form. The login form now sits alongside its context panel; at the same desktop viewport its first input is at y=274 (x=838, width=448, height=48). |
| Medium | Login had bespoke form styles while invitation/reset screens inherited a wide marketing page/header/footer. Heading placement, content width and spacing differed by flow. | One isolated `auth-*` stylesheet and 448 px maximum form column. Labels, inputs, heading and primary action share one horizontal axis. Headers are top-anchored consistently. |
| Medium | Password reveal was a 36 px button, inputs were 44 px high, and small demo-role text/expanded lists dominated mobile. | At least 48 px form/touch controls, a centered 48 px reveal button, readable field labels/support text and a native keyboard-accessible demo disclosure. |
| Medium | Activation/reset success always rendered “Demo mode: this link would be emailed,” even when the server returned a normal completion message. | Explicit success messages; demo-link rendering only when the response has a validated `demoLink`. |
| Medium | `/signup` was not an implemented flow; team accounts are owner-invited, not publicly registered. | An honest invitation-only entry: paste a same-origin invitation, or ask the owner for one. No fake registration API or unauthorized workspace provisioning. |
| Medium | Missing inline password-policy feedback, weak invalid-link recovery and broad prefix matching for login destinations. | Blur/submit field errors, policy guidance, used-link recovery, keyboard password reveal and exact workspace-root/descendant redirect checks. |

Before fixing layout, stale Vite optimized dependencies produced blank captures. Those captures were discarded and replaced with rendered-page evidence. The application now has a separate optimizer cache to avoid interference from the film development runtime.

## How to audit alignment properly

Do not stop at “no horizontal overflow.” Inspect the rendered page and measure these separately:

1. **Grid placement and first-screen priority.** Count actual grid children; inspect their bounding boxes. The primary form must not accidentally fall into a second desktop row. On phones, hide secondary story content and keep normal scrolling available.
2. **Shared edges and rhythm.** Compare the heading, field and primary-action left edges and widths within a 1 CSS px tolerance. Check sibling sections for overlap, equal gaps, gutter escapes and clipped content. This implementation uses 16 px phone gutters, an 8 px label-to-field gap, 20 px form-group gaps and 24/32 px outer section gaps.
3. **Control geometry.** Check minimum 48 px interactive form targets, the reveal control’s vertical center, responsive widths and visible focus—not only the surrounding card width.
4. **States, not just empty forms.** Exercise invalid fields, bad credentials, pending requests, network failure, invalid/used tokens, generic recovery responses, activation success and reset success. Long messages must remain inside the same column.
5. **Keyboard and real contracts.** Tab through fields/reveal/recovery/submit/demo/footer; activate controls with Enter. Use the actual server for login, invitation activation and reset. Check that feedback matches what was persisted.
6. **Themes and responsive boundaries.** Inspect screenshots, run axe and recheck the breakpoint, landscape scrolling and narrow reflow. An axe pass alone is not an alignment or complete accessibility audit.

## Recorded evidence

- **90/90 default-form combinations:** five auth views × nine sizes × two themes. Required sizes: 360×740, 390×844, 768×1024, 1024×768, 1280×800, 1440×900, 1920×1080. Added 844×390 landscape and 320×800 narrow reflow.
- **20/20 non-default combinations:** login validation, invalid invitation, invalid reset, generic recovery success and pending login at 390/1440 in both themes. The rate-limited recovery response was also captured and checked with axe; the harness honors a 61-second cooldown rather than bypassing throttling.
- **Zero recorded geometry/axe findings** in those 110 combinations: no horizontal page overflow, form-edge mismatch, sibling-section overlap, checked control under 48 px, column escape or reveal-centering defect in the default matrix. Each default page has one h1, visible credit/contact and no uncaught page errors. State checks cover their stated geometry subset.
- **18/18 interaction scenarios (including real-server activation/login/reset)**, plus an observed tab-order record. One labelled QA Accounts user was created; activation, used-invite rejection, generic bad credentials, successful login/redirect, real reset, new-password login and used-reset rejection were exercised. Loading/network-abort capture deliberately controls transport, not successful data. Existing users’ passwords were not changed.
- **Seven supplementary checks:** four trailing-slash/case route variants and three affected public-page render checks. They do not replace the responsive matrix.
- **31/31 Vitest tests in five files**, TypeScript check, production build, narrow design guard and source/bundle credit guard pass. Ten tests cover auth validation/redirect boundaries. Build retains the existing large-chunk warning; no new full performance acceptance is claimed.
- A separate read-only implementation review found no introduced actionable auth regression. This is not a numeric design score or security certification.

Evidence files: `AUTH_BEFORE.json`, `AUTH_AUDIT_RESULTS.json`, `AUTH_STATE_RESULTS.json`, `AUTH_FLOW_RESULTS.json`, `AUTH_ROUTE_RESULTS.json`. Full before/after captures are in the separate auth evidence archive; representative images remain in `docs/screenshots/key/`.

### Before: accidental second-row desktop form

![Before correction: empty first grid cell, story in the right cell, form below the fold](screenshots/key/auth-before-login-desktop.png)

### After: aligned desktop form and context

![After correction: two-column auth shell with one aligned form axis](screenshots/key/auth-after-login-desktop.png)

### After: invitation activation in dark mode

![Dark phone invitation activation with visible requirements and aligned controls](screenshots/key/auth-after-invite-dark-phone.png)

## Production boundary

The corrected **UI is implemented and verified within this scope**. Live authentication is **not approved for production**: seeded demo credential disclosure and browser-returned reset links must be gated, real out-of-band delivery must be configured, CSRF/origin protection and durable abuse controls must be completed, and invite transaction/reissue/concurrent-token handling needs hardening. See `AUTH_IMPLEMENTATION.md` and the broader `OUTSTANDING.md`.

Not performed: physical-device/native soft-keyboard testing, screen-reader sessions, full browser zoom/text-scaling checks, all browser engines, a complete WCAG 2.2 AA audit, every production security scenario, full role/tenant audit, and the outstanding product/film acceptance gates. The 320 px check is narrow reflow evidence, not a claim of a manual 400% browser-zoom pass.

**Top priorities:** preserve the shared auth grid, keep real state/geometry checks in regression testing, and close the live-authentication security/delivery gates before exposing customer accounts.
