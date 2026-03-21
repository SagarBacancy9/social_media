import { Images } from "lucide-react";
import Image from "next/image";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import { MediaUploader } from "@/app/(app)/media/uploader";
import { deleteMediaAsset } from "@/lib/actions/media";

export default async function MediaPage({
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
  const { data, error } = await supabase
    .from("media_assets")
    .select("*")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(60);
  const assets = data ?? [];

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Images size={18} className="text-purple-300" />
          Media Library
        </div>
        <MediaUploader organizationId={orgId} />
      </div>
      {error && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {error.message}
        </div>
      )}
      <div className="card-grid card-grid-3">
        {!error && assets.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
            No media assets yet.
          </div>
        )}
        {assets.map((asset) => (
          <div
            key={asset.id}
            className={[
              "overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-lg",
              highlight && asset.id === highlight ? "ring-1 ring-cyan-300/50" : "",
            ].join(" ")}
          >
            <Image
              src={`${asset.url}?auto=format&fit=crop&w=600&q=80`}
              alt={asset.title}
              width={600}
              height={360}
              className="h-44 w-full object-cover"
            />
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-white">
                  {asset.title}
                </div>
                <div className="flex items-center gap-2">
                  <span className="pill bg-white/5 px-2 text-[11px] text-slate-300">
                    {asset.type}
                  </span>
                  <form
                    action={async () => {
                      "use server";
                      await deleteMediaAsset({
                        media_asset_id: asset.id,
                      });
                    }}
                  >
                    <button className="pill bg-rose-500/15 text-rose-100 border border-rose-200/20 px-2 text-[11px] hover:bg-rose-500/25">
                      Delete
                    </button>
                  </form>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1 text-[11px] text-slate-400">
                {asset.tags?.map((tag: string) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/5 px-2 py-1 text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
