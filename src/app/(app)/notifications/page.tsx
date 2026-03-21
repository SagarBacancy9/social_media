import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import { BellDot } from "lucide-react";

type AuditRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string | null;
  meta: unknown;
  created_at: string;
};

export default async function NotificationsPage() {
  const orgId = await getActiveOrgId();
  if (!orgId) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        No workspace found for this account.
      </div>
    );
  }

  const supabase = await createSupabaseServer();
  const [activityRes, approvalsRes] = await Promise.all([
    supabase
      .from("audit_logs")
      .select("id, actor_id, action, entity, meta, created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("post_approvals")
      .select("id, post_id, status, requested_at")
      .eq("organization_id", orgId)
      .eq("status", "pending")
      .order("requested_at", { ascending: false })
      .limit(20),
  ]);

  const activity = (activityRes.data as unknown as AuditRow[] | null) ?? [];
  const approvals = approvalsRes.data ?? [];

  const actorIds = Array.from(new Set(activity.map((a) => a.actor_id).filter(Boolean))) as string[];
  const profilesRes = actorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", actorIds)
    : { data: [], error: null };
  const actorMap = new Map(
    (profilesRes.data || []).map((p) => [p.id, p.full_name || p.email || "Member"])
  );

  const friendlyAction = (action: string) => {
    if (action === "post.schedule") return "Scheduled a post";
    if (action === "post.published") return "Published a post";
    if (action === "media.upload") return "Added media";
    if (action.includes("failed")) return "Action failed";
    if (action.startsWith("job.")) return action.replaceAll(".", " ");
    return action.replaceAll(".", " ");
  };

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <BellDot size={18} className="text-purple-300" />
          Notifications
        </div>
        <div className="pill bg-white/10 px-3 text-xs text-white">
          Pending approvals: <span className="text-slate-200">{approvals.length}</span>
        </div>
      </div>

      {(activityRes.error || approvalsRes.error) && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {activityRes.error?.message || approvalsRes.error?.message}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Activity</div>
          <div className="space-y-2">
            {activity.length === 0 && !activityRes.error && (
              <div className="text-sm text-slate-300">No recent activity.</div>
            )}
            {activity.map((item) => {
              const actor = item.actor_id ? actorMap.get(item.actor_id) : null;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                >
                  <div className="text-sm text-white">
                    <span className="font-semibold">{actor || "System"}</span>{" "}
                    <span className="text-slate-200">{friendlyAction(item.action)}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {new Date(item.created_at).toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Approvals</div>
          <div className="space-y-2">
            {approvals.length === 0 && !approvalsRes.error && (
              <div className="text-sm text-slate-300">No approvals waiting.</div>
            )}
            {approvals.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">
                    Post approval requested
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {a.requested_at ? new Date(a.requested_at).toLocaleString() : ""}
                  </div>
                </div>
                <span className="pill bg-amber-500/15 px-2 text-[11px] text-amber-100">
                  pending
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

