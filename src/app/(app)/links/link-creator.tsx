"use client";

import { useState, useTransition } from "react";
import { Copy, Link2, Loader2, PlusCircle } from "lucide-react";

export function LinkCreator({
  organizationId,
  baseUrl,
  onCreate,
}: {
  organizationId: string;
  baseUrl: string;
  onCreate: (input: { organization_id: string; long_url: string }) => Promise<{
    id: string;
    code: string;
    long_url: string;
  }>;
}) {
  const [pending, startTransition] = useTransition();
  const [longUrl, setLongUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ code: string; long_url: string } | null>(null);

  const shortUrl = created ? `${baseUrl}/s/${created.code}` : "";

  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs text-slate-400">Long URL</label>
        <div className="mt-1 flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl bg-white/5 px-3 py-2 ring-1 ring-white/10 focus-within:ring-2 focus-within:ring-cyan-300/60">
            <Link2 size={16} className="text-slate-400" />
            <input
              value={longUrl}
              onChange={(e) => setLongUrl(e.target.value)}
              placeholder="https://example.com/..."
              className="w-full bg-transparent text-sm text-white outline-none"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <button
            disabled={pending || !longUrl.trim()}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-50"
            onClick={() => {
              setError(null);
              setCreated(null);
              startTransition(async () => {
                try {
                  const res = await onCreate({ organization_id: organizationId, long_url: longUrl.trim() });
                  setCreated({ code: res.code, long_url: res.long_url });
                  setLongUrl("");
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
            {pending ? <Loader2 size={16} className="animate-spin" /> : <PlusCircle size={16} />}
            Create
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}

      {created && (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
          <div className="text-xs uppercase tracking-widest text-slate-400">Short link</div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="min-w-0 truncate text-sm font-semibold text-white">{shortUrl}</div>
            <button
              className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15"
              onClick={async () => {
                await navigator.clipboard.writeText(shortUrl);
              }}
            >
              <Copy size={14} className="mr-1 inline-block" />
              Copy
            </button>
          </div>
          <div className="mt-2 truncate text-xs text-slate-400">{created.long_url}</div>
        </div>
      )}
    </div>
  );
}

