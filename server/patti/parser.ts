/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { and, asc, eq } from "drizzle-orm";
import {
  numberFromPattiWord,
  normalisePattiText,
  unitFromPattiWords,
  type Confidence,
  type ParsedMention,
} from "../../shared/patti";
import type { PattiDb } from "./core";
import { pattiAliases, pattiPrices, pattiRetailers, pattiSkus } from "./core";

export type ParsedLine = ParsedMention & {
  skuName: string | null;
  packSize: string | null;
  pricePaise: number | null;
  lineTotalPaise: number;
  lineStatus: "ok" | "ask_shop" | "review" | "out_of_stock";
};

type CatalogRow = {
  alias: typeof pattiAliases.$inferSelect;
  sku: typeof pattiSkus.$inferSelect;
};

type Segment = {
  raw: string;
  normalized: string;
  tokens: string[];
};

type QuantityInfo = {
  quantity: number | null;
  unit: string | null;
  tokenIndex: number | null;
  unsupported: boolean;
};

type SizeInfo = {
  value: number;
  unit: string;
  words: string[];
};

type Match = {
  row: CatalogRow;
  score: number;
  method: string;
  size: SizeInfo | null;
};

const semanticAliases: Record<string, string> = {
  sugar: "sugar",
  sakkare: "sugar",
  cheeni: "sugar",
  चीनी: "sugar",
  ಸಕ್ಕರೆ: "sugar",
  oil: "oil",
  enne: "oil",
  तेल: "oil",
  ಎಣ್ಣೆ: "oil",
  biscuit: "biscuit",
  biscuits: "biscuit",
  बिस्कुट: "biscuit",
  ಬಿಸ್ಕತ್ತು: "biscuit",
  packet: "packet",
  pkt: "packet",
  case: "case",
  peti: "case",
};

