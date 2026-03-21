"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { pgUuid } from "@/lib/ids";

const requestSchema = z.object({
  organization_id: pgUuid(),
  post_id: pgUuid(),
  note: z.string().max(500).optional(),
});

export async function requestPostApproval(input: z.infer<typeof requestSchema>) {
  const payload = requestSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase.from("post_approvals").upsert(
    {
      organization_id: payload.organization_id,
      post_id: payload.post_id,
      requested_by: auth.user.id,
      status: "pending",
      note: payload.note || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "post_id" }
  );
  if (error) throw error;

  revalidatePath("/schedule");
  revalidatePath("/dashboard");
}

const decideSchema = z.object({
  organization_id: pgUuid(),
  post_id: pgUuid(),
  decision: z.enum(["approved", "rejected"]),
  note: z.string().max(500).optional(),
});

export async function decidePostApproval(input: z.infer<typeof decideSchema>) {
  const payload = decideSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("post_approvals")
    .update({
      status: payload.decision,
      decided_by: auth.user.id,
      note: payload.note || null,
      updated_at: new Date().toISOString(),
    })
    .eq("post_id", payload.post_id)
    .eq("organization_id", payload.organization_id);
  if (error) throw error;

  revalidatePath("/schedule");
  revalidatePath("/dashboard");
}
