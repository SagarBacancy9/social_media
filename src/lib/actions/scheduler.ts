"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { normalizePlatform, validateCaption } from "@/lib/platforms/constraints";
import { pgUuid } from "@/lib/ids";

const schema = z.object({
  organization_id: pgUuid(),
  social_account_id: pgUuid(),
  template_id: pgUuid().optional(),
  media_url: z.string().url().max(2048).optional(),
  content: z.string().min(1),
  slot: z.string().datetime(),
  timezone: z.string().default("UTC"),
});

export async function createScheduledPost(input: z.infer<typeof schema>) {
  const payload = schema.parse(input);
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

  const accountRes = await supabase
    .from("social_accounts")
    .select("platform")
    .eq("id", payload.social_account_id)
    .eq("organization_id", payload.organization_id)
    .maybeSingle();
  if (accountRes.error) throw accountRes.error;
  const platform = normalizePlatform(accountRes.data?.platform || "");

  const cap = validateCaption(platform, payload.content);
  if (!cap.ok) throw new Error(cap.reason);

  let mediaId: string | null = null;
  if (payload.media_url) {
    const mediaRes = await supabase
      .from("media_assets")
      .insert({
        organization_id: payload.organization_id,
        uploaded_by: auth.user.id,
        title: "Composer media",
        url: payload.media_url,
        type: "image",
        tags: ["composer"],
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
      social_account_id: payload.social_account_id,
      template_id: payload.template_id ?? null,
      status: "scheduled",
      content: payload.content,
      media_ids: mediaId ? [mediaId] : [],
      scheduled_for: payload.slot,
      timezone: payload.timezone,
    })
    .select("id")
    .single();
  if (postRes.error) throw postRes.error;

  const scheduleRes = await supabase.from("schedules").insert({
    organization_id: payload.organization_id,
    post_id: postRes.data.id,
    slot: payload.slot,
  });
  if (scheduleRes.error) throw scheduleRes.error;

  await supabase.from("audit_logs").insert({
    organization_id: payload.organization_id,
    actor_id: auth.user.id,
    action: "post.schedule",
    entity: postRes.data.id,
    meta: { platform },
  });

  revalidatePath("/schedule");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
}
