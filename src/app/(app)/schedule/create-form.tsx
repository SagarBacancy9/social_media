"use client";

import { useMemo, useState, useTransition } from "react";
import { PlusCircle, Wand2 } from "lucide-react";
import { PostPreview } from "@/components/preview/post-preview";
import { normalizePlatform } from "@/lib/platforms/constraints";

export type SchedulerAccount = { id: string; platform: string; handle: string };
export type SchedulerTemplate = {
  id: string;
  title: string;
  body: string;
  category?: string | null;
  industry?: string | null;
  image_urls?: string[] | null;
};

export function SchedulerCreateForm({
  organizationId,
  accounts,
  templates,
  onCreate,
  onSuggestHashtags,
}: {
  organizationId: string;
  accounts: SchedulerAccount[];
  templates: SchedulerTemplate[];
  onCreate: (formData: FormData) => Promise<void>;
  onSuggestHashtags?: (input: { organization_id: string; content: string }) => Promise<string[]>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [suggestPending, startSuggestTransition] = useTransition();

  const now = new Date();
  const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  const [socialAccountId, setSocialAccountId] = useState(accounts[0]?.id || "");
  const [templateId, setTemplateId] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [content, setContent] = useState("");

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === socialAccountId) || accounts[0] || null,
    [accounts, socialAccountId]
  );
  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === templateId) || null,
    [templates, templateId]
  );

  const previewPlatform = normalizePlatform(selectedAccount?.platform);
  const previewHandle = selectedAccount?.handle || "";

  return (
    <form
      action={(formData) => {
        setError(null);

        formData.set("social_account_id", socialAccountId);
        formData.set("content", content);
        if (templateId) formData.set("template_id", templateId);
        if (mediaUrl.trim()) formData.set("media_url", mediaUrl.trim());

        const slotLocal = String(formData.get("slot") || "");
        if (slotLocal) formData.set("slot_utc", new Date(slotLocal).toISOString()); // browser tz

        startTransition(async () => {
          try {
            await onCreate(formData);
            setContent("");
            setTemplateId("");
            setMediaUrl("");
          } catch (e: unknown) {
            const msg =
              e && typeof e === "object" && "message" in e
                ? String((e as { message?: unknown }).message || "Failed")
                : "Failed";
            setError(msg);
          }
        });
      }}
      className="space-y-3"
    >
      <input type="hidden" name="organization_id" value={organizationId} />

      <div>
        <label className="text-xs text-slate-400">Account</label>
        <select
          name="social_account_id"
          className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
          required
          value={socialAccountId}
          onChange={(e) => setSocialAccountId(e.target.value)}
        >
          {accounts.map((acc) => (
            <option key={acc.id} value={acc.id} className="bg-slate-950">
              {acc.platform} · {acc.handle}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div>
          <label className="text-xs text-slate-400">Template</label>
          <select
            name="template_id"
            className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
          >
            <option value="" className="bg-slate-950">
              None
            </option>
            {templates.map((t) => (
              <option key={t.id} value={t.id} className="bg-slate-950">
                {t.title}
                {t.category ? ` · ${t.category}` : ""}
                {t.industry ? ` · ${t.industry}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15 disabled:opacity-50"
            disabled={!selectedTemplate}
            onClick={() => {
              if (!selectedTemplate) return;
              setContent((prev) => (prev.trim().length ? prev : selectedTemplate.body));
              const firstImage = selectedTemplate.image_urls?.[0] || "";
              if (firstImage) setMediaUrl((prev) => (prev.trim().length ? prev : firstImage));
            }}
          >
            <Wand2 size={14} className="mr-1 inline-block" />
            Apply
          </button>
        </div>
      </div>

      {selectedTemplate?.image_urls && selectedTemplate.image_urls.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
          <div className="text-xs uppercase tracking-widest text-slate-400">Template images</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedTemplate.image_urls.slice(0, 6).map((url) => {
              const active = mediaUrl.trim() === url;
              return (
                <button
                  key={url}
                  type="button"
                  onClick={() => setMediaUrl(url)}
                  className={[
                    "h-12 w-20 overflow-hidden rounded-xl border bg-white/5",
                    active ? "border-cyan-300/50" : "border-white/10 hover:border-white/20",
                  ].join(" ")}
                  aria-label="Select template image"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${url}?auto=format&fit=crop&w=220&q=70`}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label className="text-xs text-slate-400">Media URL</label>
        <input
          name="media_url"
          value={mediaUrl}
          onChange={(e) => setMediaUrl(e.target.value)}
          placeholder="https://images..."
          className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="text-xs text-slate-400">Caption</label>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <button
              type="button"
              disabled={!onSuggestHashtags || suggestPending || content.trim().length === 0}
              className="pill bg-white/10 px-2 text-[11px] text-white hover:bg-white/15 disabled:opacity-50"
              onClick={() => {
                if (!onSuggestHashtags) return;
                setError(null);
                startSuggestTransition(async () => {
                  try {
                    const tags = await onSuggestHashtags({
                      organization_id: organizationId,
                      content,
                    });
                    if (tags.length === 0) return;
                    setContent((prev) => `${prev.trim()}\n\n${tags.join(" ")}`.trim());
                  } catch (e: unknown) {
                    const msg =
                      e && typeof e === "object" && "message" in e
                        ? String((e as { message?: unknown }).message || "Failed")
                        : "Failed";
                    setError(msg);
                  }
                });
              }}
            >
              Suggest hashtags
            </button>
            <span>{content.length}/7000</span>
          </div>
        </div>
        <textarea
          name="content"
          className="mt-1 min-h-24 w-full resize-none rounded-2xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
          placeholder="Write your post..."
          required
          maxLength={7000}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-slate-400">Schedule</label>
          <input
            name="slot"
            type="datetime-local"
            defaultValue={localIso}
            className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
            required
          />
        </div>
        <div>
          <label className="text-xs text-slate-400">Timezone</label>
          <select
            name="timezone"
            className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
            defaultValue="UTC"
          >
            <option value="UTC" className="bg-slate-950">
              UTC
            </option>
            <option value="Asia/Singapore" className="bg-slate-950">
              Asia/Singapore
            </option>
            <option value="America/New_York" className="bg-slate-950">
              America/New_York
            </option>
            <option value="Europe/London" className="bg-slate-950">
              Europe/London
            </option>
            <option value="Asia/Tokyo" className="bg-slate-950">
              Asia/Tokyo
            </option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}

      <button
        disabled={pending || accounts.length === 0}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-50"
        type="submit"
      >
        <PlusCircle size={16} />
        Schedule post
      </button>

      <PostPreview platform={previewPlatform} handle={previewHandle} content={content} />
    </form>
  );
}
