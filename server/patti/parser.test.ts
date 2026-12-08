/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { describe, expect, it } from "vitest";
import {
  parseOrderText,
  splitPattiSegments,
  tokenizePattiSegment,
} from "./parser";
import type { PattiDb } from "./core";
import { pattiAliases, pattiPrices, pattiRetailers, pattiSkus } from "./core";
import { unitFromPattiWords } from "../../shared/patti";

const skus = [
  {
    id: "sku-0001",
    name: "Surya Gold sunflower oil 1 L",
    brand: "Surya Gold",
    category: "Edible oils",
    packSize: "1 L",
    caseSize: 6,
    active: 1,
    stockStatus: "in_stock",
  },
  {
    id: "sku-0002",
    name: "Nandi biscuits 500 g",
    brand: "Nandi",
    category: "Biscuits",
    packSize: "500 g",
    caseSize: 8,
    active: 1,
    stockStatus: "in_stock",
  },
  {
    id: "sku-0003",
    name: "Kaveri sugar 1 kg",
    brand: "Kaveri",
    category: "Staples",
    packSize: "1 kg",
    caseSize: 10,
    active: 1,
    stockStatus: "in_stock",
  },
] as const;

const catalog = skus.map((sku, index) => ({
  alias: {
    id: `alias-${index + 1}`,
    distributorId: "demo",
    skuId: sku.id,
    text: index === 2 ? "sakkare" : sku.name,
    normalised: index === 2 ? "sakkare" : sku.name.toLowerCase(),
    language: "en",
    source: "seed",
    status: "approved",
    uses: 0,
  },
  sku: { ...sku },
}));

const prices = skus.map((sku, index) => ({
  id: `price-${index + 1}`,
  distributorId: "demo",
  skuId: sku.id,
  tier: "A",
  pricePaise: 1000 + index * 100,
  minQty: 1,
  caseOnly: 0,
  validFrom: new Date("2020-01-01T00:00:00Z"),
  validTo: null,
}));

function fakeDb(rows = catalog): PattiDb {
  return {
    select(fields?: unknown) {
      return {
        from(table: unknown) {
          if (table === pattiAliases) {
            return {
              innerJoin() {
                return {
                  where() {
                    return { orderBy: async () => rows };
                  },
                };
              },
            };
          }
          if (table === pattiRetailers) {
            return {
              where() {
                return { limit: async () => [{ tier: "A" }] };
              },
            };
          }
          if (table === pattiPrices) {
            return { where: async () => prices };
          }
          throw new Error(`unexpected table ${String(table)}`);
        },
      };
    },
  } as unknown as PattiDb;
}

async function parse(input: string, rows = catalog) {
  return parseOrderText(fakeDb(rows), "demo", "retailer-001", input);
}

describe("Patti deterministic parser", () => {
  it("segments before normalisation and keeps attached quantities tokenised", () => {
    expect(splitPattiSegments("one sugar, two kg oil; three\nbiscuits")).toEqual([
      "one sugar",
      "two kg oil",
      "three",
      "biscuits",
    ]);
    expect(tokenizePattiSegment("sakkare 10kg madi")).toEqual([
      "sakkare",
      "10",
      "kg",
      "madi",
    ]);
  });

  it.each([
    "eradu case Surya Gold ondu litre, aidu kg sakkare, ondu case Nandi biscuit",
    "do case Surya Gold ek litre, paanch kg cheeni, ek case Nandi biscuit",
    "2 case Surya Gold 1 litre, 5 kg sugar, 1 case Nandi biscuit",
  ])("matches each landing language as three independent lines: %s", async input => {
    const parsed = await parse(input);
    expect(parsed.lines).toHaveLength(3);
    expect(parsed.lines.map(line => line.skuId)).toEqual([
      "sku-0001",
      "sku-0003",
      "sku-0002",
    ]);
    expect(parsed.lines.map(line => line.quantity)).toEqual([2, 5, 1]);
    expect(parsed.lines.every(line => line.lineStatus === "ok")).toBe(true);
  });

  it("does not carry a preceding segment quantity into the next product", async () => {
    const parsed = await parse("two kg sugar, Nandi biscuit");
    expect(parsed.lines).toHaveLength(2);
    expect(parsed.lines[0].quantity).toBe(2);
    expect(parsed.lines[1].quantity).toBeNull();
    expect(parsed.lines[1].lineStatus).toBe("ask_shop");
  });

  it("uses an explicit post-product quantity only for an edit", async () => {
    const parsed = await parse("sakkare 10kg madi");
    expect(parsed.intent).toBe("edit");
    expect(parsed.mentions[0].skuId).toBe("sku-0003");
    expect(parsed.mentions[0].quantity).toBe(10);
    expect(parsed.mentions[0].unit).toBe("kg");
  });

  it("treats an approved human-created alias as a high-confidence match", async () => {
    const manualCatalog = catalog.map(row => ({
      ...row,
      alias: { ...row.alias, source: "manual" },
    }));
    const parsed = await parse("one Nandi biscuits 500 g", manualCatalog);
    expect(parsed.mentions[0].skuId).toBe("sku-0002");
    expect(parsed.mentions[0].confidence).toBe("high");
    expect(parsed.mentions[0].method).toBe("alias");
  });

  it("multiplies a case price by the integer SKU case size", async () => {
    const parsed = await parse("2 case Surya Gold 1 litre");
    expect(parsed.lines[0].pricePaise).toBe(6000);
    expect(parsed.lines[0].lineTotalPaise).toBe(12000);
  });

  it("does not round fractional quantities into an integer DB quantity", async () => {
    const parsed = await parse("1.5 kg sugar");
    expect(parsed.mentions[0].quantity).toBeNull();
    expect(parsed.mentions[0].method).toBe("unsupported_quantity");
    expect(parsed.lines[0].lineStatus).toBe("ask_shop");
  });

  it("matches units by whole token, not letters inside product names", () => {
    expect(unitFromPattiWords(["Surya", "Gold"])).toBeNull();
    expect(unitFromPattiWords(["1", "L"])).toBe("litre");
    expect(unitFromPattiWords(["500", "g"])).toBe("g");
  });
});
