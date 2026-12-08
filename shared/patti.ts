/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { z } from "zod";

export const PATTI_API_PREFIX = "/api/v1" as const;
export const pattiRoles = [
  "platform_admin",
  "owner",
  "order_desk",
  "delivery_manager",
  "salesman",
  "accounts",
] as const;
export const orderStatuses = [
  "understood",
  "awaiting_confirmation",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "needs_review",
  "cancelled",
  "partly_delivered",
] as const;
export const confidenceLevels = ["high", "medium", "low"] as const;
export const lineStatuses = [
  "ok",
  "ask_shop",
  "review",
  "out_of_stock",
  "substituted",
  "removed",
] as const;
export const actionNames = [
  "confirm",
  "cancel",
  "pack",
  "out_for_delivery",
  "deliver",
  "partly_deliver",
  "edit",
  "request_confirmation",
] as const;

export type PattiRole = (typeof pattiRoles)[number];
export type OrderStatus = (typeof orderStatuses)[number];
export type Confidence = (typeof confidenceLevels)[number];

export const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(1).max(200),
});
export const trySchema = z
  .object({
    text: z.string().trim().min(1).max(4000).optional(),
    audioBase64: z.string().max(140000000).optional(),
    audioMime: z.string().trim().max(80).optional(),
    mimeType: z.string().trim().max(80).optional(),
  })
  .refine(value => Boolean(value.text || value.audioBase64), {
    message: "text or audioBase64 is required",
  });
export const orderActionSchema = z.object({
  action: z.enum(actionNames),
  lines: z
    .array(
      z.object({
        lineId: z.string().min(1),
        skuId: z.string().min(1).optional(),
        quantity: z.number().positive().max(100000).optional(),
        remove: z.boolean().optional(),
      })
    )
    .max(500)
    .optional(),
  note: z.string().trim().max(500).optional(),
});
export const catalogCreateSchema = z.object({
  code: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(160),
  brand: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  packSize: z.string().trim().max(80).optional(),
  unit: z.string().trim().max(30).optional(),
  caseSize: z.number().int().positive().max(10000).optional(),
  mrpPaise: z.number().int().nonnegative().max(100000000).optional(),
  stockStatus: z.enum(["in_stock", "low_stock", "out_of_stock"]).optional(),
});
export const retailerCreateSchema = z.object({
  shopName: z.string().trim().min(1).max(160),
  ownerName: z.string().trim().max(120).optional(),
  phone: z.string().trim().min(5).max(32),
  language: z.enum(["kn", "hi", "en"]).default("en"),
  beat: z.string().trim().max(80).optional(),
  tier: z.enum(["A", "B", "C"]).default("A"),
  creditLimitPaise: z.number().int().nonnegative().max(1000000000).optional(),
  optedIn: z.boolean().default(true),
});
export const reviewResolveSchema = z.object({
  skuId: z.string().min(1).optional(),
  action: z.enum(["resolve", "not_product", "approve_alias"]),
  aliasText: z.string().trim().max(160).optional(),
});
export const runPlanSchema = z.object({
  deliveryDate: z.string().date().optional(),
  vehicleId: z.string().min(1).optional(),
});
export const runActionSchema = z.object({
  action: z.enum(["load", "start", "deliver", "partly_deliver", "return"]),
  stopId: z.string().min(1).optional(),
  reason: z.string().trim().max(500).optional(),
});
export const simulatorSendSchema = z
  .object({
    retailerId: z.string().min(1),
    text: z.string().trim().max(4000).optional(),
    fixture: z.string().trim().max(160).optional(),
    audioBase64: z.string().max(140000000).optional(),
    audioMime: z.string().trim().max(80).optional(),
  })
  .refine(value => Boolean(value.text || value.fixture || value.audioBase64), {
    message: "text, fixture, or audioBase64 is required",
  });
export const settingsSchema = z
  .record(z.string().max(80), z.unknown())
  .refine(value => Object.keys(value).length <= 50);

export type ParsedMention = {
  mentionText: string;
  quantity: number | null;
  unit: string | null;
  sizeWords: string[];
  skuId: string | null;
  confidence: Confidence;
  method: string;
  candidates: Array<{ skuId: string; label: string }>;
};
export type SampleResponse = {
  demo: true;
  disclaimer: string;
  distributor: { id: string; name: string; town: string };
  retailer: { id: string; shopName: string; language: string };
  input: string;
  mentions: ParsedMention[];
  order: {
    status: "awaiting_confirmation" | "needs_review";
    totalPaise: number;
    lines: Array<Record<string, unknown>>;
  };
};
export type ApiError = {
  error: { code: string; message: string; details?: unknown };
};

