"use server";

import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { pgUuid } from "@/lib/ids";

const scheduleSchema = z.object({
  id: pgUuid().optional(),
  organization_id: pgUuid(),
  post_id: pgUuid(),
  slot: z.string().datetime(),
  recurrence: z.string().nullable().optional(),
});

export async function upsertSchedule(input: z.infer<typeof scheduleSchema>) {
  const payload = scheduleSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.from("schedules").upsert(payload).select().single();
  if (error) throw error;
  revalidatePath("/schedule");
  revalidatePath("/calendar");
  return data;
}

export async function deleteSchedule(id: string) {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("schedules").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/schedule");
  revalidatePath("/calendar");
}

export async function updateScheduleSlot(id: string, slot: string) {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("schedules").update({ slot }).eq("id", id);
  if (error) throw error;
  revalidatePath("/calendar");
  revalidatePath("/schedule");
}
