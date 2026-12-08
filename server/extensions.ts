/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { Router, type Express, type Request, type Response } from "express";
import { randomBytes } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  mysqlTable,
  varchar,
  text,
  timestamp,
  json,
} from "drizzle-orm/mysql-core";
import { z } from "zod";
import PDFDocument from "pdfkit";
import { CREDIT, APP_NAME } from "../shared/credits";
import {
  authenticateRequest,
  ensurePattiReady,
  hashPassword,
  hashSessionToken,
  newId,
  parseCookie,
  requirePattiDb,
  verifyPassword,
  writeActivity,
  type PattiContext,
  pattiAliases,
  pattiDistributors,
  pattiMessages,
  pattiOrders,
  pattiOrderLines,
  pattiPrices,
  pattiRetailers,
  pattiRuns,
  pattiRunStops,
  pattiSettings,
  pattiSkus,
  pattiUsers,
  pattiSessions,
  pattiReviewItems,
} from "./patti/core";
import { normalisePattiText } from "../shared/patti";

const tokens = mysqlTable("patti_identity_tokens", {
  id: varchar("id", { length: 36 }).primaryKey(),
  tokenHash: varchar("token_hash", { length: 64 }).notNull(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
const outbox = mysqlTable("patti_identity_outbox", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
const router = Router();
const passwordSchema = z
  .string()
  .min(10)
  .max(128)
  .regex(/[A-Za-z]/)
  .regex(/[0-9]/)
  .refine(
    v =>
      !["password123", "password1234", "1234567890", "qwerty12345"].includes(
        v.toLowerCase()
      ),
    "Choose a less common password"
  );
const limits = new Map<string, { count: number; until: number }>();
let bootPromise: Promise<void> | null = null;
async function ready() {
  await ensurePattiReady();
  if (!bootPromise)
    bootPromise = (async () => {
      const db = await requirePattiDb();
      await db.execute(
        sql.raw(
          "CREATE TABLE IF NOT EXISTS patti_identity_tokens (id VARCHAR(36) PRIMARY KEY,token_hash VARCHAR(64) NOT NULL,user_id VARCHAR(36) NOT NULL,kind VARCHAR(16) NOT NULL,expires_at TIMESTAMP NOT NULL,used_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE KEY(token_hash))"
        )
      );
      await db.execute(
        sql.raw(
          "CREATE TABLE IF NOT EXISTS patti_identity_outbox (id VARCHAR(36) PRIMARY KEY,user_id VARCHAR(36) NOT NULL,kind VARCHAR(16) NOT NULL,body TEXT NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)"
        )
      );
    })();
  await bootPromise;
}
function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ error: { code, message } });
}
function endpoint(fn: (req: Request, res: Response) => Promise<unknown>) {
  return async (req: Request, res: Response) => {
    try {
      await ready();
      await fn(req, res);
    } catch (error) {
      if (error instanceof z.ZodError) {
        fail(
          res,
          400,
          "INVALID_INPUT",
          error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; ")
        );
        return;
      }
      if (!res.headersSent)
        fail(
          res,
          500,
          "INTERNAL_ERROR",
          "This request could not be completed. Please retry."
        );
    }
  };
}
async function auth(req: Request, res: Response, roles?: string[]) {
  const ctx = await authenticateRequest(req);
  if (!ctx) {
    fail(res, 401, "UNAUTHENTICATED", "Please sign in.");
    return null;
  }
  if (roles && !roles.includes(ctx.user.role)) {
    fail(res, 403, "FORBIDDEN", "Your role cannot perform this action.");
    return null;
  }
  if (ctx.user.role !== "platform_admin" && !ctx.distributorId) {
    fail(res, 403, "NO_WORKSPACE", "No workspace assigned.");
    return null;
  }
  return ctx;
}
async function setting(ctx: PattiContext, key: string, value: unknown) {
  const db = await requirePattiDb();
  const id = ctx.distributorId!;
  const row = (
    await db
      .select()
      .from(pattiSettings)
      .where(
        and(eq(pattiSettings.distributorId, id), eq(pattiSettings.key, key))
      )
      .limit(1)
  )[0];
  if (row)
    await db
      .update(pattiSettings)
      .set({ value })
      .where(eq(pattiSettings.id, row.id));
  else
    await db
      .insert(pattiSettings)
      .values({ id: newId(), distributorId: id, key, value });
}
async function readSetting(id: string, key: string) {
  const db = await requirePattiDb();
  return (
    await db
      .select()
      .from(pattiSettings)
      .where(
        and(eq(pattiSettings.distributorId, id), eq(pattiSettings.key, key))
      )
      .limit(1)
  )[0]?.value;
}
async function stepup(ctx: PattiContext, password: string, res: Response) {
  if (!verifyPassword(password, ctx.user.passwordHash)) {
    fail(res, 403, "STEP_UP_FAILED", "The current password is incorrect.");
    return false;
  }
  return true;
}
function throttle(req: Request, res: Response) {
  const key = req.ip || "unknown",
    now = Date.now(),
    hit = limits.get(key);
  if (!hit || hit.until < now) {
    limits.set(key, { count: 1, until: now + 60000 });
    return true;
  }
  if (hit.count++ > 5) {
    fail(res, 429, "RATE_LIMITED", "Please wait a minute before trying again.");
    return false;
  }
  return true;
}

router.post(
  "/auth/forgot-password",
  endpoint(async (req, res) => {
    if (!throttle(req, res)) return;
    const { email } = z
      .object({ email: z.string().email().max(320) })
      .parse(req.body);
    const db = await requirePattiDb();
    const user = (
      await db
        .select()
        .from(pattiUsers)
        .where(eq(pattiUsers.email, email.toLowerCase()))
        .limit(1)
    )[0];
    if (!user) {
      res.json({
        message:
          "If that account exists, a reset link has been added to the simulated outbox.",
      });
      return;
    }
    const token = randomBytes(32).toString("base64url");
    await db
      .insert(tokens)
      .values({
        id: newId(),
        userId: user.id,
        tokenHash: hashSessionToken(token),
        kind: "reset",
        expiresAt: new Date(Date.now() + 30 * 60000),
      });
    const link = `/reset-password/${token}`;
    await db
      .insert(outbox)
      .values({
        id: newId(),
        userId: user.id,
        kind: "reset",
        body: `Demo mode: this link would be emailed. ${link}\n${CREDIT.line}`,
      });
    res.json({
      demoLink: link,
      message: "Demo mode: this link would be emailed.",
    });
  })
);
router.post(
  "/auth/reset-password",
  endpoint(async (req, res) => {
    if (!throttle(req, res)) return;
    const input = z
      .object({ token: z.string().min(20).max(128), password: passwordSchema })
      .parse(req.body);
    const db = await requirePattiDb();
    const row = (
      await db
        .select()
        .from(tokens)
        .where(
          and(
            eq(tokens.tokenHash, hashSessionToken(input.token)),
            eq(tokens.kind, "reset")
          )
        )
        .limit(1)
    )[0];
    if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) {
      fail(
        res,
        400,
        "INVALID_TOKEN",
        "This reset link has expired or has already been used. Create a new one."
      );
      return;
    }
    await db.transaction(async tx => {
      const locked = await tx
        .select()
        .from(tokens)
        .where(eq(tokens.id, row.id))
        .for("update");
      if (locked[0]?.usedAt) throw new Error("Token already used");
      await tx
        .update(pattiUsers)
        .set({
          passwordHash: hashPassword(input.password),
          failedAttempts: 0,
          lockedUntil: null,
        })
        .where(eq(pattiUsers.id, row.userId));
      await tx
        .update(tokens)
        .set({ usedAt: new Date() })
        .where(eq(tokens.id, row.id));
      await tx
        .delete(pattiSessions)
        .where(eq(pattiSessions.userId, row.userId));
    });
    res.json({ message: "Password saved. Sign in with your new password." });
  })
);
router.post(
  "/team/invite",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner"]);
    if (!ctx) return;
    const input = z
      .object({
        email: z.string().email(),
        name: z.string().min(2).max(160),
        role: z.enum([
          "order_desk",
          "delivery_manager",
          "salesman",
          "accounts",
        ]),
        password: z.string().min(1),
      })
      .parse(req.body);
    if (!(await stepup(ctx, input.password, res))) return;
    const db = await requirePattiDb();
    if (
      (
        await db
          .select()
          .from(pattiUsers)
          .where(eq(pattiUsers.email, input.email.toLowerCase()))
          .limit(1)
      ).length
    ) {
      fail(res, 409, "EMAIL_IN_USE", "This email already has an account.");
      return;
    }
    const userId = newId();
    await db
      .insert(pattiUsers)
      .values({
        id: userId,
        distributorId: ctx.distributorId,
        email: input.email.toLowerCase(),
        name: input.name,
        role: input.role,
        passwordHash: hashPassword(randomBytes(32).toString("hex")),
        beatIds: input.role === "salesman" ? ["beat-1", "beat-2"] : [],
      });
    const token = randomBytes(32).toString("base64url");
    await db
      .insert(tokens)
      .values({
        id: newId(),
        userId,
        kind: "invite",
        tokenHash: hashSessionToken(token),
        expiresAt: new Date(Date.now() + 7 * 86400000),
      });
    const link = `/invite/${token}`;
    await db
      .insert(outbox)
      .values({
        id: newId(),
        userId,
        kind: "invite",
        body: `Demo mode: this link would be emailed. ${link}\n${CREDIT.line}`,
      });
    await writeActivity(db, ctx, "team.invite", "user", userId);
    res.status(201).json({ demoLink: link });
  })
);
router.post(
  "/auth/accept-invite",
  endpoint(async (req, res) => {
    const input = z
      .object({ token: z.string().min(20).max(128), password: passwordSchema })
      .parse(req.body);
    const db = await requirePattiDb();
    const row = (
      await db
        .select()
        .from(tokens)
        .where(
          and(
            eq(tokens.tokenHash, hashSessionToken(input.token)),
            eq(tokens.kind, "invite")
          )
        )
        .limit(1)
    )[0];
    if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) {
      fail(
        res,
        400,
        "INVALID_TOKEN",
        "This invitation has expired or has already been used."
      );
      return;
    }
    await db.transaction(async tx => {
      const locked = await tx
        .select()
        .from(tokens)
        .where(eq(tokens.id, row.id))
        .for("update");
      if (locked[0]?.usedAt) throw new Error("Token already used");
      await tx
        .update(pattiUsers)
        .set({ passwordHash: hashPassword(input.password) })
        .where(eq(pattiUsers.id, row.userId));
      await tx
        .update(tokens)
        .set({ usedAt: new Date() })
        .where(eq(tokens.id, row.id));
    });
    res.json({
      message: "Invitation accepted. Sign in with your email and new password.",
    });
  })
);
router.get(
  "/team",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner"]);
    if (!ctx) return;
    const db = await requirePattiDb();
    res.json({
      users: await db
        .select({
          id: pattiUsers.id,
          name: pattiUsers.name,
          email: pattiUsers.email,
          role: pattiUsers.role,
          beatIds: pattiUsers.beatIds,
        })
        .from(pattiUsers)
        .where(eq(pattiUsers.distributorId, ctx.distributorId!)),
    });
  })
);