const packUnits = new Set(["kg", "g", "litre"]);
const orderUnits = new Set(["case", "packet", "kg", "g", "litre", "dozen"]);
const quantityWordPattern =
  /^(?:\d+(?:\.\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|ek|do|teen|char|chaar|paanch|panch|che|chhe|saat|sat|aath|nau|das|gyarah|gyaarah|bara|ondu|eradu|mooru|naalku|aidu|aaru|elu|entu|ombattu|hattu|hannondu|hanneradu|hadimuru|hadinalku|hadinaidu|hadinaru|hadinelu|hadinentu|hattombattu|ippattu|ಒ೦ದು|ಒಂದು|ಎರಡು|ಮೂರು|ನಾಲ್ಕು|ಐದು|ಆರು|ಏಳು|ಎಂಟು|ಒಂಬತ್ತು|ಹತ್ತು|ಹನ್ನೊಂದು|ಹನ್ನೆರಡು|ಹದಿಮೂರು|ಹದಿನಾಲ್ಕು|ಹದಿನೈದು|ಹದಿನಾರು|ಹದಿನೇಳು|ಹದಿನೆಂಟು|ಹತ್ತೊಂಬತ್ತು|ಇಪ್ಪತ್ತು|एक|दो|तीन|चार|पांच|पाँच|छः|छह|सात|आठ|नौ|दस|ग्यारह|ग्यारह|बारह|तेरह|चौदह|पंद्रह|सोलह|सत्रह|अठारह|उन्नीस|बीस)$/;

export function splitPattiSegments(input: string): string[] {
  return input
    .split(/[,;\n]+/)
    .map(segment => segment.trim())
    .filter(Boolean);
}

export function tokenizePattiSegment(input: string): string[] {
  const decimalSafe = input.replace(/(\d)\.(?=\d)/g, "$1\uE000");
  return normalisePattiText(decimalSafe)
    .replace(/\uE000/g, ".")
    .replace(
      /(\d+(?:\.\d+)?)(kg|kilo|gram|g|litre|liter|ltr|l|ml)\b/gi,
      "$1 $2"
    )
    .split(/\s+/)
    .filter(Boolean);
}

export function parseOrderText(
  db: PattiDb,
  distributorId: string,
  retailerId: string | null,
  input: string
): Promise<{
  mentions: ParsedMention[];
  lines: ParsedLine[];
  intent:
    | "order"
    | "confirm"
    | "cancel"
    | "edit"
    | "repeat"
    | "status"
    | "catalogue"
    | "other";
}> {
  return parseOrderTextInternal(db, distributorId, retailerId, input);
}

async function parseOrderTextInternal(
  db: PattiDb,
  distributorId: string,
  retailerId: string | null,
  input: string
): Promise<{
  mentions: ParsedMention[];
  lines: ParsedLine[];
  intent:
    | "order"
    | "confirm"
    | "cancel"
    | "edit"
    | "repeat"
    | "status"
    | "catalogue"
    | "other";
}> {
  const intent = detectIntent(normalisePattiText(input));
  if (intent !== "order" && intent !== "edit")
    return { mentions: [], lines: [], intent };

  const catalog = await db
    .select({ alias: pattiAliases, sku: pattiSkus })
    .from(pattiAliases)
    .innerJoin(pattiSkus, eq(pattiAliases.skuId, pattiSkus.id))
    .where(
      and(
        eq(pattiAliases.distributorId, distributorId),
        eq(pattiAliases.status, "approved")
      )
    )
    .orderBy(asc(pattiAliases.id));
  const retailer = retailerId
    ? (
        await db
          .select()
          .from(pattiRetailers)
          .where(
            and(
              eq(pattiRetailers.id, retailerId),
              eq(pattiRetailers.distributorId, distributorId)
            )
          )
          .limit(1)
      )[0]
    : undefined;

  // Prices are immutable for a parse. Fetch the selected tier once, then apply validity in memory.
  const priceRows = retailer
    ? await db
        .select()
        .from(pattiPrices)
        .where(
          and(
            eq(pattiPrices.distributorId, distributorId),
            eq(pattiPrices.tier, retailer.tier)
          )
        )
    : [];
  const prices = new Map(
    priceRows
      .filter(price => isPriceValid(price.validFrom, price.validTo))
      .map(price => [price.skuId, price])
  );

  const segments: Segment[] = splitPattiSegments(input).map(raw => ({
    raw,
    normalized: normalisePattiText(raw),
    tokens: tokenizePattiSegment(raw),
  }));
  const mentions: ParsedMention[] = [];
  const lines: ParsedLine[] = [];
  const used = new Set<string>();

  for (const segment of segments) {
    const leading = extractLeadingQuantity(segment.tokens);
    const editQuantity =
      intent === "edit" && /(?:madi|change|edit|करो|ಮಾಡಿ)\b/.test(segment.normalized)
        ? extractEditQuantity(segment.tokens)
        : null;
    const matches = findMatches(segment, catalog, Boolean(editQuantity));
    const selected = chooseMatches(matches);
    const bestMatch = selected.length === 1 ? selected[0] : null;
    const quantityInfo = editQuantity ?? leading;
    const unsupportedQuantity =
      quantityInfo.unsupported ||
      (quantityInfo.quantity !== null &&
        (!Number.isInteger(quantityInfo.quantity) || quantityInfo.quantity <= 0));

    const candidateRows = selected.map(match => match.row);
    const candidates = candidateRows.slice(0, 3).map(row => ({
      skuId: row.sku.id,
      label: `${row.sku.name} ${row.sku.packSize ?? ""}`.trim(),
    }));
    const ambiguous = selected.length !== 1;
    const duplicateMention = bestMatch ? used.has(bestMatch.row.sku.id) : false;
    if (bestMatch && !duplicateMention && !ambiguous) used.add(bestMatch.row.sku.id);

    const mention: ParsedMention = {
      mentionText: segment.raw,
      quantity: unsupportedQuantity ? null : quantityInfo.quantity,
      unit: unsupportedQuantity ? quantityInfo.unit : quantityInfo.unit,
      sizeWords: bestMatch?.size?.words ?? [],
      skuId: bestMatch && !ambiguous && !duplicateMention ? bestMatch.row.sku.id : null,
      confidence:
        bestMatch && !ambiguous && !unsupportedQuantity && quantityInfo.quantity !== null
          ? confidenceFor(bestMatch)
          : bestMatch && !ambiguous
            ? "medium"
            : "low",
      method: unsupportedQuantity
        ? "unsupported_quantity"
        : bestMatch && !ambiguous
          ? bestMatch.method
          : ambiguous && candidates.length
            ? "ambiguous"
            : "unmatched",
      candidates,
    };
    mentions.push(mention);

    if (!bestMatch || ambiguous || duplicateMention) {
      lines.push({
        ...mention,
        skuName: null,
        packSize: null,
        pricePaise: null,
        lineTotalPaise: 0,
        lineStatus: bestMatch || candidates.length ? "ask_shop" : "review",
      });
      continue;
    }

    const sku = bestMatch.row.sku;
    const priceRow = prices.get(sku.id);
    const quantity = mention.quantity;
    const validCaseSize = Number.isInteger(sku.caseSize) && sku.caseSize > 0;
    const caseMultiplier = mention.unit === "case" ? sku.caseSize : 1;
    const effectivePrice =
      priceRow && validCaseSize && caseMultiplier
        ? priceRow.pricePaise * caseMultiplier
        : priceRow?.pricePaise ?? null;
    const violatesPriceRule =
      !priceRow ||
      !validCaseSize ||
      quantity === null ||
      unsupportedQuantity ||
      (priceRow.minQty > 1 && quantity < priceRow.minQty) ||
      (priceRow.caseOnly === 1 && mention.unit !== "case") ||
      (mention.unit === "case" && !validCaseSize);
    const status = violatesPriceRule
      ? "ask_shop"
      : sku.stockStatus === "out_of_stock"
        ? "out_of_stock"
        : "ok";

    lines.push({
      ...mention,
      skuName: sku.name,
      packSize: sku.packSize,
      pricePaise: effectivePrice,
      lineTotalPaise:
        status === "ask_shop" || quantity === null || effectivePrice === null
          ? 0
          : effectivePrice * quantity,
      lineStatus: status,
    });
  }

  return { mentions, lines, intent };
}

function confidenceFor(match: Match): Confidence {
  return match.score >= 90 ? "high" : "medium";
}

function findMatches(
  segment: Segment,
  catalog: CatalogRow[],
  ignoreSize = false
): Match[] {
  const leading = extractLeadingQuantity(segment.tokens);
  const size = ignoreSize ? null : extractMentionSize(segment.tokens, leading);
  const matches: Match[] = [];

  for (const row of catalog) {
    if (row.sku.active === 0) continue;
    const aliasTokens = tokenizePattiSegment(row.alias.normalised);
    const nameTokens = tokenizePattiSegment(row.sku.name);
    const brandTokens = tokenizePattiSegment(row.sku.brand ?? "");
    const aliasMatch = phraseIndex(segment.tokens, aliasTokens) >= 0;
    const canonicalMatch = phraseIndex(segment.tokens, nameTokens) >= 0;
    const brandMatch =
      brandTokens.length > 0 && phraseIndex(segment.tokens, brandTokens) >= 0;
    const segmentSemantics = new Set(
      segment.tokens.map(token => semanticAliases[token]).filter(Boolean)
    );
    const skuSemantics = skuSemanticsFor(row.sku);
    const semanticMatch = [...segmentSemantics].some(value =>
      skuSemantics.has(value)
    );
    const compatibleSize = !size || packMatchesSize(row.sku.packSize, size);

    if (aliasMatch && compatibleSize) {
      matches.push({ row, score: 100, method: "alias", size });
      continue;
    }
    if (canonicalMatch && compatibleSize) {
      matches.push({ row, score: 95, method: "canonical", size });
      continue;
    }

    // A brand plus a known semantic/category word is safe; brand plus a size is
    // also safe when it identifies one exact pack. Do not guess from brand alone.
    const brandAndSemantic = brandMatch && semanticMatch;
    const brandAndSize = brandMatch && Boolean(size) && compatibleSize;
    if ((brandAndSemantic || brandAndSize) && compatibleSize) {
      matches.push({
        row,
        score: brandAndSemantic ? 85 : 80,
        method: brandAndSemantic ? "semantic" : "brand_pack",
        size,
      });
      continue;
    }

    // Generic approved semantic aliases (sugar/sakkare/cheeni) may resolve only
    // through the SKU's canonical product words, never through an arbitrary SKU id.
    if (semanticMatch && !brandMatch && compatibleSize) {
      matches.push({ row, score: 75, method: "semantic", size });
    }
  }
  return matches;
}

function chooseMatches(matches: Match[]): Match[] {
  if (!matches.length) return [];
  const bestScore = Math.max(...matches.map(match => match.score));
  const best = matches.filter(match => match.score === bestScore);
  const bySku = new Map<string, Match>();
  for (const match of best) if (!bySku.has(match.row.sku.id)) bySku.set(match.row.sku.id, match);
  return [...bySku.values()];
}

function skuSemanticsFor(sku: CatalogRow["sku"]): Set<string> {
  const tokens = tokenizePattiSegment(
    `${sku.name ?? ""} ${sku.brand ?? ""} ${sku.category ?? ""}`
  );
  const values = new Set<string>();
  for (const token of tokens) {
    const semantic = semanticAliases[token];
    if (semantic) values.add(semantic);
    if (token === "sugar") values.add("sugar");
    if (token === "oil" || token === "oils") values.add("oil");
    if (token === "biscuit" || token === "biscuits") values.add("biscuit");
  }
  return values;
}

function phraseIndex(tokens: string[], phrase: string[]): number {
  if (!phrase.length || phrase.length > tokens.length) return -1;
  for (let index = 0; index <= tokens.length - phrase.length; index++) {
    if (phrase.every((token, offset) => tokens[index + offset] === token)) return index;
  }
  return -1;
}

function extractLeadingQuantity(tokens: string[]): QuantityInfo {
  if (!tokens.length || !quantityWordPattern.test(tokens[0]))
    return { quantity: null, unit: null, tokenIndex: null, unsupported: false };
  const quantity = numberFromPattiWord(tokens[0]);
  const unit = tokens[1] ? unitFromPattiWords([tokens[1]]) : null;
  return {
    quantity,
    unit: unit && orderUnits.has(unit) ? unit : null,
    tokenIndex: 0,
    unsupported: quantity === null,
  };
}

function extractEditQuantity(tokens: string[]): QuantityInfo | null {
  for (let index = 1; index < tokens.length - 1; index++) {
    if (!quantityWordPattern.test(tokens[index])) continue;
    const value = numberFromPattiWord(tokens[index]);
    const unit = unitFromPattiWords([tokens[index + 1]]);
    if (unit && orderUnits.has(unit))
      return {
        quantity: value,
        unit,
        tokenIndex: index,
        unsupported: value === null,
      };
  }
  return null;
}

function extractMentionSize(tokens: string[], leading: QuantityInfo): SizeInfo | null {
  for (let index = 0; index < tokens.length - 1; index++) {
    if (index === leading.tokenIndex && leading.unit === unitFromPattiWords([tokens[index + 1]]))
      continue;
    if (!quantityWordPattern.test(tokens[index])) continue;
    const value = numberFromPattiWord(tokens[index]);
    const unit = unitFromPattiWords([tokens[index + 1]]);
    if (value !== null && unit && packUnits.has(unit))
      return { value, unit, words: [tokens[index], tokens[index + 1]] };
  }
  return null;
}

function packMatchesSize(packSize: string | null, requested: SizeInfo): boolean {
  if (!packSize) return false;
  const tokens = tokenizePattiSegment(packSize);
  for (let index = 0; index < tokens.length - 1; index++) {
    const value = numberFromPattiWord(tokens[index]);
    const unit = unitFromPattiWords([tokens[index + 1]]);
    if (value !== null && unit && packUnits.has(unit))
      return value === requested.value && unit === requested.unit;
  }
  return false;
}

function isPriceValid(validFrom: Date | string, validTo: Date | string | null): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const from = new Date(validFrom);
  from.setHours(0, 0, 0, 0);
  if (from > today) return false;
  if (!validTo) return true;
  const to = new Date(validTo);
  to.setHours(0, 0, 0, 0);
  return to >= today;
}

function detectIntent(
  text: string
):
  | "order"
  | "confirm"
  | "cancel"
  | "edit"
  | "repeat"
  | "status"
  | "catalogue"
  | "other" {
  if (/^(haudu|haan|han|ok|okay|yes|confirm|ಹೌದು|हाँ)$/.test(text))
    return "confirm";
  if (/(cancel|beda|ಬೇಡ|रद्द)/.test(text)) return "cancel";
  if (/(repeat|last|thara|ಮತ್ತೆ|फिर)/.test(text)) return "repeat";
  if (/(status|where|delivery|ಸ್ಥಿತಿ|स्थिति)/.test(text)) return "status";
  if (/(ಪಟ್ಟಿ|catalog|catalogue|सूची)/.test(text)) return "catalogue";
  if (/(madi|change|edit|ಮಾಡಿ|करो)/.test(text)) return "edit";
  return "order";
}
