"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import { pgUuid } from "@/lib/ids";
import { normalizePlatform, validateCaption } from "@/lib/platforms/constraints";
import { extractHashtags } from "@/lib/hashtags/extract";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const legacyItemSchema = z.object({
  social_account_id: pgUuid().optional(),
  platform: z.string().max(32).optional(),
  handle: z.string().max(128).optional(),
  content: z.string().min(1).max(7000),
  slot: z.string().datetime(),
  timezone: z.string().max(64).optional(),
});

const legacySchema = z.object({
  organization_id: pgUuid(),
  items: z.array(legacyItemSchema).min(1).max(200),
});

export async function bulkSchedulePosts(input: z.infer<typeof legacySchema>) {
  const payload = legacySchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const membershipRes = await supabase
    .from("memberships")
    .select("role")
    .eq("profile_id", auth.user.id)
    .eq("organization_id", payload.organization_id)
    .maybeSingle();
  if (membershipRes.error || !membershipRes.data) throw new Error("Forbidden");

  const accountsRes = await supabase
    .from("social_accounts")
    .select("id, platform, handle")
    .eq("organization_id", payload.organization_id)
    .limit(500);
  if (accountsRes.error) throw accountsRes.error;

  const accounts = accountsRes.data ?? [];
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const byKey = new Map(
    accounts.map((a) => [`${String(a.platform).toLowerCase()}::${String(a.handle).toLowerCase()}`, a])
  );

  const errors: { index: number; message: string }[] = [];
  const toInsert: {
    organization_id: string;
    author_id: string;
    social_account_id: string;
    status: "scheduled";
    content: string;
    scheduled_for: string;
    timezone: string;
  }[] = [];

  payload.items.forEach((it, idx) => {
    const account =
      (it.social_account_id ? byId.get(it.social_account_id) : null) ||
      (it.platform && it.handle ? byKey.get(`${it.platform.toLowerCase()}::${it.handle.toLowerCase()}`) : null);

    if (!account) {
      errors.push({ index: idx, message: "Account not found" });
      return;
    }

    const platform = normalizePlatform(account.platform);
    const cap = validateCaption(platform, it.content);
    if (!cap.ok) {
      errors.push({ index: idx, message: cap.reason });
      return;
    }

    toInsert.push({
      organization_id: payload.organization_id,
      author_id: auth.user.id,
      social_account_id: account.id,
      status: "scheduled",
      content: it.content,
      scheduled_for: it.slot,
      timezone: it.timezone || "UTC",
    });
  });

  if (toInsert.length === 0) {
    return { created: 0, failed: errors.length, errors };
  }

  const postsRes = await supabase.from("posts").insert(toInsert).select("id, scheduled_for");
  if (postsRes.error) throw postsRes.error;
  const posts = postsRes.data ?? [];

  const schedulesRes = await supabase.from("schedules").insert(
    posts.map((p) => ({
      organization_id: payload.organization_id,
      post_id: p.id,
      slot: p.scheduled_for,
    }))
  );
  if (schedulesRes.error) throw schedulesRes.error;

  await supabase.from("audit_logs").insert({
    organization_id: payload.organization_id,
    actor_id: auth.user.id,
    action: "post.bulk.schedule",
    entity: null,
    meta: { created: posts.length, failed: errors.length },
  });

  revalidatePath("/schedule");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");

  return { created: posts.length, failed: errors.length, errors };
}

const csvRowSchema = z.object({
  platform: z.string().min(2).max(32),
  content: z.string().min(1).max(7000),
  media_url: z.string().url().max(2048).optional().or(z.literal("")),
  scheduled_time: z.string().min(1),
  hashtags: z.string().optional().or(z.literal("")),
});

const importSchema = z.object({
  organization_id: pgUuid(),
  filename: z.string().max(180).optional(),
  rows: z.array(csvRowSchema).min(1).max(500),
});

