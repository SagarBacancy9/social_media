import { describe, expect, it } from "vitest";
import { base62, generateShortCode } from "@/lib/short-links/code";

describe("base62", () => {
  it("encodes bytes", () => {
    const buf = Buffer.from("ff", "hex");
    expect(base62(buf)).toBeTypeOf("string");
    expect(base62(buf).length).toBeGreaterThan(0);
  });
});

describe("generateShortCode", () => {
  it("generates requested length", () => {
    const code = generateShortCode(7);
    expect(code).toHaveLength(7);
  });
});

