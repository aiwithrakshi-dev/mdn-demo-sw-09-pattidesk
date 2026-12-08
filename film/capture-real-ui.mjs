#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname);
const baseURL = process.env.FILM_BASE_URL || "http://127.0.0.1:3000";
const statePath = process.env.FILM_AUTH_STATE || path.join(root, "auth-state.json");
const script = JSON.parse(await fs.readFile(path.join(root, "script.json"), "utf8"));
const outputDir = path.join(root, "captures");
const videoDir = path.join(outputDir, "video");
const allowMutations = process.env.FILM_ALLOW_MUTATIONS === "1";
const recordVideo = process.env.FILM_RECORD_VIDEO === "1";
const headless = process.env.FILM_HEADLESS === "1";
const loginEmail = process.env.FILM_LOGIN_EMAIL || "owner@manjunatha.demo";
const loginPassword = process.env.FILM_LOGIN_PASSWORD || "Demo@12345";
const requestedScenes = new Set((process.env.FILM_SCENES || "").split(",").map((value) => value.trim()).filter(Boolean));
const log = [];

await fs.mkdir(outputDir, { recursive: true });
if (recordVideo) await fs.mkdir(videoDir, { recursive: true });

function stamp() {
  return new Date().toISOString();
}

function absoluteURL(route) {
  return new URL(route, baseURL).toString();
}

async function textPresent(page, pattern) {
  return page.getByText(pattern, { exact: false }).first().isVisible().catch(() => false);
}

async function bodyExcerpt(page) {
  const text = await page.locator("body").innerText().catch(() => "");
  return text.replace(/\s+/g, " ").trim().slice(0, 900);
}

async function waitForRoute(page, route) {
  const requested = absoluteURL(route);
  const started = Date.now();
  await page.goto(requested, { waitUntil: "domcontentloaded", timeout: 45_000 });
  await page.waitForLoadState("networkidle", { timeout: 12_000 }).catch(() => undefined);
  await page.waitForTimeout(1600);
  await page.waitForFunction(() => !document.body.innerText.includes("Loading live workspace data"), null, { timeout: 8_000 }).catch(() => undefined);
  await page.waitForTimeout(500);
  const workspaceHeading = page.locator(".workspace-content h1").first();
  if (await workspaceHeading.count()) await workspaceHeading.waitFor({ state: "visible", timeout: 15_000 });
  else await page.locator("h1").first().waitFor({ state: "visible", timeout: 15_000 });
  const pathName = new URL(page.url()).pathname;
  if (pathName === "/login" || await textPresent(page, "Log in to your workspace")) {
    throw new Error(`authentication required while opening ${route}; provide FILM_AUTH_STATE or an authenticated parent session`);
  }
  return { requested, pathName, elapsedMs: Date.now() - started };
}

async function observe(page, sceneLog, label, locator) {
  const count = await locator.count().catch(() => 0);
  const visible = count > 0 && await locator.first().isVisible().catch(() => false);
  sceneLog.observations.push({ at: stamp(), label, count, visible });
  return visible;
}

async function clickObserved(page, sceneLog, label, locator, { mutate = false } = {}) {
  const visible = await observe(page, sceneLog, label, locator);
  const attempted = visible && (!mutate || allowMutations);
  if (attempted) {
    await locator.first().scrollIntoViewIfNeeded().catch(() => undefined);
    await locator.first().click({ timeout: 10_000 }).catch((error) => {
      sceneLog.actions.push({ at: stamp(), label, action: "click-failed", error: String(error) });
    });
    await page.waitForTimeout(700);
  }
  sceneLog.actions.push({ at: stamp(), label, action: attempted ? "clicked" : "observed-only", mutate, allowed: allowMutations });
  return visible;
}

async function selectFirstRealOption(page, sceneLog, label, locator) {
  const visible = await observe(page, sceneLog, label, locator);
  if (!visible) return false;
  const options = await locator.first().locator("option").evaluateAll((items) => items.map((item) => ({ value: item.value, label: item.textContent?.trim() || "" })).filter((item) => item.value));
  if (!options.length) {
    sceneLog.actions.push({ at: stamp(), label, action: "no-nonempty-option" });
    return false;
  }
  if (allowMutations) {
    await locator.first().selectOption(options[0].value).catch((error) => sceneLog.actions.push({ at: stamp(), label, action: "select-failed", error: String(error) }));
    await page.waitForTimeout(500);
    sceneLog.actions.push({ at: stamp(), label, action: "selected-first-real-option", value: options[0].value });
  } else {
    sceneLog.actions.push({ at: stamp(), label, action: "observed-first-real-option", value: options[0].value });
  }
  return true;
}

