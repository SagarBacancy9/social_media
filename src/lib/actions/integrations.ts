"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { pgUuid } from "@/lib/ids";

const tokenSchema = z.object({
  social_account_id: pgUuid(),
  access_token: z.string(),
  refresh_token: z.string().optional(),
  token_expires_at: z.string().datetime().optional(),
  scopes: z.array(z.string()).optional(),
});

export async function storeTokens(input: z.infer<typeof tokenSchema>) {
  const payload = tokenSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("social_accounts")
    .update({
      access_token: payload.access_token,
      refresh_token: payload.refresh_token,
      token_expires_at: payload.token_expires_at,
      scopes: payload.scopes,
    })
    .eq("id", payload.social_account_id);
  if (error) throw error;
  revalidatePath("/integrations");
}

export async function disconnectAccount(socialAccountId: string) {
  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("social_accounts")
    .update({
      access_token: null,
      refresh_token: null,
      token_expires_at: null,
      scopes: null,
      status: "disconnected",
    })
    .eq("id", socialAccountId);
  if (error) throw error;
  revalidatePath("/integrations");
}