function parseHashtags(value: string) {
  const raw = value.trim();
  if (!raw) return [];
  const parts = raw.includes(",") ? raw.split(",") : raw.split(/\s+/g);
  return parts
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => t.replace(/^#/, "").toLowerCase())
    .filter(Boolean)
    .slice(0, 20);
}

function parseScheduledTime(value: string) {
  const raw = value.trim();
  const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export async function bulkImportFromCsv(input: z.infer<typeof importSchema>) {
  const payload = importSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const membershipRes = await supabase
    .from("memberships")
    .select("role")
    .eq("profile_id", auth.user.id)
    .eq("organization_id", payload.organization_id)
    .maybeSingle();
  if (membershipRes.error || !membershipRes.data) throw new Error("Forbidden");

  const accountsRes = await supabase
    .from("social_accounts")
    .select("id, platform, handle")
    .eq("organization_id", payload.organization_id)
    .order("created_at", { ascending: true })
    .limit(500);
  if (accountsRes.error) throw accountsRes.error;
  const accounts = accountsRes.data ?? [];

  const byPlatform = new Map<string, { id: string; platform: string; handle: string }>();
  for (const acc of accounts) {
    const key = normalizePlatform(acc.platform);
    if (!byPlatform.has(key)) byPlatform.set(key, acc);
  }

  const importRes = await supabase
    .from("bulk_imports")
    .insert({
      organization_id: payload.organization_id,
      created_by: auth.user.id,
      filename: payload.filename || null,
      total_rows: payload.rows.length,
      created_count: 0,
      failed_count: 0,
    })
    .select("id")
    .single();
  if (importRes.error) throw importRes.error;
  const bulkImportId = importRes.data.id as string;

  const results: {
    index: number;
    status: "scheduled" | "failed";
    message: string;
    post_id?: string;
  }[] = [];

  let created = 0;
  let failed = 0;

  for (let i = 0; i < payload.rows.length; i++) {
    const row = payload.rows[i];
    const platformNorm = normalizePlatform(row.platform);
    const account = byPlatform.get(platformNorm);
    const scheduledIso = parseScheduledTime(row.scheduled_time);

    const hashtagsFromCsv = parseHashtags(row.hashtags || "");
    const hashtagsInContent = extractHashtags(row.content);
    const allHashtags = Array.from(new Set([...hashtagsFromCsv, ...hashtagsInContent])).slice(0, 20);
    const hashtagText = allHashtags.length ? `\n\n${allHashtags.map((t) => `#${t}`).join(" ")}` : "";
    const contentFinal = `${row.content.trim()}${hashtagText}`.trim();

    const rowInsertBase = {
      bulk_import_id: bulkImportId,
      organization_id: payload.organization_id,
      row_index: i,
      platform: platformNorm,
      content: row.content,
      media_url: row.media_url || null,
      scheduled_time: scheduledIso,
      hashtags: allHashtags,
    };

    try {
      if (!account) throw new Error(`No connected account for platform ${row.platform}`);
      if (!scheduledIso) throw new Error("Invalid scheduled_time");

      const cap = validateCaption(platformNorm, contentFinal);
      if (!cap.ok) throw new Error(cap.reason);

      let mediaId: string | null = null;
      const mediaUrl = String(row.media_url || "").trim();
      if (mediaUrl) {
        const mediaRes = await supabase
          .from("media_assets")
          .insert({
            organization_id: payload.organization_id,
            uploaded_by: auth.user.id,
            title: "Bulk upload media",
            url: mediaUrl,
            type: "image",
            tags: ["bulk"],
          })
          .select("id")
          .single();
        if (mediaRes.error) throw mediaRes.error;
        mediaId = mediaRes.data.id as string;
      }

      const postRes = await supabase
        .from("posts")
        .insert({
          organization_id: payload.organization_id,
          author_id: auth.user.id,
          social_account_id: account.id,
          status: "scheduled",
          content: contentFinal,
          media_ids: mediaId ? [mediaId] : [],
          scheduled_for: scheduledIso,
          timezone: "UTC",
        })
        .select("id")
        .single();
      if (postRes.error) throw postRes.error;
      const postId = postRes.data.id as string;

      const scheduleRes = await supabase
        .from("schedules")
        .insert({
          organization_id: payload.organization_id,
          post_id: postId,
          slot: scheduledIso,
        })
        .select("id")
        .single();
      if (scheduleRes.error) throw scheduleRes.error;
      const scheduleId = scheduleRes.data.id as string;

      if (allHashtags.length) {
        const hashtagInsertRes = await supabase
          .from("hashtags")
          .upsert(
            allHashtags.map((tag) => ({
              organization_id: payload.organization_id,
              tag,
            })),
            { onConflict: "organization_id,tag" }
          )
          .select("id, tag");
        if (hashtagInsertRes.error) throw hashtagInsertRes.error;

        const hashtagRows = hashtagInsertRes.data ?? [];
        const postHashtags = hashtagRows.map((h: { id: string }) => ({
          post_id: postId,
          hashtag_id: h.id,
        }));
        const phRes = await supabase.from("post_hashtags").upsert(postHashtags);
        if (phRes.error) throw phRes.error;
      }

      const { error: rowOkErr } = await supabase.from("bulk_import_rows").insert({
        ...rowInsertBase,
        status: "scheduled",
        error_message: null,
        post_id: postId,
        schedule_id: scheduleId,
      });
      if (rowOkErr) throw rowOkErr;

      results.push({ index: i, status: "scheduled", message: "Scheduled", post_id: postId });
      created++;
    } catch (e: unknown) {
      const message =
        e && typeof e === "object" && "message" in e
          ? String((e as { message?: unknown }).message || "Failed")
          : "Failed";

      const { error: rowFailErr } = await supabase.from("bulk_import_rows").insert({
        ...rowInsertBase,
        status: "failed",
        error_message: message,
        post_id: null,
        schedule_id: null,
      });
      if (rowFailErr) throw rowFailErr;

      results.push({ index: i, status: "failed", message });
      failed++;
    }
  }

  await supabase
    .from("bulk_imports")
    .update({ created_count: created, failed_count: failed })
    .eq("id", bulkImportId)
    .eq("organization_id", payload.organization_id);

  await supabase.from("audit_logs").insert({
    organization_id: payload.organization_id,
    actor_id: auth.user.id,
    action: "post.bulk.import",
    entity: bulkImportId,
    meta: { created, failed },
  });

  revalidatePath("/bulk");
  revalidatePath("/schedule");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");

  return { bulk_import_id: bulkImportId, created, failed, results };
}

