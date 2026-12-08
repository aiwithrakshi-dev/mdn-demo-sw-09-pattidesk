/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  Router,
  type Express,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import {
  catalogCreateSchema,
  loginSchema,
  orderActionSchema,
  retailerCreateSchema,
  reviewResolveSchema,
  runActionSchema,
  runPlanSchema,
  settingsSchema,
  simulatorSendSchema,
  trySchema,
  type PattiRole,
} from "../../shared/patti";
import { parseOrderText, type ParsedLine } from "./parser";
import { storageGetSignedUrl } from "../storage";
import {
  addDays,
  authenticateRequest,
  can,
  clearSessionCookie,
  createSession,
  destroySession,
  ensurePattiReady,
  newId,
  requirePattiDb,
  setSessionCookie,
  today,
  writeActivity,
  loginUser,
  storeAudioAndTranscribe,
  pattiActivity,
  pattiAliases,
  pattiDistributors,
  pattiMessages,
  pattiOrderEvents,
  pattiOrderLines,
  pattiOrders,
  pattiPrices,
  pattiRetailers,
  pattiReviewItems,
  pattiRuns,
  pattiRunStops,
  pattiSettings,
  pattiSkus,
  pattiTallySync,
  pattiTranscripts,
  type PattiContext,
} from "./core";

const router = Router();
const tryHits = new Map<string, { count: number; resetAt: number }>();
function allowTry(req: Request): boolean {
  const key = req.ip || "unknown";
  const now = Date.now();
  const hit = tryHits.get(key);
  if (!hit || hit.resetAt <= now) {
    tryHits.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (hit.count >= 10) return false;
  hit.count += 1;
  return true;
}
function salesmanBeats(ctx: PattiContext): string[] {
  return (ctx.user.beatIds ?? []).map(beat =>
    beat.startsWith("beat-") ? `Beat ${beat.slice(5)}` : beat
  );
}
function beatScope(ctx: PattiContext, column: unknown): any {
  return ctx.user.role === "salesman"
    ? inArray(column as any, salesmanBeats(ctx))
    : sql`1=1`;
}
type Handler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;
const asyncRoute =
  (handler: Handler): Handler =>
  async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };
const jsonError = (
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown
) =>
  res
    .status(status)
    .json({
      error: { code, message, ...(details === undefined ? {} : { details }) },
    });
