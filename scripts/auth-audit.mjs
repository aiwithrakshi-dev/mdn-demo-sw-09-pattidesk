/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
const base = process.env.AUDIT_URL || "http://127.0.0.1:3000";
const output = "docs/screenshots/auth-after";
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];
const sizes = [
  [360, 740],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [844, 390],
  [320, 800],
];
const routes = [
  "/login",
  "/signup",
  "/forgot-password",
  "/invite/" + "a".repeat(64),
  "/reset-password/" + "a".repeat(64),
];
function slug(route) {
  return route.split("/")[1];
}
async function measure(page) {
  return page.evaluate(() => {
    const box = e => {
      const r = e.getBoundingClientRect();
      return {
        x: r.x,
        y: r.y,
        width: r.width,
        height: r.height,
        right: r.right,
        bottom: r.bottom,
      };
    };
    const visible = e =>
      Boolean(e.getClientRects().length) &&
      getComputedStyle(e).visibility !== "hidden";
    const col = document.querySelector(".auth-column");
    const form = document.querySelector(".auth-form");
    const fields = [...form.querySelectorAll("input,.auth-primary")]
      .filter(visible)
      .map(e => ({ element: e.id || e.className, ...box(e) }));
    const heading = box(document.querySelector(".auth-heading"));
    const alignment = fields.filter(
      e =>
        Math.abs(e.x - heading.x) > 1 || Math.abs(e.width - box(form).width) > 1
    );
    const rows = [...col.children].filter(visible).map(box);
    const overlap = rows
      .slice(1)
      .map((r, i) => rows[i].bottom - r.y)
      .filter(n => n > 1);
    const controls = [
      ...document.querySelectorAll(
        ".auth-page button,.auth-page input,.auth-page summary,.auth-primary,.auth-secondary,.auth-forgot,.auth-home,.auth-legal a"
      ),
    ].filter(visible);
    const undersized = controls
      .filter(e => box(e).width < 47.5 || box(e).height < 47.5)
      .map(e => ({
        tag: e.tagName,
        label: e.getAttribute("aria-label") || e.textContent?.trim(),
        ...box(e),
      }));
    const escape = [...col.querySelectorAll("*")]
      .filter(visible)
      .filter(e => {
        const r = box(e);
        return r.x < box(col).x - 1 || r.right > box(col).right + 1;
      })
      .map(e => ({ tag: e.tagName, cls: e.className }));
    const reveal = document.querySelector(".auth-password button");
    const input = document.querySelector(".auth-password input");
    const revealCentered =
      !reveal ||
      Math.abs(
        box(reveal).y +
          box(reveal).height / 2 -
          box(input).y -
          box(input).height / 2
      ) < 1;
    return {
      viewport: { width: innerWidth, height: innerHeight },
      scrollWidth: document.documentElement.scrollWidth,
      form: box(form),
      heading,
      alignment,
      overlap,
      undersized,
      escape,
      revealCentered,
      headings: document.querySelectorAll("h1").length,
      credit: document.body.innerText.includes(
        "Design & developed by mydesignnexus"
      ),
      contact: document.body.innerText.includes(
        "WhatsApp Contact: +91 8861 241984"
      ),
    };
  });
}
try {
  for (const theme of ["light", "dark"])
    for (const [width, height] of sizes) {
      const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
      });
      await context.addInitScript(
        theme => localStorage.setItem("patti-theme", theme),
        theme
      );
      const page = await context.newPage();
      for (const route of routes) {
        const errors = [];
        const errorListener = e => errors.push(e.message);
        page.on("pageerror", errorListener);
        await page.goto(base + route);
        await page.locator(".auth-form").waitFor();
        await page.evaluate(() => document.fonts.ready);
        const metrics = await measure(page);
        const axe = (
          await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze()
        ).violations.map(v => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map(n => n.target),
        }));
        const screenshot = `${output}/${slug(route)}-${width}-${theme}.png`;
        await page.screenshot({ path: screenshot, fullPage: true });
        const pass =
          metrics.scrollWidth <= width &&
          !metrics.alignment.length &&
          !metrics.overlap.length &&
          !metrics.undersized.length &&
          !metrics.escape.length &&
          metrics.revealCentered &&
          metrics.headings === 1 &&
          metrics.credit &&
          metrics.contact &&
          !errors.length &&
          !axe.length;
        results.push({
          route: slug(route),
          theme,
          width,
          height,
          metrics,
          axe,
          errors,
          screenshot,
          pass,
        });
        page.off("pageerror", errorListener);
        console.log(
          `[auth-audit] ${results.length}/${sizes.length * routes.length * 2} ${slug(route)} ${width} ${theme} ${pass ? "PASS" : "FINDING"}`
        );
      }
      await context.close();
    }
} finally {
  await fs.writeFile(
    "docs/AUTH_AUDIT_RESULTS.json",
    JSON.stringify(
      {
        complete: results.length === sizes.length * routes.length * 2,
        expectedCount: sizes.length * routes.length * 2,
        scope:
          "Signed-out default forms: 7 required sizes plus phone landscape and 320px reflow, both themes; geometry and automated axe checks. Not native-device, screen-reader or complete WCAG certification.",
        results,
      },
      null,
      2
    )
  );
  await browser.close();
}
if (results.some(r => !r.pass)) process.exitCode = 1;
