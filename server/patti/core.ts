/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  createHash,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import bcrypt from "bcryptjs";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { Request, Response } from "express";
import { getDb } from "../db";
import { storagePutPrivate } from "../storage";
import { transcribeAudio } from "../_core/voiceTranscription";
import {
  pattiAliases,
  pattiActivity,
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
  pattiSeedState,
  pattiSessions,
  pattiSettings,
  pattiSkus,
  pattiTallySync,
  pattiTranscripts,
  pattiUsers,
} from "../../drizzle/patti-schema";
import type { PattiRole } from "../../shared/patti";
import { normalisePattiText } from "../../shared/patti";

export type PattiDb = NonNullable<Awaited<ReturnType<typeof getDb>>>;
export type PattiUser = typeof pattiUsers.$inferSelect;
export type PattiContext = { user: PattiUser; distributorId: string | null };

const SEED_VERSION = 2;
let readyPromise: Promise<void> | null = null;

const migrationStatements = [
  "CREATE TABLE IF NOT EXISTS patti_schema_migrations (version INT NOT NULL PRIMARY KEY, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS patti_distributors (id VARCHAR(36) NOT NULL PRIMARY KEY,name VARCHAR(180) NOT NULL,town VARCHAR(100) NOT NULL,whatsapp_number VARCHAR(32),default_language VARCHAR(8) NOT NULL DEFAULT 'en',settings JSON,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS patti_users (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36),email VARCHAR(320) NOT NULL,name VARCHAR(160) NOT NULL,password_hash VARCHAR(220) NOT NULL,role ENUM('platform_admin','owner','order_desk','delivery_manager','salesman','accounts') NOT NULL,beat_ids JSON,failed_attempts INT NOT NULL DEFAULT 0,locked_until TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,UNIQUE KEY patti_users_email_uq(email),KEY patti_users_tenant_idx(distributor_id))",
  "CREATE TABLE IF NOT EXISTS patti_sessions (id VARCHAR(36) NOT NULL PRIMARY KEY,user_id VARCHAR(36) NOT NULL,token_hash VARCHAR(64) NOT NULL,expires_at TIMESTAMP NOT NULL,last_seen_at TIMESTAMP NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE KEY patti_sessions_token_uq(token_hash),KEY patti_sessions_user_idx(user_id))",
  "CREATE TABLE IF NOT EXISTS patti_seed_state (id VARCHAR(80) NOT NULL PRIMARY KEY,version INT NOT NULL,completed_at TIMESTAMP NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS patti_skus (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,code VARCHAR(64) NOT NULL,name VARCHAR(180) NOT NULL,brand VARCHAR(120),category VARCHAR(120),pack_size VARCHAR(80),unit VARCHAR(30),case_size INT NOT NULL DEFAULT 1,mrp_paise INT NOT NULL DEFAULT 0,weight_g INT,active INT NOT NULL DEFAULT 1,stock_status ENUM('in_stock','low_stock','out_of_stock') NOT NULL DEFAULT 'in_stock',substitute_sku_id VARCHAR(36),created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_skus_tenant_idx(distributor_id),UNIQUE KEY patti_skus_code_uq(distributor_id,code))",
  "CREATE TABLE IF NOT EXISTS patti_aliases (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,sku_id VARCHAR(36) NOT NULL,text VARCHAR(180) NOT NULL,language VARCHAR(8) NOT NULL,normalised VARCHAR(180) NOT NULL,source ENUM('seed','manual','learned') NOT NULL DEFAULT 'seed',status ENUM('approved','pending') NOT NULL DEFAULT 'approved',uses INT NOT NULL DEFAULT 0,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_aliases_tenant_idx(distributor_id),KEY patti_aliases_norm_idx(distributor_id,normalised))",
  "CREATE TABLE IF NOT EXISTS patti_prices (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,sku_id VARCHAR(36) NOT NULL,tier ENUM('A','B','C') NOT NULL,price_paise INT NOT NULL,min_qty INT NOT NULL DEFAULT 1,case_only INT NOT NULL DEFAULT 0,valid_from DATE NOT NULL,valid_to DATE NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,UNIQUE KEY patti_prices_uq(distributor_id,sku_id,tier))",
  "CREATE TABLE IF NOT EXISTS patti_retailers (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,shop_name VARCHAR(180) NOT NULL,owner_name VARCHAR(160),phone VARCHAR(32) NOT NULL,language VARCHAR(8) NOT NULL DEFAULT 'en',beat VARCHAR(80),tier ENUM('A','B','C') NOT NULL DEFAULT 'A',credit_limit_paise INT NOT NULL DEFAULT 0,outstanding_paise INT NOT NULL DEFAULT 0,opted_in_at TIMESTAMP NULL,opted_out_at TIMESTAMP NULL,notes TEXT,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_retailers_tenant_idx(distributor_id),UNIQUE KEY patti_retailers_phone_uq(distributor_id,phone))",
  "CREATE TABLE IF NOT EXISTS patti_messages (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,retailer_id VARCHAR(36) NOT NULL,direction ENUM('inbound','outbound') NOT NULL,kind ENUM('text','audio','button','list','template') NOT NULL,body TEXT NOT NULL,media_key VARCHAR(300),media_mime VARCHAR(80),duration_s INT,status ENUM('received','sent','delivered','read','failed') NOT NULL DEFAULT 'received',transcript_source VARCHAR(40),created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,KEY patti_messages_tenant_idx(distributor_id),KEY patti_messages_retailer_idx(retailer_id))",
  "CREATE TABLE IF NOT EXISTS patti_transcripts (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,message_id VARCHAR(36) NOT NULL,engine VARCHAR(80) NOT NULL,language VARCHAR(16),text TEXT NOT NULL,words JSON,confidence INT,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE KEY patti_transcripts_message_uq(message_id))",
  "CREATE TABLE IF NOT EXISTS patti_orders (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,retailer_id VARCHAR(36) NOT NULL,status ENUM('understood','awaiting_confirmation','confirmed','packed','out_for_delivery','delivered','needs_review','cancelled','partly_delivered') NOT NULL,source ENUM('voice','text','salesman','repeat') NOT NULL,placed_by VARCHAR(36),delivery_date DATE NOT NULL,total_paise INT NOT NULL DEFAULT 0,confirmed_at TIMESTAMP NULL,cut_off_at TIMESTAMP NULL,run_id VARCHAR(36),tally_status ENUM('not_sent','queued','synced','failed') NOT NULL DEFAULT 'not_sent',created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_orders_tenant_idx(distributor_id),KEY patti_orders_retailer_idx(retailer_id),KEY patti_orders_status_idx(distributor_id,status))",
  "CREATE TABLE IF NOT EXISTS patti_order_lines (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,order_id VARCHAR(36) NOT NULL,sku_id VARCHAR(36),mention_text VARCHAR(300) NOT NULL,quantity INT NULL,unit VARCHAR(30),price_paise INT NULL,line_total_paise INT NOT NULL DEFAULT 0,confidence ENUM('high','medium','low') NOT NULL,method VARCHAR(40) NOT NULL,status ENUM('ok','ask_shop','review','out_of_stock','substituted','removed') NOT NULL,candidates JSON,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_order_lines_order_idx(order_id),KEY patti_order_lines_tenant_idx(distributor_id))",
  "CREATE TABLE IF NOT EXISTS patti_order_events (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,order_id VARCHAR(36) NOT NULL,kind VARCHAR(60) NOT NULL,actor VARCHAR(36),detail JSON,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,KEY patti_order_events_order_idx(order_id))",
  "CREATE TABLE IF NOT EXISTS patti_review_items (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,line_id VARCHAR(36) NOT NULL,status ENUM('open','resolved','not_product') NOT NULL DEFAULT 'open',resolved_by VARCHAR(36),chosen_sku_id VARCHAR(36),alias_approved INT NOT NULL DEFAULT 0,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_review_items_tenant_idx(distributor_id),KEY patti_review_items_status_idx(distributor_id,status))",
  "CREATE TABLE IF NOT EXISTS patti_runs (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,delivery_date DATE NOT NULL,vehicle_id VARCHAR(36),status ENUM('planned','loaded','in_progress','complete') NOT NULL DEFAULT 'planned',driver_name VARCHAR(160),created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_runs_tenant_idx(distributor_id),KEY patti_runs_date_idx(distributor_id,delivery_date))",
  "CREATE TABLE IF NOT EXISTS patti_run_stops (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,run_id VARCHAR(36) NOT NULL,order_id VARCHAR(36) NOT NULL,sequence INT NOT NULL,status ENUM('pending','delivered','partly','returned') NOT NULL DEFAULT 'pending',reason VARCHAR(500),delivered_at TIMESTAMP NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_run_stops_run_idx(run_id))",
  "CREATE TABLE IF NOT EXISTS patti_tally_sync (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,order_id VARCHAR(36) NOT NULL,voucher_type VARCHAR(40) NOT NULL DEFAULT 'Sales Order',status ENUM('queued','synced','failed') NOT NULL,attempts INT NOT NULL DEFAULT 0,response_summary VARCHAR(500),created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY patti_tally_tenant_idx(distributor_id),UNIQUE KEY patti_tally_order_uq(order_id))",
  "CREATE TABLE IF NOT EXISTS patti_settings (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,`key` VARCHAR(80) NOT NULL,`value` JSON NOT NULL,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,UNIQUE KEY patti_settings_key_uq(distributor_id,`key`))",
  "CREATE TABLE IF NOT EXISTS patti_activity (id VARCHAR(36) NOT NULL PRIMARY KEY,distributor_id VARCHAR(36) NOT NULL,actor_id VARCHAR(36),action VARCHAR(120) NOT NULL,entity_type VARCHAR(60),entity_id VARCHAR(36),detail JSON,created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,KEY patti_activity_tenant_idx(distributor_id),KEY patti_activity_created_idx(distributor_id,created_at))",
];

