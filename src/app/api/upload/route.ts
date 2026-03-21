import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { randomUUID } from "crypto";

export const runtime = "nodejs";
export const maxDuration = 10;

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const organizationId = formData.get("organization_id") as string | null;

  if (!file || !organizationId) {
    return NextResponse.json({ error: "file and organization_id required" }, { status: 400 });
  }

  const userClient = await createSupabaseServer();
  const { data: auth } = await userClient.auth.getUser();
  if (!auth.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const membership = await userClient
    .from("memberships")
    .select("role")
    .eq("profile_id", auth.user.id)
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (membership.error || !membership.data) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { supabaseUrl, supabaseServiceKey } = getEnv();
  if (!supabaseUrl || !supabaseServiceKey) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const path = `${organizationId}/${randomUUID()}-${file.name}`;

  const { error: uploadError } = await supabase.storage.from("media").upload(path, buffer, {
    contentType: file.type,
    upsert: true,
  });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage.from("media").getPublicUrl(path);

  const insertPayload = {
    organization_id: organizationId,
    uploaded_by: auth.user.id,
    title: file.name,
    url: publicUrl,
    storage_path: path,
    type: file.type.startsWith("video") ? "video" : "image",
    tags: [],
  };

  let insertError = (await supabase.from("media_assets").insert(insertPayload)).error;
  if (insertError && /storage_path/i.test(insertError.message)) {
    const fallback = { ...(insertPayload as unknown as Record<string, unknown>) };
    delete fallback.storage_path;
    insertError = (await supabase.from("media_assets").insert(fallback)).error;
  }

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ url: publicUrl, path });
}
