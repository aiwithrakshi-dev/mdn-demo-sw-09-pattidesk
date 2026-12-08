<!-- Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Authentication UI implementation

This correction is a tested authentication UI, not certification that Patti’s demo backend or full product is ready for live customer data.

## Code map

- `client/src/components/AuthLayout.tsx`: two-child shell, page title, theme control, shared credit/footer, accessible password reveal and feedback.
- `client/src/styles/auth.css`: isolated selectors, token-based spacing, 448 px maximum form column, one column below 1024 px, natural vertical scrolling, 48 px minimum form/touch controls, both themes and reduced motion.
- `client/src/pages/Login.tsx`: existing credential endpoint, email/password validation and error focus, safe post-login navigation, collapsed seven-role demo chooser.
- `client/src/pages/AuthPages.tsx`: invitation entry, activation, recovery, reset and success/error states. Route changes remount the form so a recovery result cannot leak into the reset page. Route mode tolerates trailing slashes/case; the original token is never lowercased.
- `client/src/lib/auth-validation.ts`: email/password checks matching the server policy, same-origin invitation-link validation and constrained workspace redirects. The server remains authoritative.
- `client/src/App.tsx` and `client/public/manus-routes.json`: explicit public auth routes.
- `server/auth-ui.test.ts`: pure validation and redirect boundary regression tests.

No session/cookie implementation, role boundary, token persistence or password hashing code was changed. Public HTTPS Preview continues using the application’s Secure/SameSite=None cookie handling; plain localhost handling remains separate.

## Signup is invitation-based

There is no self-service distributor registration endpoint in the supplied application. `/signup` lets a team member continue using an existing invitation, and tells someone without one to ask the workspace owner. Only the existing authenticated owner invite endpoint provisions a team account. `/invite/:token` sets that account’s password; acceptance does not automatically log the user in.

The corrected UI only renders a demo reset link when the response includes a safe explicit `demoLink`. Normal activation/reset success no longer incorrectly says a link would be emailed. Used/invalid links have recovery instructions. The new-password field explains the 10–128 character/letter/number policy, supports paste/autofill and a keyboard-operated reveal control; common-password rejection matches the current server’s four entries.

## Repeat the checks

In the configured Manus project, with its managed web runtime running:

```bash
pnpm check
pnpm test
pnpm lint:design
pnpm check:credits
pnpm build
pnpm audit:auth:layout
pnpm audit:auth:flows
```

The layout command runs `scripts/auth-audit.mjs` and `scripts/auth-state-audit.mjs`. Playwright Chromium and `@axe-core/playwright` are already project development dependencies. Set `AUDIT_URL` only when intentionally checking another authorized instance. Scripts save JSON evidence under `docs/` and full captures under `docs/screenshots/auth-after/`.

**Data-write warning:** `audit:auth:flows` creates one distinctly labelled QA Accounts user, an invitation and simulated reset/outbox records in the managed database, which is shared with development/production. It changes only that newly created QA account’s password, retains the record for traceability, and omits token URLs from the report. Do not point it at live customer infrastructure without authorization. The other audit scripts use nonexistent tokens/emails for failure/generic-response states. Pending-state captures deliberately hold and abort a login request; they do not fabricate a successful server response.

Recovery endpoints share a per-process request limiter. The state harness records an actual HTTP 429, honors a 61-second cooldown and retries once rather than disabling or bypassing the guard. Allow the limit window to clear before independently running repeated flow suites. If a run fails or times out, its partial result file is not completion evidence.

## Still required before live authentication

1. Explicitly gate demo seed/users/credential disclosure and demo-link responses; merely hiding the chooser is insufficient.
2. Deliver reset/invite links through a verified out-of-band channel instead of returning usable reset tokens to the browser.
3. Add deliberate CSRF/origin protection appropriate to cross-site Preview cookies; retain Preview compatibility rather than blindly switching cookie attributes.
4. Use durable/distributed throttling, including invitation acceptance/creation, and complete abuse/security tests.
5. Make invitation user/token/outbox creation atomic; provide revoke/reissue and map concurrent token reuse to the safe invalid-token response.
6. Complete manual assistive-technology, browser zoom/text scaling, native keyboard and real-device verification. Preserve the original intended destination across recovery if required.

See `OUTSTANDING.md` for the broader product release blockers, including the unaccepted film. No publication is authorized by this UI correction.
