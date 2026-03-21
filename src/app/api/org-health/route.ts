import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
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
  if (!orgId) return NextResponse.json({ queue: 0, approvals: 0 });

  const [queueRes, approvalsRes] = await Promise.all([
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .in("status", ["scheduled", "draft"]),
    supabase
      .from("post_approvals")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .eq("status", "pending"),
  ]);

  if (queueRes.error) return NextResponse.json({ error: queueRes.error.message }, { status: 500 });
  if (approvalsRes.error) return NextResponse.json({ error: approvalsRes.error.message }, { status: 500 });

  return NextResponse.json({
    queue: queueRes.count || 0,
    approvals: approvalsRes.count || 0,
  });
}

