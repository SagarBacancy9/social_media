"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import { pgUuid } from "@/lib/ids";
import { generateShortCode } from "@/lib/short-links/code";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const createSchema = z.object({
  organization_id: pgUuid(),
  long_url: z.string().url().max(2048),
});

const deleteSchema = z.object({
  organization_id: pgUuid(),
  short_link_id: pgUuid(),
});

export async function createShortLink(input: z.infer<typeof createSchema>) {
  const payload = createSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const normalizedUrl = new URL(payload.long_url).toString();

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateShortCode(7);
    const { data, error } = await supabase
      .from("short_links")
      .insert({
        organization_id: payload.organization_id,
        created_by: auth.user.id,
        code,
        long_url: normalizedUrl,
      })
      .select("id, code, long_url, clicks, created_at")
      .single();

    if (!error) {
      revalidatePath("/links");
      return data;
    }

    if (!String(error.message || "").toLowerCase().includes("duplicate")) throw error;
  }

  throw new Error("Failed to generate unique short code");
}

export async function deleteShortLink(input: z.infer<typeof deleteSchema>) {
  const payload = deleteSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("short_links")
    .delete()
    .eq("id", payload.short_link_id)
    .eq("organization_id", payload.organization_id);
  if (error) throw error;

  revalidatePath("/links");
}