function body<T>(schema: z.ZodType<T>, value: unknown): T | null {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
async function context(
  req: Request,
  res: Response,
  roles?: PattiRole[]
): Promise<PattiContext | null> {
  const ctx = await authenticateRequest(req);
  if (!ctx) {
    jsonError(res, 401, "UNAUTHENTICATED", "Sign in is required");
    return null;
  }
  if (
    ctx.user.role === "platform_admin" ||
    (roles && !can(ctx.user.role, roles))
  ) {
    jsonError(
      res,
      403,
      "FORBIDDEN",
      "Use the platform admin endpoint for this account"
    );
    return null;
  }
  if (!ctx.distributorId) {
    jsonError(
      res,
      403,
      "TENANT_REQUIRED",
      "A distributor workspace is required"
    );
    return null;
  }
  return ctx;
}
function tenant(ctx: PattiContext): string {
  return ctx.distributorId ?? "demo-sri-manjunatha";
}
function userView(ctx: PattiContext) {
  return {
    name: ctx.user.name,
    email: ctx.user.email,
    role: ctx.user.role,
    distributorId: ctx.user.distributorId,
  };
}
function dateValue(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

async function publicSample(
  input = "eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit"
) {
  await ensurePattiReady();
  const db = await requirePattiDb();
  const distributor = (
    await db
      .select()
      .from(pattiDistributors)
      .where(eq(pattiDistributors.id, "demo-sri-manjunatha"))
      .limit(1)
  )[0];
  const retailer = (
    await db
      .select()
      .from(pattiRetailers)
      .where(eq(pattiRetailers.id, "retailer-001"))
      .limit(1)
  )[0];
  const parsed = await parseOrderText(db, distributor.id, retailer.id, input);
  const lines = parsed.lines.map(line => ({
    skuName: line.skuName,
    quantity: line.quantity,
    unit: line.unit,
    packSize: line.packSize,
    pricePaise: line.pricePaise,
    lineTotalPaise: line.lineTotalPaise,
    confidence: line.confidence,
    status: line.lineStatus,
  }));
  return {
    demo: true,
    disclaimer: "Demo data — no real WhatsApp message was sent.",
    distributor: {
      id: distributor.id,
      name: distributor.name,
      town: distributor.town,
    },
    retailer: {
      id: retailer.id,
      shopName: retailer.shopName,
      language: retailer.language,
    },
    input,
    transcript: input,
    mentions: parsed.mentions,
    order: {
      shopName: retailer.shopName,
      status: parsed.lines.some(line => line.lineStatus !== "ok")
        ? "needs_review"
        : "awaiting_confirmation",
      totalPaise: lines.reduce((total, line) => total + line.lineTotalPaise, 0),
      lines,
    },
  };
}

router.get(
  "/public/sample",
  asyncRoute(async (_req, res) => {
    res.json(await publicSample());
  })
);
router.get(
  "/simulator/fixtures",
  asyncRoute(async (_req, res) => {
    res.json({
      demo: true,
      fixtures: [
        {
          id: "kn-basic",
          file: "examples/voice-notes/kannada-sample.wav",
          mimeType: "audio/wav",
          transcript:
            "eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit",
          transcriptLabel:
            "Fixture transcript; generated voice asset is provided for deterministic demo use.",
        },
      ],
    });
  })
);
router.get(
  "/public/fixtures",
  asyncRoute(async (_req, res) => {
    res.json({
      demo: true,
      fixtures: [
        {
          id: "kn-basic",
          file: "examples/voice-notes/kannada-sample.wav",
          mimeType: "audio/wav",
          transcript:
            "eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit",
          transcriptLabel:
            "Fixture transcript; generated voice asset is provided for deterministic demo use.",
        },
      ],
    });
  })
);
router.post(
  "/try",
  asyncRoute(async (req, res) => {
    if (!allowTry(req)) {
      jsonError(res, 429, "RATE_LIMITED", "Try again in a minute");
      return;
    }
    const input = body(trySchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "text or audioBase64 is required");
      return;
    }
    let text = input.text ?? "";
    let transcriptSource = "typed";
    if (input.audioBase64) {
      const result = await storeAudioAndTranscribe(
        "demo-sri-manjunatha",
        newId(),
        input.audioBase64,
        input.audioMime ?? input.mimeType ?? "audio/webm"
      );
      text = result.text;
      transcriptSource = result.engine;
    }
    const sample = await publicSample(text);
    res.json({ ...sample, transcriptSource });
  })
);

router.post(
  "/auth/login",
  asyncRoute(async (req, res) => {
    const input = body(loginSchema, req.body);
    if (!input) {
      jsonError(
        res,
        400,
        "INVALID_INPUT",
        "Valid email and password are required"
      );
      return;
    }
    const result = await loginUser(input.email, input.password);
    if (!result.user || !result.token) {
      jsonError(
        res,
        401,
        "INVALID_CREDENTIALS",
        result.error ?? "Invalid email or password"
      );
      return;
    }
    setSessionCookie(res, result.token, 43200, req);
    const ctx = { user: result.user, distributorId: result.user.distributorId };
    res.json({ user: userView(ctx), session: { expiresInSeconds: 43200 } });
  })
);
router.get(
  "/auth/me",
  asyncRoute(async (req, res) => {
    const ctx = await authenticateRequest(req);
    if (!ctx) {
      res.json({ user: null });
      return;
    }
    const db = await requirePattiDb();
    const distributor = ctx.distributorId
      ? (
          await db
            .select({ name: pattiDistributors.name })
            .from(pattiDistributors)
            .where(eq(pattiDistributors.id, ctx.distributorId))
            .limit(1)
        )[0]
      : undefined;
    res.json({
      user: { ...userView(ctx), distributorName: distributor?.name ?? null },
    });
  })
);
router.post(
  "/auth/logout",
  asyncRoute(async (req, res) => {
    await destroySession(req);
    clearSessionCookie(res, req);
    res.json({ ok: true });
  })
);

router.get(
  "/dashboard",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const todayDate = new Date(`${today()}T00:00:00Z`);
    const [orders, review, retailers, confirmed] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)` })
        .from(pattiOrders)
        .where(
          and(
            eq(pattiOrders.distributorId, id),
            eq(pattiOrders.deliveryDate, todayDate)
          )
        ),
      db
        .select({ count: sql<number>`count(*)` })
        .from(pattiReviewItems)
        .where(
          and(
            eq(pattiReviewItems.distributorId, id),
            eq(pattiReviewItems.status, "open")
          )
        ),
      db
        .select({ count: sql<number>`count(*)` })
        .from(pattiRetailers)
        .where(
          and(
            eq(pattiRetailers.distributorId, id),
            beatScope(ctx, pattiRetailers.beat)
          )
        ),
      db
        .select({
          count: sql<number>`count(*)`,
          total: sql<number>`coalesce(sum(total_paise),0)`,
        })
        .from(pattiOrders)
        .where(
          and(
            eq(pattiOrders.distributorId, id),
            eq(pattiOrders.deliveryDate, todayDate),
            inArray(pattiOrders.status, [
              "confirmed",
              "packed",
              "out_for_delivery",
            ])
          )
        ),
    ]);
    res.json({
      distributorId: id,
      today: today(),
      kpis: {
        orders: Number(orders[0]?.count ?? 0),
        openReview: Number(review[0]?.count ?? 0),
        retailers: Number(retailers[0]?.count ?? 0),
        confirmedOrders: Number(confirmed[0]?.count ?? 0),
        confirmedValuePaise: Number(confirmed[0]?.total ?? 0),
      },
      statuses: await db
        .select({ status: pattiOrders.status, count: sql<number>`count(*)` })
        .from(pattiOrders)
        .where(
          and(
            eq(pattiOrders.distributorId, id),
            eq(pattiOrders.deliveryDate, todayDate)
          )
        )
        .groupBy(pattiOrders.status),
      demo: id.startsWith("demo-"),
    });
  })
);

router.get(
  "/orders",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit ?? 50)));
    const rows = await db
      .select({ order: pattiOrders, retailer: pattiRetailers })
      .from(pattiOrders)
      .innerJoin(pattiRetailers, eq(pattiOrders.retailerId, pattiRetailers.id))
      .where(
        and(
          eq(pattiOrders.distributorId, id),
          beatScope(ctx, pattiRetailers.beat)
        )
      )
      .orderBy(desc(pattiOrders.createdAt))
      .limit(limit);
    res.json({
      orders: rows.map(row => ({
        ...row.order,
        deliveryDate: dateValue(row.order.deliveryDate),
        createdAt: dateValue(row.order.createdAt),
        updatedAt: dateValue(row.order.updatedAt),
        retailer: {
          id: row.retailer.id,
          shopName: row.retailer.shopName,
          language: row.retailer.language,
          beat: row.retailer.beat,
        },
      })),
    });
  })
);
router.get(
  "/orders/:id",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const row = (
      await db
        .select({ order: pattiOrders, retailer: pattiRetailers })
        .from(pattiOrders)
        .innerJoin(
          pattiRetailers,
          eq(pattiOrders.retailerId, pattiRetailers.id)
        )
        .where(
          and(
            eq(pattiOrders.id, req.params.id),
            eq(pattiOrders.distributorId, id),
            beatScope(ctx, pattiRetailers.beat)
          )
        )
        .limit(1)
    )[0];
    if (!row) {
      jsonError(res, 404, "NOT_FOUND", "Order not found");
      return;
    }
    const [lines, events, messages] = await Promise.all([
      db
        .select()
        .from(pattiOrderLines)
        .where(
          and(
            eq(pattiOrderLines.orderId, row.order.id),
            eq(pattiOrderLines.distributorId, id)
          )
        )
        .orderBy(asc(pattiOrderLines.createdAt)),
      db
        .select()
        .from(pattiOrderEvents)
        .where(
          and(
            eq(pattiOrderEvents.orderId, row.order.id),
            eq(pattiOrderEvents.distributorId, id)
          )
        )
        .orderBy(desc(pattiOrderEvents.createdAt)),
      db
        .select()
        .from(pattiMessages)
        .where(
          and(
            eq(pattiMessages.retailerId, row.retailer.id),
            eq(pattiMessages.distributorId, id)
          )
        )
        .orderBy(desc(pattiMessages.createdAt))
        .limit(30),
    ]);
    res.json({
      order: {
        ...row.order,
        deliveryDate: dateValue(row.order.deliveryDate),
        createdAt: dateValue(row.order.createdAt),
        lines,
        events,
        retailer: row.retailer,
        messages: await Promise.all(
          messages.map(async message => ({
            ...message,
            audioUrl: message.mediaKey
              ? await storageGetSignedUrl(message.mediaKey, 300).catch(
                  () => null
                )
              : null,
          }))
        ),
      },
    });
  })
);
router.post(
  "/orders/:id/action",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, [
      "owner",
      "order_desk",
      "delivery_manager",
    ]);
    if (!ctx) return;
    const input = body(orderActionSchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "Invalid order action");
      return;
    }
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const order = (
      await db
        .select()
        .from(pattiOrders)
        .where(
          and(
            eq(pattiOrders.id, req.params.id),
            eq(pattiOrders.distributorId, id)
          )
        )
        .limit(1)
    )[0];
    if (!order) {
      jsonError(res, 404, "NOT_FOUND", "Order not found");
      return;
    }
    if (input.action === "confirm") {
      jsonError(
        res,
        409,
        "SHOP_CONFIRMATION_REQUIRED",
        "Only an explicit shop reply from the simulator can confirm this order"
      );
      return;
    }
    if (
      ["cancel", "edit"].includes(input.action) &&
      !can(ctx.user.role, ["owner", "order_desk"])
    ) {
      jsonError(
        res,
        403,
        "FORBIDDEN",
        "Delivery managers cannot cancel or edit orders"
      );
      return;
    }
    if (
      ["pack", "out_for_delivery", "deliver", "partly_deliver"].includes(
        input.action
      ) &&
      !can(ctx.user.role, ["owner", "delivery_manager"])
    ) {
      jsonError(
        res,
        403,
        "FORBIDDEN",
        "Only the owner or delivery manager can fulfil orders"
      );
      return;
    }
    const allowed: Record<string, string[]> = {
      cancel: ["understood", "awaiting_confirmation", "needs_review"],
      pack: ["confirmed"],
      out_for_delivery: ["packed"],
      deliver: ["out_for_delivery"],
      partly_deliver: ["out_for_delivery"],
      edit: ["understood", "awaiting_confirmation", "needs_review"],
      request_confirmation: [
        "understood",
        "awaiting_confirmation",
        "needs_review",
      ],
    };
    if (!allowed[input.action]?.includes(order.status)) {
      jsonError(
        res,
        409,
        "INVALID_TRANSITION",
        `Cannot ${input.action} an order in ${order.status}`
      );
      return;
    }
    if (input.action === "edit" && input.lines) {
      for (const edit of input.lines) {
        const line = (
          await db
            .select()
            .from(pattiOrderLines)
            .where(
              and(
                eq(pattiOrderLines.id, edit.lineId),
                eq(pattiOrderLines.orderId, order.id),
                eq(pattiOrderLines.distributorId, id)
              )
            )
            .limit(1)
        )[0];
        if (line)
          await db
            .update(pattiOrderLines)
            .set({
              quantity: edit.remove ? null : (edit.quantity ?? line.quantity),
              lineTotalPaise: edit.remove
                ? 0
                : (edit.quantity ?? line.quantity ?? 0) *
                  (line.pricePaise ?? 0),
              status: edit.remove ? "removed" : line.status,
            })
            .where(eq(pattiOrderLines.id, line.id));
      }
      const allLines = await db
        .select()
        .from(pattiOrderLines)
        .where(
          and(
            eq(pattiOrderLines.orderId, order.id),
            eq(pattiOrderLines.distributorId, id)
          )
        );
      const totalPaise = allLines.reduce(
        (sum, line) =>
          sum + (line.status === "removed" ? 0 : line.lineTotalPaise),
        0
      );
      await db
        .update(pattiOrders)
        .set({
          totalPaise,
          status: "awaiting_confirmation",
          confirmedAt: null,
          tallyStatus: "not_sent",
        })
        .where(eq(pattiOrders.id, order.id));
    } else {
      const nextStatus: Record<string, string> = {
        cancel: "cancelled",
        pack: "packed",
        out_for_delivery: "out_for_delivery",
        deliver: "delivered",
        partly_deliver: "partly_delivered",
      };
      await db
        .update(pattiOrders)
        .set({ status: nextStatus[input.action] as never })
        .where(eq(pattiOrders.id, order.id));
    }
    await db
      .insert(pattiOrderEvents)
      .values({
        id: newId(),
        distributorId: id,
        orderId: order.id,
        kind: input.action,
        actor: ctx.user.id,
        detail: {
          note: input.note ?? null,
          recordedAt: new Date().toISOString(),
        },
      });
    await writeActivity(db, ctx, `order.${input.action}`, "order", order.id, {
      note: input.note,
    });
    res.json({
      ok: true,
      orderId: order.id,
      status:
        input.action === "edit"
          ? "awaiting_confirmation"
          : input.action === "cancel"
            ? "cancelled"
            : input.action,
    });
  })
);

router.get(
  "/catalog",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const limit = Math.min(500, Math.max(1, Number(req.query.limit ?? 100)));
    const rows = await db
      .select()
      .from(pattiSkus)
      .where(eq(pattiSkus.distributorId, id))
      .orderBy(asc(pattiSkus.code))
      .limit(limit);
    const aliases = await db
      .select()
      .from(pattiAliases)
      .where(eq(pattiAliases.distributorId, id))
      .orderBy(asc(pattiAliases.text))
      .limit(1000);
    res.json({
      skus: rows,
      aliases,
      counts: { skus: rows.length, aliases: aliases.length },
    });
  })
);
router.post(
  "/catalog",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner", "order_desk"]);
    if (!ctx) return;
    const input = body(catalogCreateSchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "Invalid SKU payload");
      return;
    }
    const db = await requirePattiDb();
    const id = newId();
    await db
      .insert(pattiSkus)
      .values({
        id,
        distributorId: tenant(ctx),
        code: input.code,
        name: input.name,
        brand: input.brand,
        category: input.category,
        packSize: input.packSize,
        unit: input.unit,
        caseSize: input.caseSize ?? 1,
        mrpPaise: input.mrpPaise ?? 0,
        stockStatus: input.stockStatus ?? "in_stock",
      });
    await writeActivity(db, ctx, "catalog.create", "sku", id, {
      code: input.code,
    });
    res
      .status(201)
      .json({
        sku: (
          await db.select().from(pattiSkus).where(eq(pattiSkus.id, id)).limit(1)
        )[0],
      });
  })
);

router.get(
  "/retailers",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const db = await requirePattiDb();
    const rows = await db
      .select()
      .from(pattiRetailers)
      .where(
        and(
          eq(pattiRetailers.distributorId, tenant(ctx)),
          beatScope(ctx, pattiRetailers.beat)
        )
      )
      .orderBy(asc(pattiRetailers.shopName));
    res.json({ retailers: rows });
  })
);
router.post(
  "/retailers",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner", "order_desk"]);
    if (!ctx) return;
    const input = body(retailerCreateSchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "Invalid retailer payload");
      return;
    }
    const db = await requirePattiDb();
    const id = newId();
    await db
      .insert(pattiRetailers)
      .values({
        id,
        distributorId: tenant(ctx),
        shopName: input.shopName,
        ownerName: input.ownerName,
        phone: input.phone,
        language: input.language,
        beat: input.beat,
        tier: input.tier,
        creditLimitPaise: input.creditLimitPaise ?? 0,
        optedInAt: input.optedIn ? new Date() : null,
      });
    await writeActivity(db, ctx, "retailer.create", "retailer", id);
    res
      .status(201)
      .json({
        retailer: (
          await db
            .select()
            .from(pattiRetailers)
            .where(eq(pattiRetailers.id, id))
            .limit(1)
        )[0],
      });
  })
);

router.get(
  "/review",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner", "order_desk"]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const rows = await db
      .select({
        review: pattiReviewItems,
        line: pattiOrderLines,
        order: pattiOrders,
        retailer: pattiRetailers,
      })
      .from(pattiReviewItems)
      .innerJoin(
        pattiOrderLines,
        eq(pattiReviewItems.lineId, pattiOrderLines.id)
      )
      .innerJoin(pattiOrders, eq(pattiOrderLines.orderId, pattiOrders.id))
      .innerJoin(pattiRetailers, eq(pattiOrders.retailerId, pattiRetailers.id))
      .where(
        and(
          eq(pattiReviewItems.distributorId, tenant(ctx)),
          eq(pattiReviewItems.status, "open")
        )
      )
      .orderBy(asc(pattiReviewItems.createdAt));
    res.json({
      items: rows.map(row => ({
        ...row.review,
        line: row.line,
        order: { id: row.order.id, status: row.order.status },
        retailer: { id: row.retailer.id, shopName: row.retailer.shopName },
      })),
    });
  })
);
router.post(
  "/review/:id/resolve",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner", "order_desk"]);
    if (!ctx) return;
    const input = body(reviewResolveSchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "Invalid review resolution");
      return;
    }
    const db = await requirePattiDb();
    const item = (
      await db
        .select()
        .from(pattiReviewItems)
        .where(
          and(
            eq(pattiReviewItems.id, req.params.id),
            eq(pattiReviewItems.distributorId, tenant(ctx)),
            eq(pattiReviewItems.status, "open")
          )
        )
        .limit(1)
    )[0];
    if (!item) {
      jsonError(res, 404, "NOT_FOUND", "Review item not found");
      return;
    }
    const reviewOrderId = (await db.select({ orderId: pattiOrderLines.orderId }).from(pattiOrderLines).where(and(eq(pattiOrderLines.id, item.lineId), eq(pattiOrderLines.distributorId, tenant(ctx)))).limit(1))[0]?.orderId;
    if (!reviewOrderId) { jsonError(res, 404, "NOT_FOUND", "Review order not found"); return; }
    if (input.action === "not_product") {
      await db
        .update(pattiReviewItems)
        .set({ status: "not_product", resolvedBy: ctx.user.id })
        .where(eq(pattiReviewItems.id, item.id));
      await db
        .update(pattiOrderLines)
        .set({ status: "removed", skuId: null, lineTotalPaise: 0 })
        .where(eq(pattiOrderLines.id, item.lineId));
    } else if (input.skuId) {
      const sku = (
        await db
          .select()
          .from(pattiSkus)
          .where(
            and(
              eq(pattiSkus.id, input.skuId),
              eq(pattiSkus.distributorId, tenant(ctx))
            )
          )
          .limit(1)
      )[0];
      if (!sku) {
        jsonError(res, 404, "NOT_FOUND", "SKU not found in this tenant");
        return;
      }
      const line = (
        await db
          .select()
          .from(pattiOrderLines)
          .where(eq(pattiOrderLines.id, item.lineId))
          .limit(1)
      )[0];
      const parentOrder = line
        ? (
            await db
              .select()
              .from(pattiOrders)
              .where(
                and(
                  eq(pattiOrders.id, line.orderId),
                  eq(pattiOrders.distributorId, tenant(ctx))
                )
              )
              .limit(1)
          )[0]
        : undefined;
      const retailer = parentOrder
        ? (
            await db
              .select()
              .from(pattiRetailers)
              .where(
                and(
                  eq(pattiRetailers.id, parentOrder.retailerId),
                  eq(pattiRetailers.distributorId, tenant(ctx))
                )
              )
              .limit(1)
          )[0]
        : undefined;
      const price =
        (
          await db
            .select({ price: pattiPrices.pricePaise })
            .from(pattiPrices)
            .where(
              and(
                eq(pattiPrices.distributorId, tenant(ctx)),
                eq(pattiPrices.skuId, sku.id),
                eq(pattiPrices.tier, retailer?.tier ?? "A")
              )
            )
            .limit(1)
        )[0]?.price ?? null;
      await db
        .update(pattiOrderLines)
        .set({
          skuId: sku.id,
          pricePaise: price,
          lineTotalPaise: price != null && line?.quantity ? price * line.quantity * (line.unit === "case" ? sku.caseSize : 1) : 0,
          status: line?.quantity && price != null ? "ok" : "ask_shop",
          confidence: "high",
          method: "human_review",
        })
        .where(eq(pattiOrderLines.id, item.lineId));
      await db
        .update(pattiReviewItems)
        .set({
          status: "resolved",
          resolvedBy: ctx.user.id,
          chosenSkuId: sku.id,
          aliasApproved: input.action === "approve_alias" ? 1 : 0,
        })
        .where(eq(pattiReviewItems.id, item.id));
      const approvedAlias = input.aliasText ?? line?.mentionText;
      if (approvedAlias && input.action === "approve_alias")
        await db
          .insert(pattiAliases)
          .values({
            id: newId(),
            distributorId: tenant(ctx),
            skuId: sku.id,
            text: approvedAlias,
            normalised: approvedAlias.toLocaleLowerCase(),
            language: "en",
            source: "learned",
            status: "approved",
          });
    } else {
      jsonError(res, 400, "SKU_REQUIRED", "Choose a SKU or mark not a product");
      return;
    }
    const updatedLines = await db.select().from(pattiOrderLines).where(and(eq(pattiOrderLines.orderId, reviewOrderId), eq(pattiOrderLines.distributorId, tenant(ctx))));
    const activeLines = updatedLines.filter(line => line.status !== "removed");
    const allResolved = activeLines.length > 0 && activeLines.every(line => line.status === "ok" && line.quantity != null && line.pricePaise != null);
    await db.update(pattiOrders).set({
      totalPaise: activeLines.reduce((sum, line) => sum + line.lineTotalPaise, 0),
      status: allResolved ? "awaiting_confirmation" : "needs_review",
    }).where(and(eq(pattiOrders.id, reviewOrderId), eq(pattiOrders.distributorId, tenant(ctx))));
    await writeActivity(db, ctx, "review.resolve", "review", item.id, {
      action: input.action,
      skuId: input.skuId,
    });
    res.json({ ok: true, reviewId: item.id });
  })
);

router.get(
  "/runs",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const db = await requirePattiDb();
    const runs = await db
      .select()
      .from(pattiRuns)
      .where(eq(pattiRuns.distributorId, tenant(ctx)))
      .orderBy(desc(pattiRuns.deliveryDate), desc(pattiRuns.createdAt));
    const stops = runs.length
      ? await db
          .select()
          .from(pattiRunStops)
          .where(
            and(
              eq(pattiRunStops.distributorId, tenant(ctx)),
              inArray(
                pattiRunStops.runId,
                runs.map(run => run.id)
              )
            )
          )
      : [];
    res.json({
      runs: runs.map(run => ({
        ...run,
        deliveryDate: dateValue(run.deliveryDate),
        stops: stops.filter(stop => stop.runId === run.id),
      })),
    });
  })
);
router.post(
  "/runs/plan",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner", "delivery_manager"]);
    if (!ctx) return;
    const input = body(runPlanSchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "Invalid run plan");
      return;
    }
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const date = input.deliveryDate ?? addDays(1);
    const orders = await db
      .select()
      .from(pattiOrders)
      .where(
        and(
          eq(pattiOrders.distributorId, id),
          eq(pattiOrders.status, "confirmed"),
          isNull(pattiOrders.runId),
          eq(pattiOrders.deliveryDate, new Date(`${date}T00:00:00Z`))
        )
      )
      .orderBy(asc(pattiOrders.createdAt));
    const runId = newId();
    await db
      .insert(pattiRuns)
      .values({
        id: runId,
        distributorId: id,
        deliveryDate: new Date(`${date}T00:00:00Z`),
        vehicleId: input.vehicleId,
        status: "planned",
        driverName: "Demo driver",
      });
    if (orders.length)
      await db
        .insert(pattiRunStops)
        .values(
          orders.map((order, index) => ({
            id: newId(),
            distributorId: id,
            runId,
            orderId: order.id,
            sequence: index + 1,
            status: "pending" as const,
          }))
        );
    for (const order of orders)
      await db
        .update(pattiOrders)
        .set({ runId })
        .where(eq(pattiOrders.id, order.id));
    await writeActivity(db, ctx, "run.plan", "run", runId, {
      orderCount: orders.length,
      deliveryDate: date,
    });
    res
      .status(201)
      .json({ runId, deliveryDate: date, stopCount: orders.length });
  })
);
router.post(
  "/runs/:id/action",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner", "delivery_manager"]);
    if (!ctx) return;
    const input = body(runActionSchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "Invalid run action");
      return;
    }
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const run = (
      await db
        .select()
        .from(pattiRuns)
        .where(
          and(eq(pattiRuns.id, req.params.id), eq(pattiRuns.distributorId, id))
        )
        .limit(1)
    )[0];
    if (!run) {
      jsonError(res, 404, "NOT_FOUND", "Run not found");
      return;
    }
    const runStatus: Record<string, string> = {
      load: "loaded",
      start: "in_progress",
      deliver: "complete",
    };
    if (runStatus[input.action])
      await db
        .update(pattiRuns)
        .set({ status: runStatus[input.action] as never })
        .where(eq(pattiRuns.id, run.id));
    if (input.stopId) {
      const stop = (
        await db
          .select()
          .from(pattiRunStops)
          .where(
            and(
              eq(pattiRunStops.id, input.stopId),
              eq(pattiRunStops.runId, run.id),
              eq(pattiRunStops.distributorId, id)
            )
          )
          .limit(1)
      )[0];
      if (!stop) {
        jsonError(res, 404, "NOT_FOUND", "Run stop not found");
        return;
      }
      const stopStatus =
        input.action === "deliver"
          ? "delivered"
          : input.action === "partly_deliver"
            ? "partly"
            : input.action === "return"
              ? "returned"
              : stop.status;
      await db
        .update(pattiRunStops)
        .set({
          status: stopStatus,
          reason: input.reason,
          deliveredAt: stopStatus === "delivered" ? new Date() : null,
        })
        .where(eq(pattiRunStops.id, stop.id));
      await db
        .update(pattiOrders)
        .set({
          status:
            stopStatus === "delivered"
              ? "delivered"
              : stopStatus === "partly"
                ? "partly_delivered"
                : "confirmed",
        })
        .where(eq(pattiOrders.id, stop.orderId));
    }
    await writeActivity(db, ctx, `run.${input.action}`, "run", run.id, {
      stopId: input.stopId,
    });
    res.json({ ok: true, runId: run.id });
  })
);

router.get(
  "/tally",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, [
      "owner",
      "accounts",
      "delivery_manager",
    ]);
    if (!ctx) return;
    const db = await requirePattiDb();
    res.json({
      syncs: await db
        .select()
        .from(pattiTallySync)
        .where(eq(pattiTallySync.distributorId, tenant(ctx)))
        .orderBy(desc(pattiTallySync.createdAt)),
      mode: "simulated",
      liveBridge: false,
    });
  })
);
router.post(
  "/tally/:id/retry",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner", "accounts"]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const row = (
      await db
        .select()
        .from(pattiTallySync)
        .where(
          and(
            eq(pattiTallySync.id, req.params.id),
            eq(pattiTallySync.distributorId, tenant(ctx))
          )
        )
        .limit(1)
    )[0];
    if (!row) {
      jsonError(res, 404, "NOT_FOUND", "Tally sync not found");
      return;
    }
    await db
      .update(pattiTallySync)
      .set({
        status: "synced",
        attempts: row.attempts + 1,
        responseSummary: "Simulated Tally bridge accepted the sales order",
      })
      .where(eq(pattiTallySync.id, row.id));
    res.json({ ok: true, status: "synced" });
  })
);

router.get(
  "/reports",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, [
      "owner",
      "accounts",
      "delivery_manager",
      "salesman",
    ]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const id = tenant(ctx);
    const byStatus = await db
      .select({
        status: pattiOrders.status,
        orders: sql<number>`count(*)`,
        valuePaise: sql<number>`coalesce(sum(total_paise),0)`,
      })
      .from(pattiOrders)
      .where(eq(pattiOrders.distributorId, id))
      .groupBy(pattiOrders.status);
    const bySource = await db
      .select({ source: pattiOrders.source, orders: sql<number>`count(*)` })
      .from(pattiOrders)
      .where(eq(pattiOrders.distributorId, id))
      .groupBy(pattiOrders.source);
    res.json({
      range: { from: addDays(-60), to: today() },
      byStatus,
      bySource,
      notes: [
        "Values are integer paise from the tenant price list",
        "Demo data is dated relative to today",
      ],
    });
  })
);
router.get(
  "/activity",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const db = await requirePattiDb();
    res.json({
      activity: await db
        .select()
        .from(pattiActivity)
        .where(eq(pattiActivity.distributorId, tenant(ctx)))
        .orderBy(desc(pattiActivity.createdAt))
        .limit(100),
    });
  })
);
router.get(
  "/settings",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner"]);
    if (!ctx) return;
    const db = await requirePattiDb();
    const rows = await db
      .select()
      .from(pattiSettings)
      .where(eq(pattiSettings.distributorId, tenant(ctx)));
    res.json({
      settings: Object.fromEntries(rows.map(row => [row.key, row.value])),
      plan: "Demo plan, no billing",
    });
  })
);
router.post(
  "/settings",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res, ["owner"]);
    if (!ctx) return;
    const input = body(settingsSchema, req.body);
    if (!input) {
      jsonError(res, 400, "INVALID_INPUT", "Settings must be an object");
      return;
    }
    const db = await requirePattiDb();
    for (const [key, value] of Object.entries(input)) {
      const existing = await db
        .select({ id: pattiSettings.id })
        .from(pattiSettings)
        .where(
          and(
            eq(pattiSettings.distributorId, tenant(ctx)),
            eq(pattiSettings.key, key)
          )
        )
        .limit(1);
      if (existing[0])
        await db
          .update(pattiSettings)
          .set({ value })
          .where(eq(pattiSettings.id, existing[0].id));
      else
        await db
          .insert(pattiSettings)
          .values({ id: newId(), distributorId: tenant(ctx), key, value });
    }
    await writeActivity(
      db,
      ctx,
      "settings.update",
      "settings",
      tenant(ctx),
      input
    );
    res.json({ settings: input });
  })
);

router.get(
  "/simulator/messages",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const retailerId =
      typeof req.query.retailerId === "string" ? req.query.retailerId : "";
    if (!retailerId) {
      jsonError(res, 400, "INVALID_INPUT", "retailerId is required");
      return;
    }
    const db = await requirePattiDb();
    const retailer = (
      await db
        .select()
        .from(pattiRetailers)
        .where(
          and(
            eq(pattiRetailers.id, retailerId),
            eq(pattiRetailers.distributorId, tenant(ctx)),
            beatScope(ctx, pattiRetailers.beat)
          )
        )
        .limit(1)
    )[0];
    if (!retailer) {
      jsonError(res, 404, "NOT_FOUND", "Retailer not found");
      return;
    }
    res.json({
      simulator: true,
      retailer,
      messages: await db
        .select()
        .from(pattiMessages)
        .where(
          and(
            eq(pattiMessages.distributorId, tenant(ctx)),
            eq(pattiMessages.retailerId, retailerId)
          )
        )
        .orderBy(asc(pattiMessages.createdAt)),
    });
  })
);
router.post(
  "/simulator/send",
  asyncRoute(async (req, res) => {
    const ctx = await context(req, res);
    if (!ctx) return;
    const input = body(simulatorSendSchema, req.body);
    if (!input) {
      jsonError(
        res,
        400,
        "INVALID_INPUT",
        "retailerId and text, fixture, or audioBase64 are required"
      );
      return;
    }
    const db = await requirePattiDb();
    const distributorId = tenant(ctx);
    const retailer = (
      await db
        .select()
        .from(pattiRetailers)
        .where(
          and(
            eq(pattiRetailers.id, input.retailerId),
            eq(pattiRetailers.distributorId, distributorId),
            beatScope(ctx, pattiRetailers.beat)
          )
        )
        .limit(1)
    )[0];
    if (!retailer) {
      jsonError(
        res,
        404,
        "NOT_FOUND",
        "Retailer not found in this tenant or beat"
      );
      return;
    }
    let text = input.text ?? "";
    let mediaKey: string | undefined;
    let transcriptSource = "typed";
    if (
      input.text &&
      /^(stop|unsubscribe|रुकिए|ಬೇಡ)$/i.test(input.text.trim())
    ) {
      await db
        .insert(pattiMessages)
        .values({
          id: newId(),
          distributorId,
          retailerId: retailer.id,
          direction: "inbound",
          kind: "text",
          body: input.text,
          status: "received",
          transcriptSource: "typed",
        });
      await db
        .update(pattiRetailers)
        .set({ optedOutAt: new Date() })
        .where(eq(pattiRetailers.id, retailer.id));
      res.json({
        simulator: true,
        optedOut: true,
        status: "opted_out",
        message: "Opted out. No further outbound messages will be sent.",
      });
      return;
    }
    if (retailer.optedOutAt) {
      await db
        .insert(pattiMessages)
        .values({
          id: newId(),
          distributorId,
          retailerId: retailer.id,
          direction: "inbound",
          kind: "text",
          body: input.text ?? input.fixture ?? "",
          status: "received",
          transcriptSource: "opted-out",
        });
      res.json({
        simulator: true,
        optedOut: true,
        status: "received",
        message: "This shop has opted out; no outbound message was sent.",
      });
      return;
    }
    if (input.fixture) {
      const fixtures: Record<string, string> = {
        "kn-basic": "eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit",
        "hi-basic": "do case Surya Gold ek litre, paanch kg cheeni, ek case Nandi biscuit",
        "en-basic": "2 case Surya Gold 1 litre, 5 kg sugar, 1 case Nandi biscuit",
        "missing-quantity": "Surya Gold 1 litre",
      };
      text = fixtures[input.fixture] ?? input.fixture;
      transcriptSource = "fixture-transcript";
    }
    if (input.audioBase64) {
      const messageId = newId();
      const result = await storeAudioAndTranscribe(
        distributorId,
        messageId,
        input.audioBase64,
        input.audioMime ?? "audio/webm",
        retailer.language
      );
      text = result.text;
      mediaKey = result.mediaKey;
      transcriptSource = result.engine;
      await db
        .insert(pattiTranscripts)
        .values({
          id: newId(),
          distributorId,
          messageId,
          engine: result.engine,
          language: result.language,
          text: result.text,
          words: result.words ?? [],
          confidence: null,
        });
      await db
        .insert(pattiMessages)
        .values({
          id: messageId,
          distributorId,
          retailerId: retailer.id,
          direction: "inbound",
          kind: "audio",
          body: text,
          mediaKey,
          mediaMime: input.audioMime ?? "audio/webm",
          status: "received",
          transcriptSource,
        });
      if (!retailer.optedOutAt)
        await db
          .insert(pattiMessages)
          .values({
            id: newId(),
            distributorId,
            retailerId: retailer.id,
            direction: "outbound",
            kind: "text",
            body: "Audio received and transcribed by the configured speech service.",
            status: "sent",
          });
    } else {
      await db
        .insert(pattiMessages)
        .values({
          id: newId(),
          distributorId,
          retailerId: retailer.id,
          direction: "inbound",
          kind: input.fixture ? "audio" : "text",
          body: text,
          status: "received",
          transcriptSource,
        });
    }
    const parsed = await parseOrderText(db, distributorId, retailer.id, text);
    if (parsed.intent === "confirm") {
      const pending = (
        await db
          .select()
          .from(pattiOrders)
          .where(
            and(
              eq(pattiOrders.distributorId, distributorId),
              eq(pattiOrders.retailerId, retailer.id),
              eq(pattiOrders.status, "awaiting_confirmation")
            )
          )
          .orderBy(desc(pattiOrders.createdAt))
          .limit(1)
      )[0];
      if (!pending) {
        jsonError(
          res,
          409,
          "NO_PENDING_ORDER",
          "There is no order waiting for confirmation"
        );
        return;
      }
      await db
        .update(pattiOrders)
        .set({
          status: "confirmed",
          confirmedAt: new Date(),
          tallyStatus: "queued",
        })
        .where(eq(pattiOrders.id, pending.id));
      await db
        .insert(pattiOrderEvents)
        .values({
          id: newId(),
          distributorId,
          orderId: pending.id,
          kind: "shop_confirmed",
          actor: undefined,
          detail: { message: text, source: "simulator" },
        });
      await db
        .insert(pattiTallySync)
        .values({
          id: newId(),
          distributorId,
          orderId: pending.id,
          status: "queued",
          attempts: 0,
          responseSummary: "Queued for simulated Tally sync",
        })
        .onDuplicateKeyUpdate({ set: { status: "queued" } });
      if (!retailer.optedOutAt)
        await db
          .insert(pattiMessages)
          .values({
            id: newId(),
            distributorId,
            retailerId: retailer.id,
            direction: "outbound",
            kind: "button",
            body: "Confirmed. Your order is queued for delivery.",
            status: "sent",
          });
      res.json({
        simulator: true,
        intent: parsed.intent,
        transcript: text,
        confirmedOrderId: pending.id,
        status: "confirmed",
      });
      return;
    }
    if (parsed.intent === "cancel") {
      const pending = (
        await db
          .select()
          .from(pattiOrders)
          .where(
            and(
              eq(pattiOrders.distributorId, distributorId),
              eq(pattiOrders.retailerId, retailer.id),
              inArray(pattiOrders.status, [
                "awaiting_confirmation",
                "needs_review",
              ])
            )
          )
          .orderBy(desc(pattiOrders.createdAt))
          .limit(1)
      )[0];
      if (pending)
        await db
          .update(pattiOrders)
          .set({ status: "cancelled" })
          .where(eq(pattiOrders.id, pending.id));
      res.json({
        simulator: true,
        intent: parsed.intent,
        transcript: text,
        status: "cancelled",
      });
      return;
    }
    if (parsed.lines.length === 0) {
      res.json({
        simulator: true,
        intent: parsed.intent,
        transcript: text,
        status: "received",
        mentions: parsed.mentions,
      });
      return;
    }
    const orderId = newId();
    const needsReview = parsed.lines.some(line => line.lineStatus !== "ok");
    await db
      .insert(pattiOrders)
      .values({
        id: orderId,
        distributorId,
        retailerId: retailer.id,
        status: needsReview ? "needs_review" : "awaiting_confirmation",
        source: input.audioBase64 || input.fixture ? "voice" : "text",
        placedBy: ctx.user.id,
        deliveryDate: new Date(`${addDays(1)}T00:00:00Z`),
        totalPaise: parsed.lines.reduce(
          (sum, line) => sum + line.lineTotalPaise,
          0
        ),
      });
    for (const line of parsed.lines) {
      const lineId = newId();
      await db
        .insert(pattiOrderLines)
        .values({
          id: lineId,
          distributorId,
          orderId,
          skuId: line.skuId,
          mentionText: line.mentionText,
          quantity: line.quantity,
          unit: line.unit,
          pricePaise: line.pricePaise,
          lineTotalPaise: line.lineTotalPaise,
          confidence: line.confidence,
          method: line.method,
          status: line.lineStatus,
          candidates: line.candidates,
        });
      if (line.lineStatus === "review" || line.lineStatus === "ask_shop")
        await db
          .insert(pattiReviewItems)
          .values({ id: newId(), distributorId, lineId, status: "open" });
    }
    await db
      .insert(pattiOrderEvents)
      .values({
        id: newId(),
        distributorId,
        orderId,
        kind: "understood",
        actor: ctx.user.id,
        detail: { transcript: text, transcriptSource },
      });
    if (!retailer.optedOutAt)
      await db
        .insert(pattiMessages)
        .values({
          id: newId(),
          distributorId,
          retailerId: retailer.id,
          direction: "outbound",
          kind: needsReview ? "text" : "template",
          body: needsReview
            ? "We need one more detail before preparing your list. Please reply with the quantity or product choice."
            : `Please confirm your order total ₹${(parsed.lines.reduce((sum, line) => sum + line.lineTotalPaise, 0) / 100).toFixed(2)}. Reply haudu / yes to confirm.`,
          status: "sent",
        });
    await writeActivity(db, ctx, "simulator.inbound", "order", orderId, {
      source: transcriptSource,
    });
    res
      .status(201)
      .json({
        simulator: true,
        demo: true,
        orderId,
        intent: parsed.intent,
        transcript: text,
        transcriptSource,
        status: needsReview ? "needs_review" : "awaiting_confirmation",
        lines: parsed.lines,
      });
  })
);

export function registerPatti(app: Express): void {
  app.use("/api/v1", router);
  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error("[Patti] request failed", error);
      if (res.headersSent) return;
      res
        .status(500)
        .json({
          error: { code: "INTERNAL_ERROR", message: "Unexpected server error" },
        });
    }
  );
}
