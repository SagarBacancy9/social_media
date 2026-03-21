import { beforeEach, describe, expect, it, vi } from "vitest";

type Ctx = {
  membershipRole: string | null;
  accounts: { id: string; platform: string; handle: string }[];
  inserts: Record<string, unknown[]>;
  upserts: Record<string, unknown[]>;
};

function makeMockSupabase(ctx: Ctx) {
  const auth = {
    getUser: vi.fn(async () => ({ data: { user: { id: "user-1", email: "user@example.com" } } })),
  };

  const from = vi.fn((table: string) => {
    const recordInsert = (values: unknown) => {
      const arr = ctx.inserts[table] || (ctx.inserts[table] = []);
      arr.push(values);
    };
    const recordUpsert = (values: unknown) => {
      const arr = ctx.upserts[table] || (ctx.upserts[table] = []);
      arr.push(values);
    };

    if (table === "memberships") {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: ctx.membershipRole ? { role: ctx.membershipRole } : null,
                error: null,
              }),
            }),
          }),
        }),
      };
    }

    if (table === "social_accounts") {
      return {
        select: () => ({
          eq: () => ({
            order: () => ({
              limit: async () => ({ data: ctx.accounts, error: null }),
            }),
          }),
        }),
      };
    }

    if (table === "bulk_imports") {
      return {
        insert: (values: unknown) => {
          recordInsert(values);
          return {
            select: () => ({
              single: async () => ({ data: { id: "import-1" }, error: null }),
            }),
          };
        },
        update: (values: unknown) => {
          recordInsert({ update: values });
          return {
            eq: () => ({
              eq: async () => ({ error: null }),
            }),
          };
        },
      };
    }

    if (table === "bulk_import_rows") {
      return {
        insert: async (values: unknown) => {
          recordInsert(values);
          return { error: null };
        },
      };
    }

    if (table === "media_assets") {
      return {
        insert: (values: unknown) => {
          recordInsert(values);
          return {
            select: () => ({
              single: async () => ({ data: { id: "media-1" }, error: null }),
            }),
          };
        },
      };
    }

    if (table === "posts") {
      return {
        insert: (values: unknown) => {
          recordInsert(values);
          return {
            select: () => ({
              single: async () => ({ data: { id: "post-1" }, error: null }),
            }),
          };
        },
      };
    }

    if (table === "schedules") {
      return {
        insert: (values: unknown) => {
          recordInsert(values);
          return {
            select: () => ({
              single: async () => ({ data: { id: "schedule-1" }, error: null }),
            }),
          };
        },
      };
    }

    if (table === "hashtags") {
      return {
        upsert: (values: unknown) => {
          recordUpsert(values);
          const tags = (Array.isArray(values) ? values : []) as { tag: string }[];
          return {
            select: async () => ({
              data: tags.map((t, idx: number) => ({ id: `hashtag-${idx}`, tag: t.tag })),
              error: null,
            }),
          };
        },
      };
    }

    if (table === "post_hashtags") {
      return {
        upsert: async (values: unknown) => {
          recordUpsert(values);
          return { error: null };
        },
      };
    }

    if (table === "audit_logs") {
      return {
        insert: async (values: unknown) => {
          recordInsert(values);
          return { error: null };
        },
      };
    }

    throw new Error(`Unexpected table ${table}`);
  });

  return { auth, from };
}

const mockCtx: Ctx = {
  membershipRole: "owner",
  accounts: [],
  inserts: {},
  upserts: {},
};

const mockSupabase = makeMockSupabase(mockCtx);

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServer: async () => mockSupabase,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { bulkImportFromCsv } from "@/lib/actions/bulk";

describe("bulkImportFromCsv (integration-ish)", () => {
  beforeEach(() => {
    mockCtx.membershipRole = "owner";
    mockCtx.accounts = [];
    mockCtx.inserts = {};
    mockCtx.upserts = {};
    mockSupabase.from.mockClear();
    mockSupabase.auth.getUser.mockClear();
  });

  it("records failed row when platform not connected", async () => {
    const res = await bulkImportFromCsv({
      organization_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      filename: "bulk.csv",
      rows: [
        {
          platform: "twitter",
          content: "Hello world",
          media_url: "",
          scheduled_time: "2026-03-20T10:00",
          hashtags: "demo",
        },
      ],
    });

    expect(res.created).toBe(0);
    expect(res.failed).toBe(1);
    expect(res.results[0]?.status).toBe("failed");
    expect(String(res.results[0]?.message)).toMatch(/No connected account/i);
    expect(mockCtx.inserts.bulk_imports).toBeTruthy();
    expect(mockCtx.inserts.bulk_import_rows).toBeTruthy();
  });

  it("schedules row when platform connected", async () => {
    mockCtx.accounts = [{ id: "acc-1", platform: "twitter", handle: "@pulse" }];

    const res = await bulkImportFromCsv({
      organization_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      filename: "bulk.csv",
      rows: [
        {
          platform: "twitter",
          content: "Shipping updates",
          media_url: "",
          scheduled_time: "2026-03-20T10:00",
          hashtags: "product,updates",
        },
      ],
    });

    expect(res.created).toBe(1);
    expect(res.failed).toBe(0);
    expect(res.results[0]?.status).toBe("scheduled");
    expect(mockCtx.inserts.posts).toBeTruthy();
    expect(mockCtx.inserts.schedules).toBeTruthy();
    expect(mockCtx.upserts.hashtags).toBeTruthy();
    expect(mockCtx.upserts.post_hashtags).toBeTruthy();
  });
});
