import { describe, expect, it } from "vitest";
import { extractHashtags, extractKeywords } from "@/lib/hashtags/extract";

describe("extractHashtags", () => {
  it("extracts and deduplicates hashtags", () => {
    expect(extractHashtags("Hello #World #world #next_js!")).toEqual([
      "world",
      "next_js",
    ]);
  });
});

describe("extractKeywords", () => {
  it("removes urls and hashtags", () => {
    const out = extractKeywords("Read https://example.com #Hello world tips for teams");
    expect(out).toContain("world");
    expect(out).toContain("tips");
    expect(out.some((t) => t.includes("http"))).toBe(false);
    expect(out.some((t) => t.includes("#"))).toBe(false);
  });
});

