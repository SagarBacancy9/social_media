"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const schema = z.object({
  full_name: z.string().trim().max(120).optional(),
  avatar_url: z.string().trim().url().max(500).optional().or(z.literal("")),
});

export async function updateProfile(input: z.infer<typeof schema>) {
  const payload = schema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");
  if (!auth.user.email) throw new Error("Email missing");

  const full_name = payload.full_name?.trim() || null;
  const avatar_url = payload.avatar_url?.trim() || null;

  const { error } = await supabase.from("profiles").upsert({
    id: auth.user.id,
    email: auth.user.email,
    full_name,
    avatar_url,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;

  revalidatePath("/settings");
}
