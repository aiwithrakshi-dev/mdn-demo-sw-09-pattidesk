/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./core";
import { normalisePattiText, numberFromPattiWord, unitFromPattiWords } from "../../shared/patti";

describe("Patti backend primitives", () => {
  it("understands Kannada, Hindi, and English quantity words", () => {
    expect(numberFromPattiWord("eradu")).toBe(2);
    expect(numberFromPattiWord("दो")).toBe(2);
    expect(numberFromPattiWord("three")).toBe(3);
    expect(numberFromPattiWord("7")).toBe(7);
  });

  it("normalises scripts without dropping meaningful words and detects local units", () => {
    expect(normalisePattiText("  Surya Gold, 1 L  ")).toBe("surya gold 1 l");
    expect(unitFromPattiWords(["eradu", "case"])).toBe("case");
    expect(unitFromPattiWords(["aidu", "kg"])).toBe("kg");
  });

  it("uses bcrypt hashes for new passwords and verifies legacy scrypt hashes", () => {
    const password = "Demo@12345";
    const hash = hashPassword(password);
    expect(hash.startsWith("$2")).toBe(true);
    expect(verifyPassword(password, hash)).toBe(true);
    expect(verifyPassword("wrong", hash)).toBe(false);
    expect(verifyPassword(password, "scrypt$not-a-real-salt$not-a-real-hash")).toBe(false);
  });
});
