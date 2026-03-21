import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  if (!origin || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/integrations", origin || "http://localhost:3000"));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/integrations", origin));

  const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: `${origin}/api/oauth/linkedin/callback`,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  const tokenJson = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  const accessToken = tokenJson.access_token;
  const expiresIn = tokenJson.expires_in;
  if (!accessToken) return NextResponse.redirect(new URL("/integrations", origin));

  const userClient = await createSupabaseServer();
  const { data: auth } = await userClient.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL("/login", origin));

  const membershipRes = await userClient
    .from("memberships")
    .select("organization_id")
    .eq("profile_id", auth.user.id)
    .limit(1)
    .maybeSingle();
  const orgId = membershipRes.data?.organization_id;
  if (!orgId) return NextResponse.redirect(new URL("/integrations?error=no_workspace", origin));

  const { supabaseUrl, supabaseServiceKey } = getEnv();
  const admin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  await admin.from("social_accounts").upsert(
    {
      organization_id: orgId,
      platform: "linkedin",
      handle: "LinkedIn",
      status: "connected",
      access_token: accessToken,
      token_expires_at: expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
      scopes: (process.env.LINKEDIN_SCOPES || "").split(" ").filter(Boolean),
    },
    { onConflict: "organization_id,platform,handle" }
  );

  return NextResponse.redirect(new URL("/integrations", origin));
}
