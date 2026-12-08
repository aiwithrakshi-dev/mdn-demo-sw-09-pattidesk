/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
const base = process.env.AUDIT_URL || "http://127.0.0.1:3000",
  results = [];
const browser = await chromium.launch();
const rateLimitObservations = [];
try {
  for (const theme of ["light", "dark"])
    for (const width of [390, 1440]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      await context.addInitScript(
        t => localStorage.setItem("patti-theme", t),
        theme
      );
      const page = await context.newPage();
      for (const state of [
        "login-validation",
        "invite-error",
        "reset-error",
        "forgot-success",
        "login-loading",
      ]) {
        let release;
        async function submitRecovery() {
          for (let attempt = 0; attempt < 2; attempt++) {
            const [response] = await Promise.all([
              page.waitForResponse(
                r =>
                  r.url().includes("/api/v1/auth/") &&
                  r.request().method() === "POST"
              ),
              page.locator("button.auth-primary").click(),
            ]);
            if (response.status() !== 429) return;
            await page.locator('[role="alert"]').waitFor();
            const screenshot = `docs/screenshots/auth-after/state-rate-limit-${width}-${theme}.png`;
            await page.screenshot({ path: screenshot, fullPage: true });
            const violations = (
              await new AxeBuilder({ page })
                .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
                .analyze()
            ).violations.map(v => v.id);
            rateLimitObservations.push({
              state,
              width,
              theme,
              status: 429,
              screenshot,
              violations,
            });
            console.log(
              "[auth-state] Real recovery rate limit observed; honoring 61-second cooldown."
            );
            await new Promise(resolve => setTimeout(resolve, 61000));
          }
          throw new Error("Recovery still rate limited after bounded cooldown");
        }
        const route = state.startsWith("invite")
          ? "/invite/" + "a".repeat(64)
          : state.startsWith("reset")
            ? "/reset-password/" + "a".repeat(64)
            : state.startsWith("forgot")
              ? "/forgot-password"
              : "/login";
        await page.goto(base + route);
        await page.locator(".auth-form").waitFor();
        await page.evaluate(() => document.fonts.ready);
        if (state === "login-validation") {
          await page.locator("button.auth-primary").click();
          await page.locator("#login-email-error").waitFor();
        }
        if (state === "invite-error" || state === "reset-error") {
          await page.locator("#new-password").fill("InvalidTokenAudit@2026");
          await submitRecovery();
          await page.locator('[role="alert"]').waitFor();
        }
        if (state === "forgot-success") {
          await page
            .locator("#recovery-email")
            .fill("auth-state-audit-unknown@patti.demo");
          await submitRecovery();
          await page.locator('[role="status"]').waitFor();
        }
        if (state === "login-loading") {
          const gate = new Promise(resolve => {
            release = resolve;
          });
          await page.route(
            "**/api/v1/auth/login",
            async r => {
              await gate;
              await r.abort("failed");
            },
            { times: 1 }
          );
          await page
            .locator("#login-email")
            .fill("auth-state-audit-unknown@patti.demo");
          await page.locator("#login-password").fill("NeverSubmitted@2026");
          await page.locator("button.auth-primary").click();
          await page
            .getByText("Checking workspace…", { exact: true })
            .waitFor();
        }
        const geometry = await page.evaluate(() => {
          const col = document
              .querySelector(".auth-column")
              .getBoundingClientRect(),
            form = document.querySelector(".auth-form").getBoundingClientRect();
          const visible = e => e.getClientRects().length;
          const fields = [
            ...document.querySelectorAll(
              ".auth-form input,.auth-form .auth-primary"
            ),
          ].filter(visible);
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            misaligned: fields.filter(e => {
              const r = e.getBoundingClientRect();
              return (
                Math.abs(r.x - form.x) > 1 || Math.abs(r.width - form.width) > 1
              );
            }).length,
            escaped: [...document.querySelectorAll(".auth-column *")]
              .filter(visible)
              .filter(e => {
                const r = e.getBoundingClientRect();
                return r.x < col.x - 1 || r.right > col.right + 1;
              }).length,
          };
        });
        const axe = (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations.map(v => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map(n => n.target),
        }));
        const screenshot = `docs/screenshots/auth-after/state-${state}-${width}-${theme}.png`;
        await page.screenshot({ path: screenshot, fullPage: true });
        if (release) {
          release();
          await page.locator('[role="alert"]').waitFor();
        }
        const pass =
          !geometry.overflow &&
          !geometry.misaligned &&
          !geometry.escaped &&
          !axe.length;
        results.push({ state, width, theme, geometry, axe, screenshot, pass });
        console.log(
          "[auth-state]",
          state,
          width,
          theme,
          pass ? "PASS" : "FINDING"
        );
      }
      await context.close();
    }
} finally {
  await fs.writeFile(
    "docs/AUTH_STATE_RESULTS.json",
    JSON.stringify(
      {
        complete: results.length === 20,
        expectedCount: 20,
        rateLimitObservations,
        scope:
          "5 non-default states at phone/desktop in both themes. Only pending requests are deliberately delayed then aborted; other responses use the real server. Generic success uses a nonexistent email, not a fabricated reset success.",
        results,
      },
      null,
      2
    )
  );
  await browser.close();
}
if (results.some(r => !r.pass)) process.exitCode = 1;
