/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { chromium, request } from "playwright";
import fs from "node:fs/promises";
const base = process.env.AUDIT_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true });
const checks = [];
const account = {
  email: `qa-auth-layout-${Date.now()}@patti.demo`,
  name: "QA Auth Layout — isolated audit",
  role: "accounts",
  password: "Demo@12345",
};
const firstPassword = "LayoutAudit@2026",
  nextPassword = "LayoutReset@2026";
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const owner = await request.newContext({ baseURL: base });
const shot = name =>
  page.screenshot({
    path: `docs/screenshots/auth-after/state-${name}.png`,
    fullPage: true,
  });
async function check(name, fn) {
  await fn();
  checks.push({ name, pass: true });
  console.log("[auth-flow] PASS", name);
}
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};
async function goto(path) {
  await page.goto(base + path);
  await page.locator(".auth-form").waitFor();
}
async function submitPassword(password) {
  await page.locator("#new-password").fill(password);
  await page.locator("button.auth-primary").click();
}
try {
  await check(
    "trailing-slash and case-insensitive auth routes select the correct form",
    async () => {
      for (const [path, selector] of [
        ["/signup/", "#invitation-link"],
        ["/SIGNUP", "#invitation-link"],
        ["/INVITE/" + "a".repeat(64), "#new-password"],
        ["/RESET-PASSWORD/" + "a".repeat(64), "#new-password"],
      ]) {
        await goto(path);
        assert(
          await page.locator(selector).isVisible(),
          "Wrong form for " + path
        );
      }
    }
  );
  await check("email blur validation and empty password focus", async () => {
    await goto("/login");
    await page.locator("#login-email").fill("not-an-email");
    await page.locator("#login-password").focus();
    assert(
      await page.locator("#login-email-error").isVisible(),
      "No inline email error"
    );
    await page.locator("#login-email").fill("qa@example.test");
    await page.locator("button.auth-primary").click();
    assert(
      await page
        .locator("#login-password")
        .evaluate(e => e === document.activeElement),
      "Password not focused"
    );
    await shot("login-validation");
  });
  await check(
    "password reveal is keyboard operable without changing the value",
    async () => {
      await page.locator("#login-password").fill(firstPassword);
      await page.locator("#login-password").focus();
      await page.keyboard.press("Tab");
      assert(
        await page
          .getByRole("button", { name: "Show password", exact: true })
          .evaluate(e => e === document.activeElement),
        "Reveal out of tab order"
      );
      await page.keyboard.press("Enter");
      assert(
        (await page.locator("#login-password").getAttribute("type")) === "text",
        "Not revealed"
      );
      await page.keyboard.press("Enter");
      assert(
        (await page.locator("#login-password").inputValue()) === firstPassword,
        "Password changed"
      );
      assert(
        (await page.locator("#login-password").getAttribute("type")) ===
          "password",
        "Not hidden again"
      );
    }
  );
  await check(
    "demo disclosure exposes all seven seeded roles and prefills only",
    async () => {
      await goto("/login");
      await page.locator(".auth-demo summary").click();
      assert(
        (await page.locator(".auth-demo-account").count()) === 7,
        "Missing role"
      );
      await page.locator(".auth-demo-account").first().click();
      assert(
        (await page.locator("#login-email").inputValue()) ===
          "owner@manjunatha.demo",
        "Demo fill failed"
      );
      assert(
        new URL(page.url()).pathname === "/login",
        "Demo choice auto-submitted"
      );
      await shot("demo-expanded");
    }
  );
  await check(
    "loading disables resubmit; network failure explains retry",
    async () => {
      await page.route(
        "**/api/v1/auth/login",
        async route => {
          await new Promise(r => setTimeout(r, 700));
          await route.abort("failed");
        },
        { times: 1 }
      );
      const click = page.locator("button.auth-primary").click();
      await page.getByText("Checking workspace…", { exact: true }).waitFor();
      assert(
        await page.locator("button.auth-primary").isDisabled(),
        "Submit not disabled"
      );
      await shot("login-loading");
      await click;
      await page.locator('[role="alert"]').waitFor();
      assert(
        (await page.locator('[role="alert"]').innerText()).includes(
          "connection"
        ),
        "No actionable network error"
      );
      await shot("login-network-error");
    }
  );
  await check("signup rejects external invitation URLs", async () => {
    await goto("/signup");
    await page
      .locator("#invitation-link")
      .fill("https://evil.example/invite/" + "a".repeat(64));
    await page.locator("button.auth-primary").click();
    assert(
      await page.locator("#invitation-link-error").isVisible(),
      "Unsafe link accepted"
    );
    await shot("signup-validation");
  });
  let invitePath;
  await check(
    "owner creates a labelled QA invitation using the real server",
    async () => {
      const login = await owner.post("/api/v1/auth/login", {
        data: { email: "owner@manjunatha.demo", password: "Demo@12345" },
      });
      assert(login.ok(), "Owner login failed");
      const response = await owner.post("/api/v1/team/invite", {
        data: account,
      });
      assert(
        response.status() === 201,
        "QA invite creation failed: " + response.status()
      );
      invitePath = (await response.json()).demoLink;
      assert(invitePath?.startsWith("/invite/"), "No invite link");
    }
  );
  await check(
    "signup continues to the real invitation, accepting trailing slash",
    async () => {
      await goto("/signup");
      await page.locator("#invitation-link").fill(base + invitePath + "/");
      await page.locator("button.auth-primary").click();
      await page.locator("#new-password").waitFor();
      assert(
        new URL(page.url()).pathname === invitePath,
        "Wrong invitation destination"
      );
    }
  );
  await check(
    "new-password requirements validate before server submission",
    async () => {
      await submitPassword("abcdefghijk");
      assert(
        await page.locator("#new-password-error").isVisible(),
        "Missing policy error"
      );
      await shot("invite-validation");
    }
  );
  await check(
    "real invitation activates QA account with correct success copy",
    async () => {
      await submitPassword(firstPassword);
      await page.locator('[role="status"]').waitFor();
      assert(
        (await page.locator('[role="status"]').innerText()).includes(
          "Invitation accepted"
        ),
        "No invite success"
      );
      assert(
        !(await page.locator('[role="status"]').innerText()).includes(
          "would be emailed"
        ),
        "Incorrect demo delivery copy"
      );
      await shot("invite-success");
    }
  );
  await check(
    "used invitation is rejected with recovery instructions",
    async () => {
      await goto(invitePath);
      await submitPassword(firstPassword);
      await page.locator('[role="alert"]').waitFor();
      assert(
        (await page.locator('[role="alert"]').innerText()).includes(
          "already been used"
        ),
        "Used invite not rejected"
      );
      assert(
        await page
          .getByText("Ask your workspace owner for a fresh invitation.", {
            exact: false,
          })
          .isVisible(),
        "No invite recovery"
      );
      await shot("invite-used");
    }
  );
  await check("real QA login rejects bad credentials generically", async () => {
    await goto("/login");
    await page.locator("#login-email").fill(account.email);
    await page.locator("#login-password").fill("Incorrect@2026");
    await page.locator("button.auth-primary").click();
    await page.locator('[role="alert"]').waitFor();
    assert(
      (await page.locator('[role="alert"]').innerText()).includes(
        "Invalid email or password"
      ),
      "Credentials leaked"
    );
    await shot("login-invalid");
  });
  await check("real QA login honors a safe workspace next path", async () => {
    await goto("/login?next=%2Fapp%2Fabout");
    await page.locator("#login-email").fill(account.email);
    await page.locator("#login-password").fill(firstPassword);
    await page.locator("button.auth-primary").click();
    await page.waitForURL("**/app/about");
    assert(
      (await context.request.get(base + "/api/v1/auth/me")).ok(),
      "No real session"
    );
    await context.request.post(base + "/api/v1/auth/logout");
  });
  let resetPath;
  await check(
    "forgot password creates a real QA-only demo reset link",
    async () => {
      await goto("/forgot-password");
      await page.locator("#recovery-email").fill(account.email);
      await page.locator("button.auth-primary").click();
      await page.locator('[role="status"]').waitFor();
      assert(
        (await page.locator('[role="status"]').innerText()).includes(
          "Demo mode"
        ),
        "Demo label missing"
      );
      resetPath = await page
        .getByRole("link", { name: "Open demo password reset" })
        .getAttribute("href");
      await shot("forgot-success");
      await page
        .getByRole("link", { name: "Open demo password reset" })
        .click();
      await page.locator("#new-password").waitFor();
      assert(
        (await page.locator("#new-password").inputValue()) === "",
        "Recovery state leaked into reset"
      );
    }
  );
  await check(
    "real reset changes QA password with correct completion state",
    async () => {
      await submitPassword(nextPassword);
      await page.locator('[role="status"]').waitFor();
      assert(
        (await page.locator('[role="status"]').innerText()).includes(
          "Password saved"
        ),
        "No reset success"
      );
      await shot("reset-success");
      const response = await context.request.post(base + "/api/v1/auth/login", {
        data: { email: account.email, password: nextPassword },
      });
      assert(response.ok(), "New password login failed");
      await context.request.post(base + "/api/v1/auth/logout");
    }
  );
  await check("used reset is rejected and links to recovery", async () => {
    await goto(resetPath);
    await submitPassword(nextPassword);
    await page.locator('[role="alert"]').waitFor();
    assert(
      await page
        .getByRole("link", { name: "Request a new password reset link" })
        .isVisible(),
      "Reset recovery missing"
    );
    await shot("reset-used");
  });
  await check(
    "unknown-email forgot response remains generic with no invented link",
    async () => {
      await goto("/forgot-password");
      await page
        .locator("#recovery-email")
        .fill("missing-" + Date.now() + "@patti.demo");
      await page.locator("button.auth-primary").click();
      await page.locator('[role="status"]').waitFor();
      assert(
        !(await page
          .getByRole("link", { name: "Open demo password reset" })
          .count()),
        "Invented reset link"
      );
      await shot("forgot-generic");
    }
  );
  await check(
    "phone landscape keeps submit reachable by ordinary scrolling",
    async () => {
      await page.setViewportSize({ width: 844, height: 390 });
      await goto("/login");
      await page.locator("button.auth-primary").scrollIntoViewIfNeeded();
      const box = await page.locator("button.auth-primary").boundingBox();
      assert(
        box.y >= 0 && box.y + box.height <= 390,
        "Submit clipped in landscape"
      );
      await shot("landscape-scroll");
    }
  );
  await check(
    "keyboard traverses form and footer with visible focus; theme toggles",
    async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await goto("/login");
      await page.locator("#login-email").focus();
      const order = [];
      for (let i = 0; i < 8; i++) {
        order.push(
          await page.evaluate(
            () =>
              document.activeElement.id ||
              document.activeElement.textContent.trim() ||
              document.activeElement.getAttribute("aria-label")
          )
        );
        await page.keyboard.press("Tab");
      }
      assert(
        order[0] === "login-email" && order[1] === "login-password",
        "Incorrect field tab sequence"
      );
      assert(
        await page.evaluate(
          () => getComputedStyle(document.activeElement).outlineStyle !== "none"
        ),
        "Missing keyboard focus ring"
      );
      await page.getByRole("button", { name: "Switch to dark theme" }).click();
      assert(
        await page.evaluate(() =>
          document.documentElement.classList.contains("dark")
        ),
        "Theme failed"
      );
      await shot("dark-focus");
      checks.push({ name: "Observed tab order", order, pass: true });
    }
  );
} catch (error) {
  checks.push({ name: "Flow failure", pass: false, error: String(error) });
  console.error(error);
  process.exitCode = 1;
} finally {
  await fs.writeFile(
    "docs/AUTH_FLOW_RESULTS.json",
    JSON.stringify(
      {
        scope:
          "Real managed-server flows using one newly created, labelled QA Accounts user; only the loading/network-abort case uses controlled request interception. No existing user password was changed. QA account retained for traceability; all token URLs omitted.",
        qaEmail: account.email,
        checks,
      },
      null,
      2
    )
  );
  await owner.dispose();
  await browser.close();
}