router.get(
  "/prices",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "salesman",
      "accounts",
    ]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const rows = await db
      .select({ price: pattiPrices, sku: pattiSkus })
      .from(pattiPrices)
      .innerJoin(
        pattiSkus,
        and(
          eq(pattiSkus.id, pattiPrices.skuId),
          eq(pattiSkus.distributorId, ctx.distributorId!)
        )
      )
      .where(eq(pattiPrices.distributorId, ctx.distributorId!))
      .orderBy(pattiSkus.code, pattiPrices.tier);
    res.json({ prices: rows.map(r => ({ ...r.price, sku: r.sku })) });
  })
);
router.patch(
  "/prices/:id",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner"]);
    if (!ctx) return;
    const input = z
      .object({
        pricePaise: z.number().int().nonnegative().max(100000000),
        minQty: z.number().int().min(1).max(100000),
        caseOnly: z.union([z.boolean(), z.number().int().min(0).max(1)]),
        password: z.string().min(1),
      })
      .parse(req.body);
    if (!(await stepup(ctx, input.password, res))) return;
    const db = await requirePattiDb();
    const row = (
      await db
        .select()
        .from(pattiPrices)
        .where(
          and(
            eq(pattiPrices.id, req.params.id),
            eq(pattiPrices.distributorId, ctx.distributorId!)
          )
        )
        .limit(1)
    )[0];
    if (!row) {
      fail(res, 404, "NOT_FOUND", "Price entry not found.");
      return;
    }
    await db
      .update(pattiPrices)
      .set({
        pricePaise: input.pricePaise,
        minQty: input.minQty,
        caseOnly: Number(input.caseOnly),
      })
      .where(eq(pattiPrices.id, row.id));
    await writeActivity(db, ctx, "price.change", "price", row.id, {
      oldPaise: row.pricePaise,
      newPaise: input.pricePaise,
    });
    res.json({ ok: true });
  })
);
router.get(
  "/aliases",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "salesman",
      "accounts",
    ]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const rows = await db
      .select({ alias: pattiAliases, skuName: pattiSkus.name })
      .from(pattiAliases)
      .innerJoin(
        pattiSkus,
        and(
          eq(pattiSkus.id, pattiAliases.skuId),
          eq(pattiSkus.distributorId, ctx.distributorId!)
        )
      )
      .where(eq(pattiAliases.distributorId, ctx.distributorId!))
      .orderBy(desc(pattiAliases.createdAt))
      .limit(100);
    res.json({ aliases: rows.map(r => ({ ...r.alias, skuName: r.skuName })) });
  })
);
router.post(
  "/aliases",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner", "order_desk"]);
    if (!ctx) return;
    const input = z
      .object({
        skuId: z.string().min(1),
        text: z.string().min(2).max(180),
        language: z.enum(["kn", "hi", "en"]),
      })
      .parse(req.body);
    const db = await requirePattiDb();
    const sku = (
      await db
        .select()
        .from(pattiSkus)
        .where(
          and(
            eq(pattiSkus.id, input.skuId),
            eq(pattiSkus.distributorId, ctx.distributorId!)
          )
        )
        .limit(1)
    )[0];
    if (!sku) {
      fail(res, 404, "NOT_FOUND", "SKU not found.");
      return;
    }
    const id = newId();
    await db
      .insert(pattiAliases)
      .values({
        id,
        distributorId: ctx.distributorId!,
        skuId: sku.id,
        text: input.text,
        normalised: normalisePattiText(input.text),
        language: input.language,
        status: "pending",
        source: "manual",
      });
    await writeActivity(db, ctx, "alias.create", "alias", id);
    res.status(201).json({ id, status: "pending" });
  })
);
router.post(
  "/aliases/:id/approve",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner", "order_desk"]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const row = (
      await db
        .select()
        .from(pattiAliases)
        .where(
          and(
            eq(pattiAliases.id, req.params.id),
            eq(pattiAliases.distributorId, ctx.distributorId!)
          )
        )
        .limit(1)
    )[0];
    if (!row) {
      fail(res, 404, "NOT_FOUND", "Alias not found.");
      return;
    }
    await db
      .update(pattiAliases)
      .set({ status: "approved" })
      .where(eq(pattiAliases.id, row.id));
    await writeActivity(db, ctx, "alias.approve", "alias", row.id, {
      text: row.text,
    });
    res.json({ ok: true });
  })
);
router.get(
  "/beats",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "salesman",
      "accounts",
    ]);
    if (!ctx) return;
    const db = await requirePattiDb();
    let shops = await db
      .select({ beat: pattiRetailers.beat })
      .from(pattiRetailers)
      .where(eq(pattiRetailers.distributorId, ctx.distributorId!));
    if (ctx.user.role === "salesman")
      shops = shops.filter(s => ["Beat 1", "Beat 2"].includes(s.beat || ""));
    const definitions = ((await readSetting(ctx.distributorId!, "beats")) ||
      []) as Array<{ name: string; days: string[] }>;
    const names = [
      ...new Set([
        ...shops.map(s => s.beat || "Unassigned"),
        ...definitions.map(b => b.name),
      ]),
    ];
    res.json({
      beats: names.map(name => ({
        name,
        retailerCount: shops.filter(s => s.beat === name).length,
        days: definitions.find(b => b.name === name)?.days || [],
      })),
    });
  })
);
router.post(
  "/beats",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
    ]);
    if (!ctx) return;
    const input = z
      .object({
        name: z.string().min(2).max(80),
        days: z
          .array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]))
          .max(7),
      })
      .parse(req.body);
    const old = ((await readSetting(ctx.distributorId!, "beats")) ||
      []) as Array<{ name: string; days: string[] }>;
    await setting(ctx, "beats", [
      ...old.filter(b => b.name !== input.name),
      input,
    ]);
    const db = await requirePattiDb();
    await writeActivity(db, ctx, "beat.save", "beat", undefined, {
      name: input.name,
    });
    res.json({ ok: true });
  })
);
const templateSeed = [
  [
    "confirmation",
    "en",
    "Please check your order: {{lines}}\nTotal: {{total}}\nReply Confirm, Change or Cancel.",
  ],
  [
    "confirmation",
    "kn",
    "ನಿಮ್ಮ ಪಟ್ಟಿಯನ್ನು ಪರಿಶೀಲಿಸಿ: {{lines}}\nಒಟ್ಟು: {{total}}\nಹೌದು, ಬದಲಾವಣೆ ಅಥವಾ ರದ್ದು ಎಂದು ಉತ್ತರಿಸಿ.",
  ],
  [
    "confirmation",
    "hi",
    "अपना ऑर्डर जाँचें: {{lines}}\nकुल: {{total}}\nहाँ, बदलाव या रद्द लिखें।",
  ],
  ["delivered", "en", "Your order {{orderId}} has been delivered. Thank you."],
  ["delivered", "kn", "ನಿಮ್ಮ ಪಟ್ಟಿ {{orderId}} ತಲುಪಿದೆ. ಧನ್ಯವಾದಗಳು."],
  ["delivered", "hi", "आपका ऑर्डर {{orderId}} पहुँच गया है। धन्यवाद।"],
].map(([name, language, body]) => ({
  id: `${name}-${language}`,
  name,
  language,
  body,
}));
router.get(
  "/templates",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "salesman",
      "accounts",
    ]);
    if (!ctx) return;
    res.json({
      templates:
        (await readSetting(ctx.distributorId!, "templates")) || templateSeed,
      pipelineUsesTemplates: false,
    });
  })
);
router.put(
  "/templates/:id",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner"]);
    if (!ctx) return;
    const { body } = z
      .object({ body: z.string().min(3).max(4000) })
      .parse(req.body);
    const current = ((await readSetting(ctx.distributorId!, "templates")) ||
      templateSeed) as typeof templateSeed;
    if (!current.some(t => t.id === req.params.id)) {
      fail(res, 404, "NOT_FOUND", "Template not found.");
      return;
    }
    await setting(
      ctx,
      "templates",
      current.map(t => (t.id === req.params.id ? { ...t, body } : t))
    );
    await writeActivity(
      await requirePattiDb(),
      ctx,
      "template.save",
      "template",
      undefined,
      { id: req.params.id }
    );
    res.json({ ok: true, pipelineUsesTemplates: false });
  })
);

