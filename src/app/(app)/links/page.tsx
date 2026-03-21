import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import { Link2, MousePointerClick, Trash2 } from "lucide-react";
import { LinkCreator } from "@/app/(app)/links/link-creator";
import { createShortLink, deleteShortLink } from "@/lib/actions/short-links";
import { getShortBaseUrl } from "@/lib/short-links/base-url";

type LinkRow = {
  id: string;
  code: string;
  long_url: string;
  clicks: number;
  created_at: string;
};

export default async function LinksPage({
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

  const baseUrl = getShortBaseUrl();

  const linksRes = await supabase
    .from("short_links")
    .select("id, code, long_url, clicks, created_at")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(200);

  const links = (linksRes.data as unknown as LinkRow[] | null) ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-2 text-sm text-slate-300">
          <Link2 size={18} className="text-cyan-300" />
          URL Shortener
        </div>

        <LinkCreator
          organizationId={orgId}
          baseUrl={baseUrl}
          onCreate={async (input) => {
            "use server";
            return await createShortLink(input);
          }}
        />
      </div>

      <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="text-sm text-slate-300">Links</div>
          <div className="pill bg-white/10 px-3 text-xs text-white">{links.length}</div>
        </div>

        {linksRes.error && (
          <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
            {linksRes.error.message}
          </div>
        )}

        <div className="space-y-2">
          {!linksRes.error && links.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              No links yet.
            </div>
          )}

          {links.map((l) => {
            const shortUrl = `${baseUrl}/s/${l.code}`;
            return (
              <div
                key={l.id}
                className={[
                  "flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between",
                  highlight && l.id === highlight ? "ring-1 ring-cyan-300/50" : "",
                ].join(" ")}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{shortUrl}</div>
                  <div className="truncate text-xs text-slate-400">{l.long_url}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="pill bg-white/5 px-2 text-[11px] text-slate-200">
                    <MousePointerClick size={14} className="mr-1 inline-block text-slate-300" />
                    {l.clicks}
                  </span>
                  <form
                    action={async () => {
                      "use server";
                      await deleteShortLink({ organization_id: orgId, short_link_id: l.id });
                    }}
                  >
                    <button
                      className="pill border border-rose-200/20 bg-rose-500/10 px-2 text-[11px] text-rose-100 hover:bg-rose-500/20"
                      aria-label="Delete link"
                    >
                      <Trash2 size={14} />
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
