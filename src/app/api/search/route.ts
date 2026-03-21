import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim();
  if (!q || q.length < 2) return NextResponse.json({ posts: [], templates: [], media: [], links: [] });

  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const membershipRes = await supabase
    .from("memberships")
    .select("organization_id")
    .eq("profile_id", auth.user.id)
    .limit(1)
    .maybeSingle();
  const orgId = membershipRes.data?.organization_id;
  if (!orgId) return NextResponse.json({ posts: [], templates: [], media: [], links: [] });

  const like = `%${q}%`;

  const [postsRes, templatesRes, mediaRes, linksRes] = await Promise.all([
    supabase
      .from("posts")
      .select("id, content, status, scheduled_for")
      .eq("organization_id", orgId)
      .ilike("content", like)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("templates")
      .select("id, title, body")
      .eq("organization_id", orgId)
      .or(`title.ilike.${like},body.ilike.${like}`)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("media_assets")
      .select("id, title, url")
      .eq("organization_id", orgId)
      .or(`title.ilike.${like}`)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("short_links")
      .select("id, code, long_url, clicks")
      .eq("organization_id", orgId)
      .or(`code.ilike.${like},long_url.ilike.${like}`)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  if (postsRes.error) return NextResponse.json({ error: postsRes.error.message }, { status: 500 });
  if (templatesRes.error) return NextResponse.json({ error: templatesRes.error.message }, { status: 500 });
  if (mediaRes.error) return NextResponse.json({ error: mediaRes.error.message }, { status: 500 });
  if (linksRes.error) return NextResponse.json({ error: linksRes.error.message }, { status: 500 });

  return NextResponse.json({
    posts: postsRes.data || [],
    templates: templatesRes.data || [],
    media: mediaRes.data || [],
    links: linksRes.data || [],
  });
}

