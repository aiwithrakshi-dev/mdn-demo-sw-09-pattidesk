/*! Patti · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { describe, expect, it } from "vitest";
import {
  emailError,
  invitationPath,
  passwordError,
  safeAuthDestination,
} from "../client/src/lib/auth-validation";

describe("authentication UI boundaries", () => {
  it("validates team email without trimming password values", () => {
    expect(emailError(" owner@manjunatha.demo ")).toBe("");
    expect(emailError("owner")).not.toBe("");
    expect(passwordError("Demo@12345")).toBe("");
    for (const value of [
      "short1",
      "abcdefghijk",
      "123456789012",
      "password123",
      "password1234",
      "qwerty12345",
      "x1".repeat(65),
    ])
      expect(passwordError(value)).not.toBe("");
  });
  it.each([
    "https://evil.test/app",
    "//evil.test/app",
    "/appetite",
    "/administrator",
    "/app/../../outside",
    "/app\\evil.test",
    "javascript:alert(1)",
  ])("rejects unsafe destination %s", value => {
    expect(safeAuthDestination(value)).toBe("/app");
  });
  it("keeps legitimate workspace destinations and honors admin boundary", () => {
    expect(safeAuthDestination("/app/orders?status=review#one")).toBe(
      "/app/orders?status=review#one"
    );
    expect(safeAuthDestination("/admin", false)).toBe("/app");
    expect(safeAuthDestination("/admin", true)).toBe("/admin");
  });
  it("accepts only same-origin, syntactically valid invitation links", () => {
    const token = "a".repeat(64),
      origin = "https://patti.example";
    expect(invitationPath(`/invite/${token}`, origin)).toBe(`/invite/${token}`);
    expect(invitationPath(`${origin}/invite/${token}/`, origin)).toBe(
      `/invite/${token}`
    );
    for (const value of [
      `https://evil.test/invite/${token}`,
      "/invite/short",
      "/app",
      `https://user:pass@patti.example/invite/${token}`,
    ])
      expect(invitationPath(value, origin)).toBeNull();
  });
});
