import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";
import { createHash } from "crypto";

export const runtime = "nodejs";

function hashIp(ip: string, salt: string) {
  const h = createHash("sha256");
  h.update(`${salt}:${ip}`);
  return h.digest("hex").slice(0, 32);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { supabaseUrl, supabaseServiceKey, shortlinkSalt } = getEnv();
  if (!supabaseUrl || !supabaseServiceKey) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const code = (await params).code;
  const admin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const linkRes = await admin
    .from("short_links")
    .select("id, organization_id, long_url, clicks")
    .eq("code", code)
    .maybeSingle();

  if (linkRes.error || !linkRes.data) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "";
  const ipHash = ip ? hashIp(ip, shortlinkSalt || "pulse") : null;

  const referer = request.headers.get("referer");
  const userAgent = request.headers.get("user-agent");

  await admin.from("short_link_clicks").insert({
    organization_id: linkRes.data.organization_id,
    short_link_id: linkRes.data.id,
    referer,
    user_agent: userAgent,
    ip_hash: ipHash,
  });

  await admin
    .from("short_links")
    .update({
      clicks: Number(linkRes.data.clicks || 0) + 1,
      last_clicked_at: new Date().toISOString(),
    })
    .eq("id", linkRes.data.id);

  return NextResponse.redirect(linkRes.data.long_url);
}