async function orderDetail(ctx: PattiContext, id: string) {
  const db = await requirePattiDb();
  const order = (
    await db
      .select()
      .from(pattiOrders)
      .where(
        and(
          eq(pattiOrders.id, id),
          eq(pattiOrders.distributorId, ctx.distributorId!)
        )
      )
      .limit(1)
  )[0];
  if (!order) return null;
  const retailer = (
    await db
      .select()
      .from(pattiRetailers)
      .where(
        and(
          eq(pattiRetailers.id, order.retailerId),
          eq(pattiRetailers.distributorId, ctx.distributorId!)
        )
      )
      .limit(1)
  )[0];
  if (
    ctx.user.role === "salesman" &&
    !["Beat 1", "Beat 2"].includes(retailer?.beat || "")
  )
    return null;
  const rows = await db
    .select({ line: pattiOrderLines, sku: pattiSkus })
    .from(pattiOrderLines)
    .leftJoin(
      pattiSkus,
      and(
        eq(pattiSkus.id, pattiOrderLines.skuId),
        eq(pattiSkus.distributorId, ctx.distributorId!)
      )
    )
    .where(
      and(
        eq(pattiOrderLines.orderId, id),
        eq(pattiOrderLines.distributorId, ctx.distributorId!)
      )
    );
  return {
    ...order,
    retailer,
    lines: rows.map(r => ({ ...r.line, sku: r.sku })),
  };
}
router.get(
  "/runs/:id",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "accounts",
    ]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const run = (
      await db
        .select()
        .from(pattiRuns)
        .where(
          and(
            eq(pattiRuns.id, req.params.id),
            eq(pattiRuns.distributorId, ctx.distributorId!)
          )
        )
        .limit(1)
    )[0];
    if (!run) {
      fail(res, 404, "NOT_FOUND", "Run not found.");
      return;
    }
    const stops = await db
      .select()
      .from(pattiRunStops)
      .where(
        and(
          eq(pattiRunStops.runId, run.id),
          eq(pattiRunStops.distributorId, ctx.distributorId!)
        )
      )
      .orderBy(pattiRunStops.sequence);
    res.json({
      run: {
        ...run,
        stops: await Promise.all(
          stops.map(async s => ({
            ...s,
            order: await orderDetail(ctx, s.orderId),
          }))
        ),
      },
    });
  })
);
function pdfStart(res: Response, name: string) {
  res
    .type("application/pdf")
    .setHeader("Content-Disposition", `inline; filename="${name}.pdf"`);
  const doc = new PDFDocument({
    size: "A4",
    margin: 40,
    info: { Title: name, Author: CREDIT.name },
  });
  doc.pipe(res);
  doc.font("Helvetica-Bold").fontSize(22).fillColor("#17663A").text(APP_NAME);
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#5C615C")
    .text("Demo document · Fictional distributor data")
    .moveDown();
  doc.on("pageAdded", () => {
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#5C615C")
      .text(`${APP_NAME} · Design & developed by ${CREDIT.name}`, 40, 790, {
        lineBreak: false,
      });
    doc.y = 40;
  });
  return doc;
}
function pdfFooter(doc: PDFKit.PDFDocument) {
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#5C615C")
    .text(`${APP_NAME} · Design & developed by ${CREDIT.name}`, 40, 790, {
      lineBreak: false,
    });
  doc.end();
}
router.get(
  "/orders/:id/pdf",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "salesman",
      "accounts",
    ]);
    if (!ctx) return;
    const order = await orderDetail(ctx, req.params.id);
    if (!order) {
      fail(res, 404, "NOT_FOUND", "Order not found.");
      return;
    }
    const doc = pdfStart(res, `delivery-${order.id}`);
    doc
      .fontSize(16)
      .fillColor("#151815")
      .text("Delivery slip")
      .fontSize(11)
      .text(order.retailer?.shopName || "Shop")
      .text(`Order ${order.id} · ${order.status}`)
      .moveDown();
    for (const line of order.lines.filter(l => l.status !== "removed")) {
      doc.text(
        `${line.sku?.name || line.mentionText} (${line.sku?.packSize || "pack to review"})`
      );
      doc
        .fontSize(10)
        .text(
          `${line.quantity ?? "Ask shop"} ${line.unit || ""} · INR ${(line.lineTotalPaise / 100).toFixed(2)}`
        )
        .moveDown(0.5);
      doc.fontSize(11);
    }
    doc
      .font("Helvetica-Bold")
      .text(`Total INR ${(order.totalPaise / 100).toFixed(2)}`);
    pdfFooter(doc);
  })
);
router.get(
  "/runs/:id/pdf",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "accounts",
    ]);
    if (!ctx) return;
    const kind = z.enum(["pick", "loading"]).parse(req.query.kind || "pick");
    const db = await requirePattiDb();
    const run = (
      await db
        .select()
        .from(pattiRuns)
        .where(
          and(
            eq(pattiRuns.id, req.params.id),
            eq(pattiRuns.distributorId, ctx.distributorId!)
          )
        )
        .limit(1)
    )[0];
    if (!run) {
      fail(res, 404, "NOT_FOUND", "Run not found.");
      return;
    }
    const stops = await db
      .select()
      .from(pattiRunStops)
      .where(
        and(
          eq(pattiRunStops.runId, run.id),
          eq(pattiRunStops.distributorId, ctx.distributorId!)
        )
      )
      .orderBy(pattiRunStops.sequence);
    const orders = await Promise.all(
      stops.map(s => orderDetail(ctx, s.orderId))
    );
    const doc = pdfStart(res, `${kind}-${run.id}`);
    doc
      .fontSize(16)
      .fillColor("#151815")
      .text(kind === "pick" ? "Pick list" : "Loading sheet")
      .fontSize(10)
      .text(`Run ${run.id} · ${String(run.deliveryDate).slice(0, 10)}`)
      .moveDown();
    if (kind === "pick") {
      const sums = new Map<
        string,
        { name: string; qty: number; unit: string }
      >();
      for (const order of orders) {
        for (const line of order?.lines || []) {
          if (!line.sku || line.quantity == null || line.status === "removed")
            continue;
          const key = `${line.skuId}-${line.unit}`;
          const old = sums.get(key);
          sums.set(key, {
            name: `${line.sku.name} ${line.sku.packSize || ""}`,
            qty: (old?.qty || 0) + line.quantity,
            unit: line.unit || "",
          });
        }
      }
      for (const item of sums.values())
        doc
          .fontSize(11)
          .text(`${item.qty} ${item.unit} · ${item.name}`)
          .moveDown(0.5);
    } else {
      doc.text("Reverse stop order for loading").moveDown();
      for (let i = orders.length - 1; i >= 0; i--) {
        const order = orders[i];
        doc
          .font("Helvetica-Bold")
          .fontSize(11)
          .text(`Stop ${i + 1}: ${order?.retailer?.shopName || "Shop"}`)
          .font("Helvetica");
        for (const line of order?.lines || [])
          doc
            .fontSize(10)
            .text(
              `${line.quantity ?? "?"} ${line.unit || ""} · ${line.sku?.name || line.mentionText}`
            );
        doc.moveDown();
      }
    }
    pdfFooter(doc);
  })
);
router.get(
  "/admin/stats",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["platform_admin"]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const distributors = await db.select().from(pattiDistributors);
    const rows = await Promise.all(
      distributors.map(async d => ({
        ...d,
        skuCount: Number(
          (
            await db
              .select({ n: sql<number>`count(*)` })
              .from(pattiSkus)
              .where(eq(pattiSkus.distributorId, d.id))
          )[0].n
        ),
        retailerCount: Number(
          (
            await db
              .select({ n: sql<number>`count(*)` })
              .from(pattiRetailers)
              .where(eq(pattiRetailers.distributorId, d.id))
          )[0].n
        ),
        orderCount: Number(
          (
            await db
              .select({ n: sql<number>`count(*)` })
              .from(pattiOrders)
              .where(eq(pattiOrders.distributorId, d.id))
          )[0].n
        ),
      }))
    );
    res.json({
      distributors: rows,
      users: await db
        .select({
          name: pattiUsers.name,
          email: pattiUsers.email,
          role: pattiUsers.role,
          distributorId: pattiUsers.distributorId,
        })
        .from(pattiUsers),
      counts: {
        orders: rows.reduce((s, r) => s + r.orderCount, 0),
        openReview: Number(
          (
            await db
              .select({ n: sql<number>`count(*)` })
              .from(pattiReviewItems)
              .where(eq(pattiReviewItems.status, "open"))
          )[0].n
        ),
        aliases: Number(
          (await db.select({ n: sql<number>`count(*)` }).from(pattiAliases))[0]
            .n
        ),
      },
      system: {
        queueMode:
          "Synchronous request pipeline; durable job queue not implemented",
        asr: "Manus built-in speech service",
        understanding: "Deterministic parser",
        whatsapp: "Simulator; live adapter off",
        tally: "Simulated; live bridge off",
      },
    });
  })
);
router.get(
  "/admin/dictionaries",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["platform_admin"]);
    if (!ctx) return;
    res.json({
      numbers: {
        ondu: 1,
        eradu: 2,
        mooru: 3,
        aidu: 5,
        hattu: 10,
        ek: 1,
        do: 2,
        teen: 3,
        paanch: 5,
        das: 10,
      },
      units: { peti: "case", kg: "kg", packet: "packet", litre: "litre" },
      editable: false,
    });
  })
);
export function registerExtensions(app: Express) {
  app.use("/api/v1", router);
}

