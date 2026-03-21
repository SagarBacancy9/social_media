import { describe, expect, it } from "vitest";
import { normalizeHeader, parseDateToIso } from "@/lib/bulk/csv";

describe("normalizeHeader", () => {
  it("normalizes spaces and case", () => {
    expect(normalizeHeader("Scheduled For")).toBe("scheduled_for");
  });
});

describe("parseDateToIso", () => {
  it("parses ISO", () => {
    const iso = "2026-03-20T10:00:00Z";
    expect(parseDateToIso(iso)).toBe("2026-03-20T10:00:00.000Z");
  });

  it("parses local-like timestamp", () => {
    const out = parseDateToIso("2026-03-20 10:00");
    expect(out).not.toBeNull();
    expect(out).toMatch(/2026-03-20T/);
  });

  it("rejects invalid", () => {
    expect(parseDateToIso("nope")).toBeNull();
  });
});

