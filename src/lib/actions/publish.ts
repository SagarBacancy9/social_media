"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { normalizePlatform, validateCaption } from "@/lib/platforms/constraints";
import { revalidatePath } from "next/cache";
import { pgUuid } from "@/lib/ids";

const publishSchema = z.object({
  organization_id: pgUuid(),
  post_id: pgUuid(),
});

export async function publishNow(input: z.infer<typeof publishSchema>) {
  const payload = publishSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const postRes = await supabase
    .from("posts")
    .select("id, content, status, social_accounts(platform, handle), organization_id")
    .eq("id", payload.post_id)
    .eq("organization_id", payload.organization_id)
    .maybeSingle();
  if (postRes.error) throw postRes.error;
  if (!postRes.data) throw new Error("Post not found");

  type PostRow = {
    id: string;
    content: string;
    status: string;
    social_accounts?:
      | { platform?: string | null; handle?: string | null }
      | { platform?: string | null; handle?: string | null }[]
      | null;
  };
  const post = postRes.data as unknown as PostRow;

  const approvalRes = await supabase
    .from("post_approvals")
    .select("status")
    .eq("post_id", payload.post_id)
    .eq("organization_id", payload.organization_id)
    .maybeSingle();

  if (approvalRes.data?.status === "pending") {
    throw new Error("Post requires approval");
  }
  if (approvalRes.data?.status === "rejected") {
    throw new Error("Post was rejected");
  }

  const platform = normalizePlatform(
    Array.isArray(post.social_accounts)
      ? post.social_accounts[0]?.platform
      : post.social_accounts?.platform
  );

  const capCheck = validateCaption(platform, post.content);
  if (!capCheck.ok) {
    await supabase
      .from("posts")
      .update({ status: "failed" })
      .eq("id", payload.post_id)
      .eq("organization_id", payload.organization_id);
    await supabase.from("audit_logs").insert({
      organization_id: payload.organization_id,
      actor_id: auth.user.id,
      action: "post.publish.failed",
      entity: payload.post_id,
      meta: { reason: capCheck.reason, platform },
    });
    revalidatePath("/schedule");
    revalidatePath("/dashboard");
    throw new Error(capCheck.reason);
  }

  const now = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("posts")
    .update({ status: "published", published_at: now })
    .eq("id", payload.post_id)
    .eq("organization_id", payload.organization_id);
  if (updateError) throw updateError;

  await supabase.from("audit_logs").insert({
    organization_id: payload.organization_id,
    actor_id: auth.user.id,
    action: "post.published",
    entity: payload.post_id,
    meta: { platform },
  });

  await supabase.from("analytics_events").insert([
    { organization_id: payload.organization_id, post_id: payload.post_id, metric: "impressions", value: 1000, recorded_at: now },
    { organization_id: payload.organization_id, post_id: payload.post_id, metric: "engagements", value: 120, recorded_at: now },
    { organization_id: payload.organization_id, post_id: payload.post_id, metric: "clicks", value: 40, recorded_at: now },
  ]);

  revalidatePath("/schedule");
  revalidatePath("/dashboard");
}
