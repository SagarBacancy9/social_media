import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

function getConfig(platform: string) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) return null;

  if (platform === "linkedin") {
    const clientId = process.env.LINKEDIN_CLIENT_ID;
    const scopes = process.env.LINKEDIN_SCOPES || "r_liteprofile r_emailaddress w_member_social";
    if (!clientId) return null;
    return {
      authorizeUrl: "https://www.linkedin.com/oauth/v2/authorization",
      clientId,
      scope: scopes,
      redirectUri: `${origin}/api/oauth/linkedin/callback`,
    };
  }

  // Other platforms require additional setup; keep disabled until configured.
  return null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform } = await params;
  const config = getConfig(platform);
  if (!config) {
    return NextResponse.redirect(new URL("/integrations/connect", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"));
  }

  const state = randomUUID();
  const url = new URL(config.authorizeUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("scope", config.scope);
  url.searchParams.set("state", state);

  return NextResponse.redirect(url);
}

