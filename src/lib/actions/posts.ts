"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { pgUuid } from "@/lib/ids";

const postSchema = z.object({
  organization_id: pgUuid(),
  campaign_id: pgUuid().optional(),
  author_id: pgUuid(),
  social_account_id: pgUuid().optional(),
  template_id: pgUuid().optional(),
  status: z.enum(["draft", "scheduled", "published", "failed"]).default("draft"),
  content: z.string().min(1),
  media_ids: z.array(pgUuid()).optional(),
  scheduled_for: z.string().datetime().nullable().optional(),
  timezone: z.string().default("UTC"),
});

export async function upsertPost(input: z.infer<typeof postSchema>) {
  const payload = postSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.from("posts").upsert(payload).select().single();
  if (error) throw error;
  revalidatePath("/dashboard");
  revalidatePath("/schedule");
  return data;
}

export async function updatePostStatus(postId: string, status: "draft" | "scheduled" | "published" | "failed") {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("posts").update({ status }).eq("id", postId);
  if (error) throw error;
  revalidatePath("/dashboard");
  revalidatePath("/schedule");
}

export async function deletePost(postId: string) {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("posts").delete().eq("id", postId);
  if (error) throw error;
  revalidatePath("/dashboard");
  revalidatePath("/schedule");
}
