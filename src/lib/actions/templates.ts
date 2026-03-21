"use server";

import { createSupabaseServer } from "@/lib/supabase/server";
import { pgUuid } from "@/lib/ids";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const createSchema = z.object({
  organization_id: pgUuid(),
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(7000),
  category: z.string().max(60).optional(),
  industry: z.string().max(60).optional(),
  image_urls: z.array(z.string().url().max(2048)).optional(),
  tags: z.array(z.string().max(32)).optional(),
});

const updateSchema = z.object({
  organization_id: pgUuid(),
  template_id: pgUuid(),
  title: z.string().min(1).max(120).optional(),
  body: z.string().min(1).max(7000).optional(),
  category: z.string().max(60).nullable().optional(),
  industry: z.string().max(60).nullable().optional(),
  image_urls: z.array(z.string().url().max(2048)).nullable().optional(),
  tags: z.array(z.string().max(32)).nullable().optional(),
});

const deleteSchema = z.object({
  organization_id: pgUuid(),
  template_id: pgUuid(),
});

export async function createTemplate(input: z.infer<typeof createSchema>) {
  const payload = createSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase.from("templates").insert({
    organization_id: payload.organization_id,
    title: payload.title,
    body: payload.body,
    category: payload.category || null,
    industry: payload.industry || null,
    image_urls: payload.image_urls || [],
    tags: payload.tags || [],
    created_by: auth.user.id,
  });
  if (error) throw error;

  revalidatePath("/templates");
  revalidatePath("/schedule");
}

export async function updateTemplate(input: z.infer<typeof updateSchema>) {
  const payload = updateSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("templates")
    .update({
      ...(payload.title !== undefined ? { title: payload.title } : {}),
      ...(payload.body !== undefined ? { body: payload.body } : {}),
      ...(payload.category !== undefined ? { category: payload.category } : {}),
      ...(payload.industry !== undefined ? { industry: payload.industry } : {}),
      ...(payload.image_urls !== undefined ? { image_urls: payload.image_urls } : {}),
      ...(payload.tags !== undefined ? { tags: payload.tags } : {}),
    })
    .eq("id", payload.template_id)
    .eq("organization_id", payload.organization_id);
  if (error) throw error;

  revalidatePath("/templates");
  revalidatePath("/schedule");
}

export async function deleteTemplate(input: z.infer<typeof deleteSchema>) {
  const payload = deleteSchema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("templates")
    .delete()
    .eq("id", payload.template_id)
    .eq("organization_id", payload.organization_id);
  if (error) throw error;

  revalidatePath("/templates");
  revalidatePath("/schedule");
}

export async function installStarterTemplates(input: { organization_id: string }) {
  const orgId = pgUuid().parse(input.organization_id);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const templates = [
    {
      title: "Product Launch",
      category: "Announcement",
      industry: "SaaS",
      body: "We just shipped {feature}. Here's what's new:\n\n• {benefit_1}\n• {benefit_2}\n\nTry it now: {link}",
      tags: ["launch", "product"],
      image_urls: ["https://images.unsplash.com/photo-1556155092-8707de31f9c4"],
    },
    {
      title: "Behind The Scenes",
      category: "Story",
      industry: "Creator",
      body: "Behind the scenes of {project} — what worked, what didn't, and what we'd do differently next time.",
      tags: ["bts", "story"],
      image_urls: ["https://images.unsplash.com/photo-1521737604893-d14cc237f11d"],
    },
    {
      title: "Weekly Tips",
      category: "Education",
      industry: "Marketing",
      body: "3 quick tips to improve {topic}:\n\n1) {tip_1}\n2) {tip_2}\n3) {tip_3}",
      tags: ["tips", "weekly"],
      image_urls: ["https://images.unsplash.com/photo-1553877522-43269d4ea984"],
    },
    {
      title: "Customer Win",
      category: "Social Proof",
      industry: "Ecommerce",
      body: "Customer spotlight: {customer} achieved {result} in {timeframe}.\n\nHere's how: {steps}",
      tags: ["case-study", "customers"],
      image_urls: ["https://images.unsplash.com/photo-1554774853-b414d3e16c31"],
    },
    {
      title: "Event Promo",
      category: "Promotion",
      industry: "Events",
      body: "Join us for {event} on {date}.\n\nWhat you'll learn:\n• {point_1}\n• {point_2}\n\nRegister: {link}",
      tags: ["event", "promo"],
      image_urls: ["https://images.unsplash.com/photo-1515169067868-5387ec356754"],
    },
  ];

  const { error } = await supabase.from("templates").insert(
    templates.map((t) => ({
      organization_id: orgId,
      title: t.title,
      body: t.body,
      category: t.category,
      industry: t.industry,
      tags: t.tags,
      image_urls: t.image_urls,
      created_by: auth.user?.id ?? null,
    }))
  );
  if (error) throw error;

  revalidatePath("/templates");
  revalidatePath("/schedule");
}