export function newId(): string {
  return randomUUID();
}
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}
export function verifyPassword(password: string, stored: string): boolean {
  if (stored.startsWith("$2")) return bcrypt.compareSync(password, stored);
  const [prefix, salt, expected] = stored.split("$");
  if (prefix !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64).toString("hex");
  return (
    actual.length === expected.length &&
    timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
  );
}
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
export function addDays(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function parseCookie(req: Request, name: string): string | null {
  const raw = req.headers.cookie ?? "";
  const hit = raw
    .split(";")
    .map(v => v.trim())
    .find(v => v.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}
export function setSessionCookie(
  res: Response,
  token: string,
  maxAgeSeconds = 43200,
  req?: Request
): void {
  const forwarded = req?.headers["x-forwarded-proto"];
  const publicHttps =
    forwarded === "https" ||
    (Array.isArray(forwarded)
      ? forwarded.includes("https")
      : typeof forwarded === "string" &&
        forwarded.split(",")[0]?.trim() === "https");
  const sameSite = publicHttps ? "None" : "Lax";
  res.setHeader(
    "Set-Cookie",
    `pt_session=${encodeURIComponent(token)}; Max-Age=${maxAgeSeconds}; Path=/; HttpOnly; SameSite=${sameSite}${publicHttps ? "; Secure" : ""}`
  );
}
export function clearSessionCookie(res: Response, req?: Request): void {
  const forwarded = req?.headers["x-forwarded-proto"];
  const publicHttps =
    forwarded === "https" ||
    (Array.isArray(forwarded)
      ? forwarded.includes("https")
      : typeof forwarded === "string" &&
        forwarded.split(",")[0]?.trim() === "https");
  res.setHeader(
    "Set-Cookie",
    `pt_session=; Max-Age=0; Path=/; HttpOnly; SameSite=${publicHttps ? "None" : "Lax"}${publicHttps ? "; Secure" : ""}`
  );
}

export async function requirePattiDb(): Promise<PattiDb> {
  const db = await getDb();
  if (!db) throw new Error("Database is not configured");
  return db;
}

export async function ensurePattiReady(): Promise<void> {
  if (!readyPromise)
    readyPromise = (async () => {
      const db = await requirePattiDb();
      for (const statement of migrationStatements)
        await db.execute(sql.raw(statement));
      const rows = await db
        .select()
        .from(pattiSeedState)
        .where(eq(pattiSeedState.id, "demo-v1"))
        .limit(1);
      if (!rows[0] || rows[0].version < SEED_VERSION) await seedDemo(db);
      else await seedSettings(db, "demo-sri-manjunatha");
    })().catch(error => {
      readyPromise = null;
      throw error;
    });
  return readyPromise;
}

function chunk<T>(values: T[], size = 100): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < values.length; i += size)
    out.push(values.slice(i, i + size));
  return out;
}
function isoDate(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

async function seedDemo(db: PattiDb): Promise<void> {
  const demo = "demo-sri-manjunatha";
  const mysuru = "demo-mysuru-fresh";
  const existing = await db
    .select({ id: pattiDistributors.id })
    .from(pattiDistributors)
    .where(inArray(pattiDistributors.id, [demo, mysuru]));
  if (existing.length === 0)
    await db.insert(pattiDistributors).values([
      {
        id: demo,
        name: "Sri Manjunatha Agencies",
        town: "Hubballi",
        whatsappNumber: "+918000000001",
        defaultLanguage: "kn",
        settings: { demo: true },
      },
      {
        id: mysuru,
        name: "Mysuru Fresh Foods",
        town: "Mysuru",
        whatsappNumber: "+918000000002",
        defaultLanguage: "en",
        settings: { demo: true },
      },
    ]);
  const password = hashPassword("Demo@12345");
  const userRows: Array<typeof pattiUsers.$inferInsert> = [
    {
      id: "user-owner-manjunatha",
      email: "owner@manjunatha.demo",
      name: "Owner",
      role: "owner",
      distributorId: demo,
      passwordHash: password,
      beatIds: [],
    },
    {
      id: "user-desk-manjunatha",
      email: "desk@manjunatha.demo",
      name: "Order desk",
      role: "order_desk",
      distributorId: demo,
      passwordHash: password,
      beatIds: [],
    },
    {
      id: "user-delivery-manjunatha",
      email: "delivery@manjunatha.demo",
      name: "Delivery manager",
      role: "delivery_manager",
      distributorId: demo,
      passwordHash: password,
      beatIds: [],
    },
    {
      id: "user-sales-manjunatha",
      email: "sales@manjunatha.demo",
      name: "Salesman",
      role: "salesman",
      distributorId: demo,
      passwordHash: password,
      beatIds: ["beat-1", "beat-2"],
    },
    {
      id: "user-accounts-manjunatha",
      email: "accounts@manjunatha.demo",
      name: "Accounts",
      role: "accounts",
      distributorId: demo,
      passwordHash: password,
      beatIds: [],
    },
    {
      id: "user-owner-mysuru",
      email: "owner@mysurufresh.demo",
      name: "Mysuru owner",
      role: "owner",
      distributorId: mysuru,
      passwordHash: password,
      beatIds: [],
    },
    {
      id: "user-platform-admin",
      email: "admin@patti.demo",
      name: "Platform admin",
      role: "platform_admin",
      distributorId: null,
      passwordHash: password,
      beatIds: [],
    },
  ];
  for (const rows of chunk(userRows, 20))
    await db
      .insert(pattiUsers)
      .values(rows)
      .onDuplicateKeyUpdate({
        set: { name: sql`VALUES(name)`, role: sql`VALUES(role)` },
      });

  const skuCount =
    (
      await db
        .select({ count: sql<number>`count(*)` })
        .from(pattiSkus)
        .where(eq(pattiSkus.distributorId, demo))
    )[0]?.count ?? 0;
  if (Number(skuCount) === 0) {
    const brands = [
      "Surya Gold",
      "Nandi",
      "Kaveri",
      "Shubra",
      "Malnad",
      "HalliFresh",
      "Bharat Basket",
      "Sampoorna",
      "Vijaya",
      "Udaya",
    ];
    const categories = [
      "Staples",
      "Edible oils",
      "Biscuits",
      "Snacks",
      "Beverages",
      "Soaps",
      "Detergents",
      "Personal care",
    ];
    const packSizes = [
      "250 g",
      "500 g",
      "1 kg",
      "1 L",
      "2 L",
      "5 L",
      "100 ml",
      "200 ml",
      "10 pcs",
      "12 pack",
    ];
    const skus: Array<typeof pattiSkus.$inferInsert> = [];
    for (let i = 0; i < 300; i++) {
      const brand = brands[i % brands.length];
      const category = categories[i % categories.length];
      const packSize = packSizes[i % packSizes.length];
      const fixture =
        i === 0
          ? {
              name: "Surya Gold sunflower oil 1 L",
              brand: "Surya Gold",
              category: "Edible oils",
              packSize: "1 L",
              unit: "litre",
            }
          : i === 1
            ? {
                name: "Nandi biscuits 500 g",
                brand: "Nandi",
                category: "Biscuits",
                packSize: "500 g",
                unit: "packet",
              }
            : i === 2
              ? {
                  name: "Kaveri sugar 1 kg",
                  brand: "Kaveri",
                  category: "Staples",
                  packSize: "1 kg",
                  unit: "kg",
                }
              : null;
      const product = fixture ?? {
        name: `${brand} ${category} ${packSize}`,
        brand,
        category,
        packSize,
        unit: /L|ml/.test(packSize)
          ? "litre"
          : /pcs|pack/.test(packSize)
            ? "packet"
            : "kg",
      };
      skus.push({
        id: `sku-${String(i + 1).padStart(4, "0")}`,
        distributorId: demo,
        code: `SKU-${String(i + 1).padStart(4, "0")}`,
        name: product.name,
        brand: product.brand,
        category: product.category,
        packSize: product.packSize,
        unit: product.unit,
        caseSize: 6 + (i % 7),
        mrpPaise: fixture
          ? i === 0
            ? 12000
            : i === 1
              ? 6500
              : 5200
          : 4500 + (i % 40) * 125,
        weightG: product.unit === "kg" ? ((i % 5) + 1) * 1000 : null,
        active: 1,
        stockStatus: i % 29 === 0 ? "low_stock" : "in_stock",
      });
    }
    for (const rows of chunk(skus)) await db.insert(pattiSkus).values(rows);
    const smallSkus: Array<typeof pattiSkus.$inferInsert> = [];
    for (let i = 0; i < 40; i++)
      smallSkus.push({
        id: `mysuru-sku-${String(i + 1).padStart(3, "0")}`,
        distributorId: mysuru,
        code: `MYS-${String(i + 1).padStart(3, "0")}`,
        name: `Mysuru Fresh ${categories[i % categories.length]} ${packSizes[i % packSizes.length]}`,
        brand: "Mysuru Fresh",
        category: categories[i % categories.length],
        packSize: packSizes[i % packSizes.length],
        unit: "packet",
        caseSize: 6,
        mrpPaise: 3500 + i * 90,
        stockStatus: "in_stock",
      });
    await db.insert(pattiSkus).values(smallSkus);
    const aliases: Array<typeof pattiAliases.$inferInsert> = [];
    const scriptWords = [
      ["sakkare", "ಸಕ್ಕರೆ", "चीनी"],
      ["enne", "ಎಣ್ಣೆ", "तेल"],
      ["biscuit", "ಬಿಸ್ಕತ್ತು", "बिस्कुट"],
      ["sabun", "ಸಾಬೂನು", "साबुन"],
      ["atta", "ಆಟ್ಟಾ", "आटा"],
      ["chips", "ಚಿಪ್ಸ್", "चिप्स"],
    ];
    for (let i = 0; i < 2000; i++) {
      const sku = skus[i % skus.length];
      const word =
        scriptWords[i % scriptWords.length][
          Math.floor(i / scriptWords.length) % 3
        ];
      const text =
        i === 2 ? "sakkare" : i < 300 ? sku.name : `${word} ${i + 1}`;
      aliases.push({
        id: `alias-${String(i + 1).padStart(4, "0")}`,
        distributorId: demo,
        skuId: text === "sakkare" ? "sku-0003" : sku.id,
        text,
        language: i % 3 === 0 ? "kn" : i % 3 === 1 ? "hi" : "en",
        normalised: normalisePattiText(text),
        source: "seed",
        status: "approved",
        uses: i % 9,
      });
    }
    for (const rows of chunk(aliases))
      await db.insert(pattiAliases).values(rows);
    const prices: Array<typeof pattiPrices.$inferInsert> = [];
    for (const sku of skus)
      for (const [tier, multiplier] of [
        ["A", 0.78],
        ["B", 0.81],
        ["C", 0.84],
      ] as const)
        prices.push({
          id: `price-${sku.id}-${tier}`,
          distributorId: demo,
          skuId: sku.id,
          tier,
          pricePaise: Math.round((sku.mrpPaise ?? 0) * multiplier),
          minQty: 1,
          caseOnly: (sku.caseSize ?? 1) > 10 ? 1 : 0,
          validFrom: new Date(`${isoDate(60)}T00:00:00Z`),
        });
    for (const rows of chunk(prices)) await db.insert(pattiPrices).values(rows);
    await seedRetailers(db, demo, 120);
    await seedRetailers(db, mysuru, 15);
    await seedOrders(db, demo, 180, 0);
  }
  const currentOrderCount = Number(
    (
      await db
        .select({ count: sql<number>`count(*)` })
        .from(pattiOrders)
        .where(eq(pattiOrders.distributorId, demo))
    )[0]?.count ?? 0
  );
  if (currentOrderCount < 3000)
    await seedOrders(db, demo, 3000 - currentOrderCount, currentOrderCount);
  await seedSettings(db, demo);
  const tallyCount = Number(
    (
      await db
        .select({ count: sql<number>`count(*)` })
        .from(pattiTallySync)
        .where(eq(pattiTallySync.distributorId, demo))
    )[0]?.count ?? 0
  );
  if (tallyCount === 0) {
    const tallyOrders = await db
      .select({ id: pattiOrders.id })
      .from(pattiOrders)
      .where(
        and(
          eq(pattiOrders.distributorId, demo),
          eq(pattiOrders.status, "confirmed")
        )
      )
      .limit(2);
    if (tallyOrders.length)
      await db
        .insert(pattiTallySync)
        .values(
          tallyOrders.map((order, index) => ({
            id: newId(),
            distributorId: demo,
            orderId: order.id,
            status: "failed" as const,
            attempts: index + 1,
            responseSummary: "Simulated Tally bridge timeout; retry is safe",
          }))
        );
  }
  await db
    .insert(pattiSeedState)
    .values({ id: "demo-v1", version: SEED_VERSION, completedAt: new Date() })
    .onDuplicateKeyUpdate({
      set: { version: SEED_VERSION, completedAt: new Date() },
    });
}

async function seedRetailers(
  db: PattiDb,
  distributorId: string,
  count: number
): Promise<void> {
  const rows: Array<typeof pattiRetailers.$inferInsert> = [];
  for (let i = 0; i < count; i++)
    rows.push({
      id: `${distributorId === "demo-sri-manjunatha" ? "retailer" : "mysuru-retailer"}-${String(i + 1).padStart(3, "0")}`,
      distributorId,
      shopName: `${distributorId === "demo-sri-manjunatha" ? ["Basaveshwar Nagar Stores", "Old Hubli Kirana", "Dharwad Daily Needs", "Malleswaram Mart"][i % 4] : "Mysuru Fresh Corner"} ${i + 1}`,
      ownerName: `Shop owner ${i + 1}`,
      phone: `+9181000${String(i + 1).padStart(5, "0")}`,
      language: i % 3 === 0 ? "kn" : i % 3 === 1 ? "hi" : "en",
      beat: `Beat ${(i % 6) + 1}`,
      tier: i % 5 === 0 ? "B" : "A",
      creditLimitPaise: 250000,
      outstandingPaise: i % 7 === 0 ? 45000 : 0,
      optedInAt: new Date(),
    });
  for (const group of chunk(rows))
    await db.insert(pattiRetailers).values(group);
}
async function seedOrders(
  db: PattiDb,
  distributorId: string,
  count: number,
  startIndex = 0
): Promise<void> {
  const retailers = await db
    .select({ id: pattiRetailers.id })
    .from(pattiRetailers)
    .where(eq(pattiRetailers.distributorId, distributorId))
    .orderBy(asc(pattiRetailers.id));
  const skus = await db
    .select({ id: pattiSkus.id, name: pattiSkus.name })
    .from(pattiSkus)
    .where(eq(pattiSkus.distributorId, distributorId))
    .orderBy(asc(pattiSkus.id));
  const rows: Array<typeof pattiOrders.$inferInsert> = [];
  const lines: Array<typeof pattiOrderLines.$inferInsert> = [];
  const messages: Array<typeof pattiMessages.$inferInsert> = [];
  const events: Array<typeof pattiOrderEvents.$inferInsert> = [];
  const reviews: Array<typeof pattiReviewItems.$inferInsert> = [];
  for (let i = 0; i < count; i++) {
    const n = i + startIndex;
    const orderId = `order-${distributorId === "demo-sri-manjunatha" ? "demo" : "mysuru"}-${String(n + 1).padStart(4, "0")}`;
    const retailer = retailers[n % retailers.length];
    const sku = skus[n % skus.length];
    const status =
      n % 11 === 0
        ? "needs_review"
        : n % 5 === 0
          ? "confirmed"
          : n % 7 === 0
            ? "delivered"
            : "awaiting_confirmation";
    const qty = (n % 4) + 1;
    const price = 3500 + (n % 30) * 100;
    rows.push({
      id: orderId,
      distributorId,
      retailerId: retailer.id,
      status,
      source: n % 3 === 0 ? "voice" : "text",
      deliveryDate: new Date(`${isoDate(n % 60)}T00:00:00Z`),
      totalPaise: qty * price,
      tallyStatus:
        status === "confirmed" || status === "delivered"
          ? "synced"
          : "not_sent",
    });
    const lineId = `line-${orderId}`;
    lines.push({
      id: lineId,
      distributorId,
      orderId,
      skuId: sku.id,
      mentionText: `${qty} ${sku.name}`,
      quantity: qty,
      unit: "packet",
      pricePaise: price,
      lineTotalPaise: qty * price,
      confidence: status === "needs_review" ? "low" : "high",
      method: "alias",
      status: status === "needs_review" ? "review" : "ok",
    });
    if (status === "confirmed" || status === "delivered") {
      messages.push({
        id: `message-confirm-${orderId}`,
        distributorId,
        retailerId: retailer.id,
        direction: "inbound",
        kind: "button",
        body: "haudu",
        status: "received",
        transcriptSource: "seed-confirmation",
      });
      events.push({
        id: `event-confirm-${orderId}`,
        distributorId,
        orderId,
        kind: "shop_confirmed",
        detail: { source: "seed-confirmation" },
      });
    }
    if (status === "needs_review" && reviews.length < 25)
      reviews.push({
        id: `review-${String(reviews.length + 1).padStart(3, "0")}`,
        distributorId,
        lineId,
        status: "open",
      });
  }
  for (const group of chunk(rows)) await db.insert(pattiOrders).values(group);
  for (const group of chunk(lines))
    await db.insert(pattiOrderLines).values(group);
  for (const group of chunk(messages))
    await db.insert(pattiMessages).values(group);
  for (const group of chunk(events))
    await db.insert(pattiOrderEvents).values(group);
  if (reviews.length)
    for (const group of chunk(reviews))
      await db
        .insert(pattiReviewItems)
        .values(group)
        .onDuplicateKeyUpdate({ set: { status: sql`VALUES(status)` } });
}
async function seedSettings(db: PattiDb, distributorId: string): Promise<void> {
  const defaults: Array<{ key: string; value: unknown }> = [
    { key: "confidenceThresholds", value: { high: 0.85, medium: 0.6 } },
    { key: "cutOffHour", value: 18 },
    { key: "plan", value: "Demo plan, no billing" },
  ];
  for (const setting of defaults) {
    const existing = await db
      .select({ id: pattiSettings.id })
      .from(pattiSettings)
      .where(
        and(
          eq(pattiSettings.distributorId, distributorId),
          eq(pattiSettings.key, setting.key)
        )
      )
      .limit(1);
    if (!existing[0])
      await db
        .insert(pattiSettings)
        .values({
          id: newId(),
          distributorId,
          key: setting.key,
          value: setting.value,
        });
  }
}

export async function authenticateRequest(
  req: Request
): Promise<PattiContext | null> {
  await ensurePattiReady();
  const token = parseCookie(req, "pt_session");
  if (!token) return null;
  const db = await requirePattiDb();
  const rows = await db
    .select({ session: pattiSessions, user: pattiUsers })
    .from(pattiSessions)
    .innerJoin(pattiUsers, eq(pattiSessions.userId, pattiUsers.id))
    .where(eq(pattiSessions.tokenHash, hashSessionToken(token)))
    .limit(1);
  const row = rows[0];
  if (!row || row.session.expiresAt.getTime() < Date.now()) return null;
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);
  await db
    .update(pattiSessions)
    .set({ expiresAt, lastSeenAt: new Date() })
    .where(eq(pattiSessions.id, row.session.id));
  return { user: row.user, distributorId: row.user.distributorId };
}
export function can(role: PattiRole, allowed: PattiRole[]): boolean {
  return allowed.includes(role);
}
export function tenantWhere<T>(distributorId: string | null, column: T): any {
  return distributorId ? eq(column as any, distributorId) : sql`1=1`;
}
export async function writeActivity(
  db: PattiDb,
  context: PattiContext | null,
  action: string,
  entityType?: string,
  entityId?: string,
  detail?: Record<string, unknown>
): Promise<void> {
  if (!context?.distributorId) return;
  await db
    .insert(pattiActivity)
    .values({
      id: newId(),
      distributorId: context.distributorId,
      actorId: context.user.id,
      action,
      entityType,
      entityId,
      detail,
    });
}
export async function createSession(user: PattiUser): Promise<string> {
  const db = await requirePattiDb();
  const token = randomBytes(32).toString("base64url");
  await db
    .insert(pattiSessions)
    .values({
      id: newId(),
      userId: user.id,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
      lastSeenAt: new Date(),
    });
  return token;
}
export async function destroySession(req: Request): Promise<void> {
  const token = parseCookie(req, "pt_session");
  if (!token) return;
  const db = await requirePattiDb();
  await db
    .delete(pattiSessions)
    .where(eq(pattiSessions.tokenHash, hashSessionToken(token)));
}
export async function loginUser(
  email: string,
  password: string
): Promise<{ user?: PattiUser; token?: string; error?: string }> {
  const db = await requirePattiDb();
  const rows = await db
    .select()
    .from(pattiUsers)
    .where(eq(pattiUsers.email, email.toLowerCase()))
    .limit(1);
  const user = rows[0];
  if (!user) return { error: "Invalid email or password" };
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now())
    return { error: "Account temporarily locked; try again later" };
  if (!verifyPassword(password, user.passwordHash)) {
    const failures = user.failedAttempts + 1;
    await db
      .update(pattiUsers)
      .set({
        failedAttempts: failures,
        lockedUntil:
          failures >= 6 ? new Date(Date.now() + 15 * 60 * 1000) : null,
      })
      .where(eq(pattiUsers.id, user.id));
    return { error: "Invalid email or password" };
  }
  await db
    .update(pattiUsers)
    .set({ failedAttempts: 0, lockedUntil: null })
    .where(eq(pattiUsers.id, user.id));
  return { user, token: await createSession(user) };
}

