import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import { Layers3, Plus, Sparkles, Trash2 } from "lucide-react";
import { createTemplate, deleteTemplate, installStarterTemplates, updateTemplate } from "@/lib/actions/templates";
import Image from "next/image";

type TemplateRow = {
  id: string;
  title: string;
  body: string;
  category: string | null;
  industry: string | null;
  image_urls: string[] | null;
  tags: string[] | null;
  created_at: string;
};

function parseTags(input: FormDataEntryValue | null) {
  const raw = String(input || "").trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 16);
}

function parseImageUrls(input: FormDataEntryValue | null) {
  const raw = String(input || "").trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
}

export default async function TemplatesPage({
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

  const templatesRes = await supabase
    .from("templates")
    .select("id, title, body, category, industry, image_urls, tags, created_at")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(200);

  const templates = (templatesRes.data as unknown as TemplateRow[] | null) ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <Layers3 size={18} className="text-purple-300" />
            Content Templates
          </div>
          <form
            action={async () => {
              "use server";
              await installStarterTemplates({ organization_id: orgId });
            }}
          >
            <button className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15">
              <Sparkles size={14} className="mr-1 inline-block" />
              Starter set
            </button>
          </form>
        </div>

        {templatesRes.error && (
          <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
            {templatesRes.error.message}
          </div>
        )}

        <form
          className="space-y-3"
          action={async (formData) => {
            "use server";
            await createTemplate({
              organization_id: orgId,
              title: String(formData.get("title") || ""),
              body: String(formData.get("body") || ""),
              category: String(formData.get("category") || "").trim() || undefined,
              industry: String(formData.get("industry") || "").trim() || undefined,
              image_urls: parseImageUrls(formData.get("image_urls")),
              tags: parseTags(formData.get("tags")),
            });
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-slate-400">Title</label>
              <input
                name="title"
                className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
                placeholder="e.g., Weekly Tips"
                required
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Tags (comma)</label>
              <input
                name="tags"
                className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                placeholder="tips, education"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-slate-400">Category</label>
              <input
                name="category"
                className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                placeholder="Announcement"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Industry</label>
              <input
                name="industry"
                className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                placeholder="SaaS"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400">Image URLs (comma)</label>
            <input
              name="image_urls"
              className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
              placeholder="https://images... , https://images..."
            />
          </div>

          <div>
            <label className="text-xs text-slate-400">Body</label>
            <textarea
              name="body"
              className="mt-1 min-h-32 w-full resize-none rounded-2xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
              placeholder="Write the reusable template..."
              required
              maxLength={7000}
            />
          </div>

          <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:opacity-90">
            <Plus size={16} />
            Create template
          </button>
        </form>
      </div>

      <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="mb-4 text-sm text-slate-300">Library</div>
        <div className="space-y-3">
          {!templatesRes.error && templates.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              No templates yet.
            </div>
          )}

          {templates.map((t) => (
            <details
              key={t.id}
              className={[
                "rounded-2xl border border-white/10 bg-white/5 p-4 open:bg-white/10",
                highlight && t.id === highlight ? "ring-1 ring-cyan-300/50" : "",
              ].join(" ")}
            >
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{t.title}</div>
                  <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-400">
                    {t.category && <span className="pill bg-white/5 px-2">{t.category}</span>}
                    {t.industry && <span className="pill bg-white/5 px-2">{t.industry}</span>}
                    {(t.image_urls || []).length > 0 && (
                      <span className="pill bg-white/5 px-2">{(t.image_urls || []).length} images</span>
                    )}
                    {(t.tags || []).slice(0, 6).map((tag) => (
                      <span key={tag} className="pill bg-white/5 px-2">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <form
                  action={async () => {
                    "use server";
                    await deleteTemplate({ organization_id: orgId, template_id: t.id });
                  }}
                >
                  <button
                    className="pill border border-rose-200/20 bg-rose-500/10 px-2 text-[11px] text-rose-100 hover:bg-rose-500/20"
                    aria-label="Delete template"
                  >
                    <Trash2 size={14} />
                  </button>
                </form>
              </summary>

              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <form
                  className="space-y-2"
                  action={async (formData) => {
                    "use server";
                    await updateTemplate({
                      organization_id: orgId,
                      template_id: t.id,
                      title: String(formData.get("title") || ""),
                      category: String(formData.get("category") || "").trim() || null,
                      industry: String(formData.get("industry") || "").trim() || null,
                      tags: parseTags(formData.get("tags")),
                      image_urls: parseImageUrls(formData.get("image_urls")),
                      body: String(formData.get("body") || ""),
                    });
                  }}
                >
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-slate-400">Title</label>
                      <input
                        name="title"
                        defaultValue={t.title}
                        className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Tags</label>
                      <input
                        name="tags"
                        defaultValue={(t.tags || []).join(", ")}
                        className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-slate-400">Category</label>
                      <input
                        name="category"
                        defaultValue={t.category || ""}
                        className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Industry</label>
                      <input
                        name="industry"
                        defaultValue={t.industry || ""}
                        className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Image URLs (comma)</label>
                    <input
                      name="image_urls"
                      defaultValue={(t.image_urls || []).join(", ")}
                      className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Body</label>
                    <textarea
                      name="body"
                      defaultValue={t.body}
                      className="mt-1 min-h-32 w-full resize-none rounded-2xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
                      required
                      maxLength={7000}
                    />
                  </div>
                  <button className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15">
                    Save changes
                  </button>
                </form>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs uppercase tracking-widest text-slate-400">Template body</div>
                  <div className="mt-2 whitespace-pre-wrap text-sm text-slate-200">{t.body}</div>

                  {(t.image_urls || []).length > 0 && (
                    <div className="mt-3">
                      <div className="text-xs uppercase tracking-widest text-slate-400">Images</div>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {(t.image_urls || []).slice(0, 6).map((url) => (
                          <div
                            key={url}
                            className="overflow-hidden rounded-xl border border-white/10 bg-white/5"
                          >
                            <Image
                              src={`${url}?auto=format&fit=crop&w=260&q=70`}
                              alt="template"
                              width={260}
                              height={160}
                              className="h-20 w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 text-[11px] text-slate-500">
                        Use this template in the composer from <span className="text-slate-200">Scheduler</span>.
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
