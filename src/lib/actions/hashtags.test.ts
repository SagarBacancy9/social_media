import { describe, expect, it, vi, beforeEach } from "vitest";

const mockSupabase = {
  auth: {
    getUser: vi.fn(async () => ({ data: { user: { id: "user-1" } } })),
  },
  rpc: vi.fn(async () => ({ data: [{ tag: "marketing", uses: 10 }, { tag: "growth", uses: 8 }], error: null })),
  from: vi.fn(),
};

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServer: async () => mockSupabase,
}));

import { suggestHashtags } from "@/lib/actions/hashtags";

describe("suggestHashtags (integration-ish)", () => {
  beforeEach(() => {
    mockSupabase.rpc.mockClear();
    mockSupabase.from.mockClear();
  });

  it("returns tags not already present", async () => {
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === "hashtags") {
        return {
          select: () => ({
            eq: () => ({
              in: () => ({
                limit: async () => ({ data: [{ tag: "tips" }], error: null }),
              }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table ${table}`);
    });

    const res = await suggestHashtags({
      organization_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      content: "Weekly tips for growth #marketing",
    });

    expect(res.some((t) => t.toLowerCase() === "#marketing")).toBe(false);
    expect(res.length).toBeGreaterThan(0);
  });
});

