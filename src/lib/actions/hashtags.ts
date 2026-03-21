"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import { pgUuid } from "@/lib/ids";
import { extractHashtags, extractKeywords } from "@/lib/hashtags/extract";
import { z } from "zod";

const schema = z.object({
  organization_id: pgUuid(),
  content: z.string().min(1).max(7000),
});

export async function suggestHashtags(input: z.infer<typeof schema>) {
  const payload = schema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const existing = new Set(extractHashtags(payload.content));

  const trendingRes = await supabase.rpc("trending_hashtags", {
    org_id: payload.organization_id,
    days: 30,
    lim: 25,
  });
  const trending = (trendingRes.data as { tag: string; uses: number }[] | null) ?? [];

  const keywords = extractKeywords(payload.content);
  const keywordSet = new Set(keywords);

  const matchesRes = keywordSet.size
    ? await supabase
        .from("hashtags")
        .select("tag")
        .eq("organization_id", payload.organization_id)
        .in(
          "tag",
          Array.from(keywordSet).slice(0, 40)
        )
        .limit(40)
    : { data: [], error: null };
  if (matchesRes.error) throw matchesRes.error;

  const suggestions = [
    ...trending.map((t) => t.tag),
    ...(matchesRes.data || []).map((r) => r.tag),
    ...keywords.slice(0, 10),
  ]
    .map((t) => String(t || "").replace(/^#/, "").toLowerCase())
    .filter(Boolean)
    .filter((t) => !existing.has(t));

  const uniq: string[] = [];
  const seen = new Set<string>();
  for (const t of suggestions) {
    if (seen.has(t)) continue;
    seen.add(t);
    uniq.push(t);
    if (uniq.length >= 12) break;
  }

  return uniq.map((t) => `#${t}`);
}

