import { createSupabaseServer } from "@/lib/supabase/server";

export async function getActiveOrgId() {
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return null;

  const membershipRes = await supabase
    .from("memberships")
    .select("organization_id, role")
    .eq("profile_id", userId)
    .limit(1)
    .maybeSingle();

  if (membershipRes.error) return null;
  return membershipRes.data?.organization_id ?? null;
}

export async function getActiveRole(orgId: string) {
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return null;

  const membershipRes = await supabase
    .from("memberships")
    .select("role")
    .eq("profile_id", userId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (membershipRes.error) return null;
  return (membershipRes.data?.role as string | undefined) ?? null;
}

