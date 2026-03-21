import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import Link from "next/link";
import { MessageSquareText, AtSign, Inbox, CheckCircle2 } from "lucide-react";
import { createDirectMessage, createMention, resolveDirectMessage, resolveMention } from "@/lib/actions/engagement";

type Tab = "comments" | "mentions" | "dms";
type Status = "open" | "resolved";

type MentionRow = {
  id: string;
  platform: string;
  sender_handle: string | null;
  content: string;
  occurred_at: string;
  status: Status;
};

type DmRow = MentionRow;

type QueryError = { message: string };
type QueryResult<T> = { data: T[] | null; error: QueryError | null };

type CommentRow = {
  id: string;
  content: string;
  created_at: string;
  post: {
    content: string;
    social_accounts?:
      | { platform: string; handle: string }
      | { platform: string; handle: string }[]
      | null;
  } | null;
};

export default async function EngagementPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string; status?: string }>;
}) {
  const params = (await searchParams) || {};
  const tab: Tab =
    params.tab === "mentions" || params.tab === "dms" ? (params.tab as Tab) : "comments";
  const status: Status = params.status === "resolved" ? "resolved" : "open";

  const supabase = await createSupabaseServer();
  const orgId = await getActiveOrgId();
  if (!orgId) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        No workspace found for this account.
      </div>
    );
  }

  const tabLink = (t: Tab) => `/engagement?tab=${t}&status=${status}`;
  const statusLink = (s: Status) => `/engagement?tab=${tab}&status=${s}`;

  const mentionsRes: QueryResult<MentionRow> =
    tab === "mentions"
      ? ((await supabase
          .from("mentions")
          .select("id, platform, sender_handle, content, occurred_at, status")
          .eq("organization_id", orgId)
          .eq("status", status)
          .order("occurred_at", { ascending: false })
          .limit(200)) as unknown as QueryResult<MentionRow>)
      : { data: [], error: null };

  const dmsRes: QueryResult<DmRow> =
    tab === "dms"
      ? ((await supabase
          .from("direct_messages")
          .select("id, platform, sender_handle, content, occurred_at, status")
          .eq("organization_id", orgId)
          .eq("status", status)
          .order("occurred_at", { ascending: false })
          .limit(200)) as unknown as QueryResult<DmRow>)
      : { data: [], error: null };

  const commentsRes: QueryResult<CommentRow> =
    tab === "comments"
      ? ((await supabase
          .from("comments")
          .select(
            "id, content, created_at, post:posts!inner(organization_id, content, social_accounts(platform, handle))"
          )
          .eq("post.organization_id", orgId)
          .order("created_at", { ascending: false })
          .limit(200)) as unknown as QueryResult<CommentRow>)
      : { data: [], error: null };

  const mentions = mentionsRes.data ?? [];
  const dms = dmsRes.data ?? [];
  const comments = commentsRes.data ?? [];

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <MessageSquareText size={18} className="text-cyan-300" />
          Engagement
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-full border border-white/10 bg-white/5 p-1 text-xs">
            <Link
              href={statusLink("open")}
              className={`pill px-3 ${status === "open" ? "bg-white/15 text-white" : "bg-transparent text-slate-300"}`}
            >
              Open
            </Link>
            <Link
              href={statusLink("resolved")}
              className={`pill px-3 ${status === "resolved" ? "bg-white/15 text-white" : "bg-transparent text-slate-300"}`}
            >
              Resolved
            </Link>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link
          href={tabLink("comments")}
          className={`pill px-3 text-xs ${tab === "comments" ? "bg-white/15 text-white" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}
        >
          Comments
        </Link>
        <Link
          href={tabLink("mentions")}
          className={`pill px-3 text-xs ${tab === "mentions" ? "bg-white/15 text-white" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}
        >
          Mentions
        </Link>
        <Link
          href={tabLink("dms")}
          className={`pill px-3 text-xs ${tab === "dms" ? "bg-white/15 text-white" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}
        >
          Direct Messages
        </Link>
      </div>

      {mentionsRes.error && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {mentionsRes.error.message}
        </div>
      )}
      {dmsRes.error && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {dmsRes.error.message}
        </div>
      )}
      {commentsRes.error && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {commentsRes.error.message}
        </div>
      )}

      {tab === "comments" && (
        <div className="space-y-3">
          {comments.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              No comments.
            </div>
          ) : (
            comments.map((c) => {
              const post = c.post;
              const acc = Array.isArray(post?.social_accounts) ? post.social_accounts[0] : post?.social_accounts;
              return (
                <div key={c.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-white">
                      {acc?.platform ?? "Social"}
                      {acc?.handle ? ` · ${acc.handle}` : ""}
                    </div>
                    <div className="text-xs text-slate-500">
                      {new Date(c.created_at).toLocaleString("en-US")}
                    </div>
                  </div>
                  <div className="mt-2 text-sm text-slate-200">{c.content}</div>
                  <div className="mt-2 line-clamp-1 text-[11px] text-slate-400">
                    On post: {String(post?.content || "").slice(0, 80)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "mentions" && (
        <div className="space-y-3">
          <details className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <summary className="cursor-pointer list-none text-sm text-slate-300">Add mention (manual)</summary>
            <form
              className="mt-3 grid gap-2 sm:grid-cols-3"
              action={async (fd) => {
                "use server";
                await createMention({
                  organization_id: orgId,
                  platform: String(fd.get("platform") || "twitter"),
                  sender_handle: String(fd.get("sender_handle") || "").trim() || undefined,
                  content: String(fd.get("content") || ""),
                });
              }}
            >
              <input
                name="platform"
                placeholder="platform"
                className="rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                defaultValue="twitter"
              />
              <input
                name="sender_handle"
                placeholder="@sender"
                className="rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
              />
              <input
                name="content"
                placeholder="content"
                className="sm:col-span-3 rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                required
              />
              <button className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15">Add</button>
            </form>
          </details>

          {mentions.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              No mentions.
            </div>
          ) : (
            mentions.map((m) => (
              <div key={m.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <AtSign size={16} className="text-amber-200" />
                      {m.platform}
                      {m.sender_handle ? ` · ${m.sender_handle}` : ""}
                    </div>
                    <div className="mt-2 text-sm text-slate-200">{m.content}</div>
                    <div className="mt-2 text-xs text-slate-500">
                      {new Date(m.occurred_at).toLocaleString("en-US")}
                    </div>
                  </div>
                  {m.status === "open" && (
                    <form
                      action={async () => {
                        "use server";
                        await resolveMention({ organization_id: orgId, id: m.id });
                      }}
                    >
                      <button className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15">
                        <CheckCircle2 size={14} className="mr-1 inline-block text-emerald-200" />
                        Resolve
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "dms" && (
        <div className="space-y-3">
          <details className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <summary className="cursor-pointer list-none text-sm text-slate-300">Add DM (manual)</summary>
            <form
              className="mt-3 grid gap-2 sm:grid-cols-3"
              action={async (fd) => {
                "use server";
                await createDirectMessage({
                  organization_id: orgId,
                  platform: String(fd.get("platform") || "instagram"),
                  sender_handle: String(fd.get("sender_handle") || "").trim() || undefined,
                  content: String(fd.get("content") || ""),
                });
              }}
            >
              <input
                name="platform"
                placeholder="platform"
                className="rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                defaultValue="instagram"
              />
              <input
                name="sender_handle"
                placeholder="@sender"
                className="rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
              />
              <input
                name="content"
                placeholder="content"
                className="sm:col-span-3 rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                required
              />
              <button className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15">Add</button>
            </form>
          </details>

          {dms.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              No messages.
            </div>
          ) : (
            dms.map((m) => (
              <div key={m.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Inbox size={16} className="text-purple-200" />
                      {m.platform}
                      {m.sender_handle ? ` · ${m.sender_handle}` : ""}
                    </div>
                    <div className="mt-2 text-sm text-slate-200">{m.content}</div>
                    <div className="mt-2 text-xs text-slate-500">
                      {new Date(m.occurred_at).toLocaleString("en-US")}
                    </div>
                  </div>
                  {m.status === "open" && (
                    <form
                      action={async () => {
                        "use server";
                        await resolveDirectMessage({ organization_id: orgId, id: m.id });
                      }}
                    >
                      <button className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15">
                        <CheckCircle2 size={14} className="mr-1 inline-block text-emerald-200" />
                        Resolve
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
