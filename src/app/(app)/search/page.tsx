import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import Link from "next/link";
import { Search } from "lucide-react";

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const params = (await searchParams) || {};
  const q = (params.q || "").trim();

  const orgId = await getActiveOrgId();
  if (!orgId) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        No workspace found for this account.
      </div>
    );
  }

  const supabase = await createSupabaseServer();
  if (!q || q.length < 2) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-2 text-sm text-slate-300">
          <Search size={18} className="text-purple-300" />
          Search
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
          Type at least 2 characters in the top search bar.
        </div>
      </div>
    );
  }

  const like = `%${q}%`;
  const [postsRes, templatesRes, mediaRes, linksRes] = await Promise.all([
    supabase
      .from("posts")
      .select("id, content, status, scheduled_for")
      .eq("organization_id", orgId)
      .ilike("content", like)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("templates")
      .select("id, title, body")
      .eq("organization_id", orgId)
      .or(`title.ilike.${like},body.ilike.${like}`)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("media_assets")
      .select("id, title, url, type")
      .eq("organization_id", orgId)
      .or(`title.ilike.${like}`)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("short_links")
      .select("id, code, long_url, clicks")
      .eq("organization_id", orgId)
      .or(`code.ilike.${like},long_url.ilike.${like}`)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const errors = [postsRes.error, templatesRes.error, mediaRes.error, linksRes.error].filter(Boolean);
  const empty =
    (postsRes.data?.length || 0) +
      (templatesRes.data?.length || 0) +
      (mediaRes.data?.length || 0) +
      (linksRes.data?.length || 0) ===
    0;

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Search size={18} className="text-purple-300" />
          Search results
        </div>
        <div className="pill bg-white/10 px-3 text-xs text-white">
          Query: <span className="text-slate-200">{q}</span>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {errors[0]?.message || "Search failed"}
        </div>
      )}

      {empty && !errors.length && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
          No results found.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Posts</div>
          <div className="space-y-2">
            {(postsRes.data || []).map((p) => (
              <Link
                key={p.id}
                href={`/schedule?highlight=${encodeURIComponent(p.id)}`}
                className="block rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
              >
                <div className="line-clamp-2 font-semibold text-white">{p.content}</div>
                <div className="mt-1 text-xs text-slate-400">
                  {p.status}
                  {p.scheduled_for ? ` · ${new Date(p.scheduled_for).toLocaleString()}` : ""}
                </div>
              </Link>
            ))}
            {(postsRes.data || []).length === 0 && (
              <div className="text-xs text-slate-400">No matching posts</div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Templates</div>
          <div className="space-y-2">
            {(templatesRes.data || []).map((t) => (
              <Link
                key={t.id}
                href={`/templates?highlight=${encodeURIComponent(t.id)}`}
                className="block rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
              >
                <div className="line-clamp-1 font-semibold text-white">{t.title}</div>
                <div className="mt-1 line-clamp-2 text-xs text-slate-400">{t.body}</div>
              </Link>
            ))}
            {(templatesRes.data || []).length === 0 && (
              <div className="text-xs text-slate-400">No matching templates</div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Media</div>
          <div className="space-y-2">
            {(mediaRes.data || []).map((m) => (
              <Link
                key={m.id}
                href={`/media?highlight=${encodeURIComponent(m.id)}`}
                className="block rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
              >
                <div className="line-clamp-1 font-semibold text-white">{m.title}</div>
                <div className="mt-1 line-clamp-1 text-xs text-slate-400">
                  {m.type} · {m.url}
                </div>
              </Link>
            ))}
            {(mediaRes.data || []).length === 0 && (
              <div className="text-xs text-slate-400">No matching assets</div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Links</div>
          <div className="space-y-2">
            {(linksRes.data || []).map((l) => (
              <Link
                key={l.id}
                href={`/links?highlight=${encodeURIComponent(l.id)}`}
                className="block rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
              >
                <div className="line-clamp-1 font-semibold text-white">/{l.code}</div>
                <div className="mt-1 line-clamp-1 text-xs text-slate-400">{l.long_url}</div>
                <div className="mt-1 text-xs text-slate-500">{l.clicks} clicks</div>
              </Link>
            ))}
            {(linksRes.data || []).length === 0 && (
              <div className="text-xs text-slate-400">No matching links</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

