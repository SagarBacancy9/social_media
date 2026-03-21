import { StatusBadge } from "@/components/ui/status-badge";
import { Clock3, Sparkles } from "lucide-react";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId, getActiveRole } from "@/lib/org";
import { decidePostApproval, requestPostApproval } from "@/lib/actions/approvals";
import { publishNow } from "@/lib/actions/publish";
import { SchedulerCreateForm } from "@/app/(app)/schedule/create-form";
import { createScheduledPost } from "@/lib/actions/scheduler";
import { suggestHashtags } from "@/lib/actions/hashtags";

type Account = { platform: string; handle: string };
type TemplateRow = {
  id: string;
  title: string;
  body: string;
  category: string | null;
  industry: string | null;
  image_urls: string[] | null;
};
type PostRow = {
  id: string;
  content: string;
  status: "scheduled" | "draft" | "published" | "failed";
  scheduled_for: string | null;
  timezone?: string | null;
  social_accounts?: Account | Account[] | null;
};

export default async function SchedulePage({
  searchParams,
}: {
  searchParams?: Promise<{ highlight?: string }>;
}) {
  const params = (await searchParams) || {};
  const highlight = params.highlight || "";
  const supabase = await createSupabaseServer();
  const orgId = await getActiveOrgId();

  if (!orgId) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        No workspace found for this account.
      </div>
    );
  }

  const role = await getActiveRole(orgId);

  const accountsRes = await supabase
    .from("social_accounts")
    .select("id, platform, handle")
    .eq("organization_id", orgId)
    .order("platform", { ascending: true })
    .limit(50);

  const postsRes = await supabase
    .from("posts")
    .select("id, content, status, scheduled_for, timezone, social_accounts(platform, handle)")
    .eq("organization_id", orgId)
    .in("status", ["scheduled", "draft"])
    .order("scheduled_for", { ascending: true })
    .limit(60);

  const approvalsRes = await supabase
    .from("post_approvals")
    .select("post_id, status")
    .eq("organization_id", orgId);

  const posts = (postsRes.data as unknown as PostRow[] | null) ?? [];
  const approvals = approvalsRes.data ?? [];
  const accounts = accountsRes.data ?? [];

  const templatesRes = await supabase
    .from("templates")
    .select("id, title, body, category, industry, image_urls")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(80);
  const templates = (templatesRes.data as unknown as TemplateRow[] | null) ?? [];

  const rows = posts.map((post) => {
    const account = Array.isArray(post.social_accounts)
      ? post.social_accounts[0]
      : post.social_accounts;
    const approval = approvals.find((a) => a.post_id === post.id)?.status ?? null;
    return {
      id: post.id,
      platform: account?.platform ?? "Social",
      handle: account?.handle ?? "",
      time: post.scheduled_for ? `${post.scheduled_for} (${post.timezone || "UTC"})` : "TBD",
      status: post.status,
      content: post.content,
      approval,
    };
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <Clock3 size={18} className="text-purple-300" />
            Scheduling Queue
          </div>
          <div className="pill border border-purple-400/30 bg-purple-500/20 text-xs text-purple-100">
            Timezone-aware
          </div>
        </div>

        {postsRes.error && (
          <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
            {postsRes.error.message}
          </div>
        )}

        <div className="space-y-3">
          {!postsRes.error && rows.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              No scheduled posts yet.
            </div>
          )}

          {rows.map((post) => (
            <div
              key={post.id}
              className={[
                "flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4",
                highlight && post.id === highlight ? "ring-1 ring-cyan-300/50" : "",
              ].join(" ")}
            >
              <div className="mt-1 flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-cyan-400 text-center text-sm font-semibold text-white">
                {post.platform.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-white">
                    {post.platform}
                    {post.handle ? ` · ${post.handle}` : ""}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={post.status === "draft" ? "draft" : "scheduled"} />
                    {post.approval === "pending" && (
                      <span className="pill border border-amber-200/30 bg-amber-400/20 text-xs font-medium text-amber-200">
                        approval
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-xs text-slate-400">{post.time}</div>
                <p className="mt-2 text-sm text-slate-200">{post.content}</p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {post.approval === "pending" ? (
                    role === "owner" || role === "admin" ? (
                      <>
                        <form
                          action={async () => {
                            "use server";
                            await decidePostApproval({
                              organization_id: orgId,
                              post_id: post.id,
                              decision: "approved",
                            });
                          }}
                        >
                          <button className="pill border border-emerald-200/30 bg-emerald-500/20 text-xs font-semibold text-emerald-100">
                            Approve
                          </button>
                        </form>
                        <form
                          action={async () => {
                            "use server";
                            await decidePostApproval({
                              organization_id: orgId,
                              post_id: post.id,
                              decision: "rejected",
                            });
                          }}
                        >
                          <button className="pill border border-rose-200/30 bg-rose-500/20 text-xs font-semibold text-rose-100">
                            Reject
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="text-xs text-slate-400">Awaiting approval</div>
                    )
                  ) : (
                    <>
                      <form
                        action={async () => {
                          "use server";
                          await publishNow({ organization_id: orgId, post_id: post.id });
                        }}
                      >
                        <button className="pill bg-white/10 text-xs font-semibold text-white hover:bg-white/15">
                          Publish now
                        </button>
                      </form>
                      <form
                        action={async () => {
                          "use server";
                          await requestPostApproval({ organization_id: orgId, post_id: post.id });
                        }}
                      >
                        <button className="pill bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10">
                          Request approval
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <Sparkles size={18} className="text-cyan-300" />
            Create & Schedule
          </div>
          <div className="pill bg-white/10 text-xs text-white">Preview</div>
        </div>
        {accountsRes.error ? (
          <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
            {accountsRes.error.message}
          </div>
        ) : accounts.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
            No accounts connected yet.
          </div>
        ) : (
          <SchedulerCreateForm
            organizationId={orgId}
            accounts={accounts}
            templates={templates}
            onSuggestHashtags={async (input) => {
              "use server";
              return await suggestHashtags(input);
            }}
            onCreate={async (formData) => {
              "use server";
              const organization_id = String(formData.get("organization_id") || "");
              const social_account_id = String(formData.get("social_account_id") || "");
              const content = String(formData.get("content") || "");
              const template_id = String(formData.get("template_id") || "");
              const media_url = String(formData.get("media_url") || "").trim();
              const timezone = String(formData.get("timezone") || "UTC");
              const slot =
                String(formData.get("slot_utc") || "") ||
                new Date(String(formData.get("slot") || "")).toISOString();

              await createScheduledPost({
                organization_id,
                social_account_id,
                content,
                slot,
                timezone,
                ...(template_id ? { template_id } : {}),
                ...(media_url ? { media_url } : {}),
              });
            }}
          />
        )}
      </div>
    </div>
  );
}