export function formatPaise(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(paise / 100);
}

export function normalisePattiText(input: string): string {
  return input
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[\u200c\u200d]/g, "")
    .replace(/[.,;:!?()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function numberFromPattiWord(word: string): number | null {
  const value = normalisePattiText(word);
  if (/^\d+(?:\.\d+)?$/.test(value)) return Number(value);
  const numbers: Record<string, number> = {
    zero: 0,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
    thirteen: 13,
    fourteen: 14,
    fifteen: 15,
    sixteen: 16,
    seventeen: 17,
    eighteen: 18,
    nineteen: 19,
    twenty: 20,
    dozen: 12,
    ek: 1,
    do: 2,
    teen: 3,
    char: 4,
    chaar: 4,
    paanch: 5,
    panch: 5,
    che: 6,
    chhe: 6,
    saat: 7,
    sat: 7,
    aath: 8,
    nau: 9,
    das: 10,
    gyarah: 11,
    gyaarah: 11,
    bara: 12,
    barah: 12,
    terah: 13,
    chaudah: 14,
    pandrah: 15,
    solah: 16,
    satrah: 17,
    atharah: 18,
    unnis: 19,
    bees: 20,
    ondu: 1,
    eradu: 2,
    mooru: 3,
    naalku: 4,
    aidu: 5,
    aaru: 6,
    elu: 7,
    entu: 8,
    ombattu: 9,
    hattu: 10,
    hannondu: 11,
    hanneradu: 12,
    hadimuru: 13,
    hadinalku: 14,
    hadinaidu: 15,
    hadinaru: 16,
    hadinelu: 17,
    hadinentu: 18,
    hattombattu: 19,
    ippattu: 20,
    ಒ೦ದು: 1,
    ಒಂದು: 1,
    ಎರಡು: 2,
    ಮೂರು: 3,
    ನಾಲ್ಕು: 4,
    ಐದು: 5,
    ಆರು: 6,
    ಏಳು: 7,
    ಎಂಟು: 8,
    ಒಂಬತ್ತು: 9,
    ಹತ್ತು: 10,
    ಹನ್ನೊಂದು: 11,
    ಹನ್ನೆರಡು: 12,
    ಹದಿಮೂರು: 13,
    ಹದಿನಾಲ್ಕು: 14,
    ಹದಿನೈದು: 15,
    ಹದಿನಾರು: 16,
    ಹದಿನೇಳು: 17,
    ಹದಿನೆಂಟು: 18,
    ಹತ್ತೊಂಬತ್ತು: 19,
    ಇಪ್ಪತ್ತು: 20,
    एक: 1,
    दो: 2,
    तीन: 3,
    चार: 4,
    पांच: 5,
    पाँच: 5,
    छः: 6,
    छह: 6,
    सात: 7,
    आठ: 8,
    नौ: 9,
    दस: 10,
    ग्यारह: 11,
    बारह: 12,
    तेरह: 13,
    चौदह: 14,
    पंद्रह: 15,
    सोलह: 16,
    सत्रह: 17,
    अठारह: 18,
    उन्नीस: 19,
    बीस: 20,
  };
  return Object.prototype.hasOwnProperty.call(numbers, value)
    ? numbers[value]
    : null;
}

export function unitFromPattiWords(words: string[]): string | null {
  const value = normalisePattiText(words.join(" "));
  const has = (pattern: string) =>
    new RegExp(`(?:^|\\s)(?:${pattern})(?=\\s|$)`).test(value);
  if (has("case|peti|ಪೆಟ್ಟಿ|पेटी|dabba|डब्बा")) return "case";
  if (has("packet|pkt|ಪ್ಯಾಕೆಟ್|पैकेट|chila")) return "packet";
  if (has("kg|kilo|ಕಿಲೊ|किलो")) return "kg";
  if (has("gram|grams|g|ಗ್ರಾಂ|ग्राम")) return "g";
  if (has("litre|liter|ltr|l|ml|ಲೀಟರ್|लीटर")) return "litre";
  if (has("dozen|ಕಟ್ಟು|दर्जन")) return "dozen";
  return null;
}