export async function storeAudioAndTranscribe(
  distributorId: string,
  messageId: string,
  base64: string,
  mime: string,
  language?: string
): Promise<{
  text: string;
  engine: string;
  language?: string;
  words?: Array<Record<string, unknown>>;
  mediaKey: string;
}> {
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > 100 * 1024 * 1024)
    throw new Error("Audio exceeds 100 MiB limit");
  const stored = await storagePutPrivate(
    `patti/${distributorId}/${messageId}.${mime.split("/")[1] || "audio"}`,
    bytes,
    mime
  );
  const result = await transcribeAudio({
    audioUrl: `data:${mime};base64,${base64}`,
    language,
    prompt:
      "Transcribe a kirana order in Kannada, Hindi, English, or a mix. Preserve product names and quantities.",
  });
  if ("error" in result)
    throw new Error(
      `${result.error}: ${result.details ?? "speech service unavailable"}`
    );
  return {
    text: result.text,
    engine: "manus-whisper-1",
    language: result.language,
    words:
      result.segments?.map(segment => ({
        start: segment.start,
        end: segment.end,
        text: segment.text,
      })) ?? [],
    mediaKey: stored.key,
  };
}

export {
  asc,
  desc,
  and,
  eq,
  inArray,
  pattiAliases,
  pattiActivity,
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
  pattiSeedState,
  pattiSettings,
  pattiSkus,
  pattiTallySync,
  pattiTranscripts,
  pattiUsers,
  pattiSessions,
};
