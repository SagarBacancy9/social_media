"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import { pgUuid } from "@/lib/ids";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const createMentionSchema = z.object({
  organization_id: pgUuid(),
  social_account_id: pgUuid().optional(),
  platform: z.string().min(2).max(32),
  sender_handle: z.string().max(128).optional(),
  content: z.string().min(1).max(2000),
  occurred_at: z.string().datetime().optional(),
});

const createDmSchema = z.object({
  organization_id: pgUuid(),
  social_account_id: pgUuid().optional(),
  platform: z.string().min(2).max(32),
  sender_handle: z.string().max(128).optional(),
  content: z.string().min(1).max(2000),
  occurred_at: z.string().datetime().optional(),
});

const resolveSchema = z.object({
  organization_id: pgUuid(),
  id: pgUuid(),
});

export async function createMention(input: z.infer<typeof createMentionSchema>) {
  const payload = createMentionSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase.from("mentions").insert({
    organization_id: payload.organization_id,
    social_account_id: payload.social_account_id ?? null,
    platform: payload.platform,
    sender_handle: payload.sender_handle ?? null,
    content: payload.content,
    occurred_at: payload.occurred_at ?? new Date().toISOString(),
    status: "open",
  });
  if (error) throw error;

  revalidatePath("/engagement");
}

export async function createDirectMessage(input: z.infer<typeof createDmSchema>) {
  const payload = createDmSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase.from("direct_messages").insert({
    organization_id: payload.organization_id,
    social_account_id: payload.social_account_id ?? null,
    platform: payload.platform,
    sender_handle: payload.sender_handle ?? null,
    content: payload.content,
    occurred_at: payload.occurred_at ?? new Date().toISOString(),
    status: "open",
  });
  if (error) throw error;

  revalidatePath("/engagement");
}

export async function resolveMention(input: z.infer<typeof resolveSchema>) {
  const payload = resolveSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("mentions")
    .update({ status: "resolved", resolved_at: new Date().toISOString() })
    .eq("id", payload.id)
    .eq("organization_id", payload.organization_id);
  if (error) throw error;

  revalidatePath("/engagement");
}

export async function resolveDirectMessage(input: z.infer<typeof resolveSchema>) {
  const payload = resolveSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("direct_messages")
    .update({ status: "resolved", resolved_at: new Date().toISOString() })
    .eq("id", payload.id)
    .eq("organization_id", payload.organization_id);
  if (error) throw error;

  revalidatePath("/engagement");
}