async function captureScene(page, scene) {
  const sceneLog = {
    sceneId: scene.id,
    route: scene.screenClip.route,
    requestedLabel: scene.screenClip.label,
    anchor: scene.screenClip.anchor || null,
    startedAt: stamp(),
    navigation: [],
    observations: [],
    actions: [],
    screenshots: [],
    bodyExcerpt: ""
  };
  const started = Date.now();
  const nav = await waitForRoute(page, scene.screenClip.route);
  sceneLog.navigation.push({ at: stamp(), ...nav });

  // Hide only recording noise. Keep the app's simulator safety label visible.
  await page.addStyleTag({ content: "*{cursor:none!important}.demo-banner{display:none!important}" }).catch(() => undefined);

  if (scene.id === "01") {
    await observe(page, sceneLog, "Today route", page.getByText("Live inbox", { exact: false }));
    await observe(page, sceneLog, "Voice note transcript", page.getByText("Voice note transcript", { exact: false }));
    await observe(page, sceneLog, "Matched lines", page.getByText("Matched lines", { exact: false }));
  }

  if (scene.id === "02") {
    const shopSelect = page.locator("label").filter({ hasText: "Shop conversation" }).locator("select");
    const fixtureSelect = page.locator("label").filter({ hasText: "Fixture voice notes" }).locator("select");
    await selectFirstRealOption(page, sceneLog, "Shop conversation selector", shopSelect);
    await selectFirstRealOption(page, sceneLog, "Fixture voice-note selector", fixtureSelect);
    await observe(page, sceneLog, "Simulator safety label", page.getByText("Nothing is sent to a real number", { exact: false }));
    await clickObserved(page, sceneLog, "Send fixture", page.getByRole("button", { name: /Send fixture/i }), { mutate: true });
  }

  if (scene.id === "03") {
    await observe(page, sceneLog, "Voice note transcript", page.getByText("Voice note transcript", { exact: false }));
    await observe(page, sceneLog, "Matched lines", page.getByText("Matched lines", { exact: false }));
    await observe(page, sceneLog, "Configured price line", page.getByText(/Price pending|₹|price/i));
  }

  if (scene.id === "04") {
    const shopSelect = page.locator("label").filter({ hasText: "Shop conversation" }).locator("select");
    await selectFirstRealOption(page, sceneLog, "Shop conversation selector", shopSelect);
    await observe(page, sceneLog, "Simulator conversation", page.getByText("Simulator conversation", { exact: false }));
    await observe(page, sceneLog, "Explicit confirmation control", page.getByRole("button", { name: /Confirm|Request confirmation/i }));
    await observe(page, sceneLog, "Simulator safety label", page.getByText("Nothing is sent to a real number", { exact: false }));
  }

  if (scene.id === "05") {
    await observe(page, sceneLog, "Review desk", page.getByRole("heading", { name: "Review desk", exact: true }));
    await clickObserved(page, sceneLog, "Read original phrase", page.getByRole("button", { name: /Play from mention/i }), { mutate: false });
    await observe(page, sceneLog, "SKU picker", page.getByPlaceholder(/Search by SKU, alias or script/i));
    await observe(page, sceneLog, "Human alias approval checkbox", page.getByLabel(/Approve this phrase as a new alias/i));
    await observe(page, sceneLog, "Resolve item", page.getByRole("button", { name: /Resolve item/i }));
  }

  if (scene.id === "06") {
    await observe(page, sceneLog, "Import CSV", page.getByRole("button", { name: /Import CSV/i }));
    await observe(page, sceneLog, "Catalogue aliases", page.getByText(/aliases and prices|Aliases/i));
    const pricesNav = page.getByRole("link", { name: /^Prices$/i });
    await observe(page, sceneLog, "Prices navigation", pricesNav);
    if (await pricesNav.count()) {
      const pricesRoute = "/app/prices";
      const pricesLog = { at: stamp(), route: pricesRoute };
      const pricesNavVisible = await pricesNav.first().isVisible().catch(() => false);
      if (pricesNavVisible && allowMutations) {
        await pricesNav.first().click().catch(() => undefined);
        await page.waitForTimeout(600);
      } else {
        await page.goto(absoluteURL(pricesRoute), { waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => undefined);
        await page.waitForTimeout(600);
      }
      pricesLog.finalURL = page.url();
      pricesLog.bodyExcerpt = await bodyExcerpt(page);
      sceneLog.navigation.push(pricesLog);
      await page.screenshot({ path: path.join(outputDir, `${scene.id}-prices.png`), animations: "disabled" });
      sceneLog.screenshots.push(`captures/${scene.id}-prices.png`);
      await page.goto(absoluteURL(scene.screenClip.route), { waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => undefined);
      await page.waitForTimeout(600);
    }
  }

  if (scene.id === "07") {
    await page.locator(".run-card").first().waitFor({ state: "visible", timeout: 12_000 }).catch(() => undefined);
    await observe(page, sceneLog, "Existing persisted run card", page.locator(".run-card"));
    await observe(page, sceneLog, "Actual driver label", page.getByText(/Demo driver|driver/i));
    await observe(page, sceneLog, "Run status", page.getByText(/planned|loaded|in progress|complete/i));
    await observe(page, sceneLog, "Stop/status action", page.getByRole("button", { name: /Stop|Start|Load|Deliver/i }));
    await observe(page, sceneLog, "Run PDF control", page.getByText(/PDF|pick list|loading sheet/i));
    sceneLog.driverText = (await page.locator(".run-card").first().innerText().catch(() => "")).match(/[^\n]*driver[^\n]*/i)?.[0] ?? null;
  }

  if (scene.id === "08") {
    await page.getByRole("heading", { name: "Tally sync", exact: true }).waitFor({ state: "visible", timeout: 15_000 });
    await observe(page, sceneLog, "Tally bridge simulator label", page.getByText(/Tally bridge · Simulator mode/i));
    await observe(page, sceneLog, "Simulated sync", page.getByText("Simulated", { exact: true }));
    await clickObserved(page, sceneLog, "Retry failed sync", page.getByRole("button", { name: /^Retry$/i }), { mutate: true });
    const reportsURL = absoluteURL("/app/reports");
    await page.goto(reportsURL, { waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => undefined);
    await page.waitForTimeout(600);
    sceneLog.navigation.push({ at: stamp(), route: "/app/reports", finalURL: page.url() });
    await observe(page, sceneLog, "Daily/status reports", page.getByRole("heading", { name: /Orders by status/i }));
    await observe(page, sceneLog, "Beat/source report", page.getByRole("heading", { name: /Orders by source/i }));
    await page.goto(absoluteURL(scene.screenClip.route), { waitUntil: "domcontentloaded", timeout: 45_000 }).catch(() => undefined);
    await page.waitForTimeout(1600);
    await page.waitForFunction(() => !document.body.innerText.includes("Checking workspace session") && !document.body.innerText.includes("Loading live workspace data"), null, { timeout: 15_000 });
    await page.getByRole("heading", { name: "Tally sync", exact: true }).waitFor({ state: "visible", timeout: 15_000 });
  }

  const screenshotName = `${scene.id}.png`;
  await page.screenshot({ path: path.join(outputDir, screenshotName), animations: "disabled" });
  sceneLog.screenshots.push(`captures/${screenshotName}`);
  sceneLog.finalURL = page.url();
  sceneLog.bodyExcerpt = await bodyExcerpt(page);
  sceneLog.elapsedMs = Date.now() - started;
  sceneLog.finishedAt = stamp();
  log.push(sceneLog);
  console.log(`[film] captured real ${scene.id} ${scene.screenClip.route} in ${sceneLog.elapsedMs}ms; observations=${sceneLog.observations.length}`);
}

async function authenticate(context) {
  const response = await context.request.post(`${baseURL}/api/v1/auth/login`, { data: { email: loginEmail, password: loginPassword } });
  if (!response.ok()) throw new Error(`login failed (${response.status()}): ${(await response.text()).slice(0, 240)}`);
}

let browser;
try {
  const storageState = await fs.access(statePath).then(() => statePath).catch(() => undefined);
  browser = await chromium.launch({ headless });
  for (const scene of script.scenes) {
    if (scene.kind === "outro") continue;
    if (requestedScenes.size && !requestedScenes.has(scene.id)) continue;
    const context = await browser.newContext({
      viewport: { width: 1440, height: 934 },
      deviceScaleFactor: 1,
      colorScheme: "light",
      ...(storageState ? { storageState } : {}),
      ...(recordVideo ? { recordVideo: { dir: videoDir, size: { width: 1440, height: 934 } } } : {})
    });
    const page = await context.newPage();
    try {
      await authenticate(context);
      await captureScene(page, scene);
    } catch (error) {
      console.error(`[film] scene ${scene.id} capture failed: ${error instanceof Error ? error.message : String(error)}`);
      log.push({ sceneId: scene.id, status: "blocked", error: String(error), note: "No mocked requests or fabricated screenshots were used." });
      process.exitCode = 1;
    } finally {
      await context.close();
    }
  }
} catch (error) {
  console.error(`[film] real-route capture stopped: ${error instanceof Error ? error.message : String(error)}`);
  log.push({ at: stamp(), status: "blocked", error: String(error), note: "No mocked requests or fabricated screenshots were used." });
  process.exitCode = 1;
} finally {
  await browser?.close();
  await fs.writeFile(path.join(root, "capture-log.json"), JSON.stringify({
    baseURL,
    viewport: { width: 1440, height: 934 },
    capturedAt: stamp(),
    headless,
    recordVideo,
    allowMutations,
    safety: "Real app routes only; no request interception, mock data, or fabricated UI.",
    actions: log
  }, null, 2) + "\n");
  console.log(`[film] wrote ${log.length} real-route capture records to film/capture-log.json`);
}