router.get(
  "/retailers/:id",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
      "salesman",
      "accounts",
    ]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const retailer = (
      await db
        .select()
        .from(pattiRetailers)
        .where(
          and(
            eq(pattiRetailers.id, req.params.id),
            eq(pattiRetailers.distributorId, ctx.distributorId!)
          )
        )
        .limit(1)
    )[0];
    if (
      !retailer ||
      (ctx.user.role === "salesman" &&
        !["Beat 1", "Beat 2"].includes(retailer.beat || ""))
    ) {
      fail(res, 404, "NOT_FOUND", "Retailer not found.");
      return;
    }
    const orders = await db
      .select()
      .from(pattiOrders)
      .where(
        and(
          eq(pattiOrders.retailerId, retailer.id),
          eq(pattiOrders.distributorId, ctx.distributorId!)
        )
      )
      .orderBy(desc(pattiOrders.createdAt))
      .limit(100);
    const messages = await db
      .select()
      .from(pattiMessages)
      .where(
        and(
          eq(pattiMessages.retailerId, retailer.id),
          eq(pattiMessages.distributorId, ctx.distributorId!)
        )
      )
      .orderBy(pattiMessages.createdAt)
      .limit(100);
    res.json({ retailer, orders, messages });
  })
);

router.post("/orders/:id/action", (req, res, next) => {
  if (req.body?.action !== "request_confirmation") {
    next();
    return;
  }
  void endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner", "order_desk"]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const order = await orderDetail(ctx, req.params.id);
    if (!order) {
      fail(res, 404, "NOT_FOUND", "Order not found.");
      return;
    }
    if (
      !["understood", "awaiting_confirmation", "needs_review"].includes(
        order.status
      )
    ) {
      fail(
        res,
        409,
        "INVALID_TRANSITION",
        "Only draft orders can request confirmation."
      );
      return;
    }
    if (!order.retailer?.optedInAt || order.retailer.optedOutAt) {
      fail(
        res,
        409,
        "CONSENT_REQUIRED",
        "This shop has not opted in or has opted out. No message was sent."
      );
      return;
    }
    if (
      order.lines.some(
        l =>
          l.status !== "removed" &&
          (l.quantity == null || l.pricePaise == null || l.status !== "ok")
      )
    ) {
      fail(
        res,
        409,
        "REVIEW_REQUIRED",
        "Resolve uncertain items and quantities before requesting confirmation."
      );
      return;
    }
    const lines = order.lines
      .filter(l => l.status !== "removed")
      .map(
        l =>
          `${l.quantity} ${l.unit || ""} · ${l.sku?.name || l.mentionText} (${l.sku?.packSize || ""}) · INR ${(l.lineTotalPaise / 100).toFixed(2)}`
      )
      .join("\n");
    const lead =
      order.retailer.language === "kn"
        ? "ನಿಮ್ಮ ಪಟ್ಟಿಯನ್ನು ಪರಿಶೀಲಿಸಿ"
        : order.retailer.language === "hi"
          ? "अपना ऑर्डर जाँचें"
          : "Please check your order";
    const confirm =
      order.retailer.language === "kn"
        ? "ಹೌದು / ಬದಲಾವಣೆ / ರದ್ದು"
        : order.retailer.language === "hi"
          ? "हाँ / बदलाव / रद्द"
          : "Confirm / Change / Cancel";
    await db
      .insert(pattiMessages)
      .values({
        id: newId(),
        distributorId: ctx.distributorId!,
        retailerId: order.retailerId,
        direction: "outbound",
        kind: "text",
        body: `${lead}\n${lines}\nTotal INR ${(order.totalPaise / 100).toFixed(2)}\n${confirm}`,
        status: "sent",
      });
    await db
      .update(pattiOrders)
      .set({ status: "awaiting_confirmation" })
      .where(
        and(
          eq(pattiOrders.id, order.id),
          eq(pattiOrders.distributorId, ctx.distributorId!)
        )
      );
    await writeActivity(
      db,
      ctx,
      "order.request_confirmation",
      "order",
      order.id
    );
    res.json({ ok: true, status: "awaiting_confirmation" });
  })(req, res);
});
router.post(
  "/runs/:id/action",
  endpoint(async (req, res) => {
    const ctx = await auth(req, res, ["owner", "delivery_manager"]);
    if (!ctx) return;
    const input = z
      .object({
        action: z.enum([
          "load",
          "start",
          "deliver",
          "partly_deliver",
          "return",
        ]),
        stopId: z.string().optional(),
        reason: z.string().trim().max(500).optional(),
      })
      .parse(req.body);
    const db = await requirePattiDb();
    const run = (
      await db
        .select()
        .from(pattiRuns)
        .where(
          and(
            eq(pattiRuns.id, req.params.id),
            eq(pattiRuns.distributorId, ctx.distributorId!)
          )
        )
        .limit(1)
    )[0];
    if (!run) {
      fail(res, 404, "NOT_FOUND", "Run not found.");
      return;
    }
    if (input.action === "load" || input.action === "start") {
      const expected = input.action === "load" ? "planned" : "loaded";
      if (run.status !== expected) {
        fail(
          res,
          409,
          "INVALID_TRANSITION",
          `The run must be ${expected} first.`
        );
        return;
      }
      const stops = await db
        .select()
        .from(pattiRunStops)
        .where(
          and(
            eq(pattiRunStops.runId, run.id),
            eq(pattiRunStops.distributorId, ctx.distributorId!)
          )
        );
      if (!stops.length) {
        fail(res, 409, "EMPTY_RUN", "This run has no stops.");
        return;
      }
      await db
        .update(pattiRuns)
        .set({ status: input.action === "load" ? "loaded" : "in_progress" })
        .where(eq(pattiRuns.id, run.id));
      for (const stop of stops)
        await db
          .update(pattiOrders)
          .set({
            status: input.action === "load" ? "packed" : "out_for_delivery",
          })
          .where(
            and(
              eq(pattiOrders.id, stop.orderId),
              eq(pattiOrders.distributorId, ctx.distributorId!)
            )
          );
    } else {
      if (!input.stopId) {
        fail(res, 400, "STOP_REQUIRED", "Choose the stop to update.");
        return;
      }
      if (run.status !== "in_progress") {
        fail(
          res,
          409,
          "INVALID_TRANSITION",
          "Start the loaded run before recording deliveries."
        );
        return;
      }
      if (input.action !== "deliver" && !input.reason) {
        fail(
          res,
          400,
          "REASON_REQUIRED",
          "Enter a reason for partial delivery or return."
        );
        return;
      }
      const stop = (
        await db
          .select()
          .from(pattiRunStops)
          .where(
            and(
              eq(pattiRunStops.id, input.stopId),
              eq(pattiRunStops.runId, run.id),
              eq(pattiRunStops.distributorId, ctx.distributorId!)
            )
          )
          .limit(1)
      )[0];
      if (!stop) {
        fail(res, 404, "NOT_FOUND", "Stop not found.");
        return;
      }
      if (stop.status !== "pending") {
        fail(
          res,
          409,
          "STOP_COMPLETE",
          "This stop already has a recorded outcome."
        );
        return;
      }
      await db
        .update(pattiRunStops)
        .set({
          status:
            input.action === "deliver"
              ? "delivered"
              : input.action === "return"
                ? "returned"
                : "partly",
          reason: input.reason,
          deliveredAt: new Date(),
        })
        .where(eq(pattiRunStops.id, stop.id));
      await db
        .update(pattiOrders)
        .set({
          status:
            input.action === "deliver"
              ? "delivered"
              : input.action === "return"
                ? "confirmed"
                : "partly_delivered",
        })
        .where(
          and(
            eq(pattiOrders.id, stop.orderId),
            eq(pattiOrders.distributorId, ctx.distributorId!)
          )
        );
      const remaining = await db
        .select()
        .from(pattiRunStops)
        .where(
          and(
            eq(pattiRunStops.runId, run.id),
            eq(pattiRunStops.distributorId, ctx.distributorId!),
            eq(pattiRunStops.status, "pending")
          )
        );
      if (!remaining.length)
        await db
          .update(pattiRuns)
          .set({ status: "complete" })
          .where(eq(pattiRuns.id, run.id));
    }
    await writeActivity(db, ctx, `run.${input.action}`, "run", run.id, {
      stopId: input.stopId,
      reason: input.reason,
    });
    res.json({ ok: true });
  })
);
