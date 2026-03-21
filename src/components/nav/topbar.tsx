"use client";

import { useMemo, useRef, useState } from "react";
import { Search, UserRound, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type SearchResponse = {
  posts: { id: string; content: string; status: string; scheduled_for: string | null }[];
  templates: { id: string; title: string; body: string }[];
  media: { id: string; title: string; url: string }[];
  links: { id: string; code: string; long_url: string; clicks: number }[];
  error?: string;
};

export function TopBar() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SearchResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);

  const scheduleSearch = (query: string) => {
    abortRef.current?.abort();
    if (timerRef.current) window.clearTimeout(timerRef.current);

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setLoading(false);
      setData(null);
      return;
    }

    timerRef.current = window.setTimeout(() => {
      if (!open) return;
      const ac = new AbortController();
      abortRef.current = ac;
      setLoading(true);

      fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: ac.signal })
        .then((res) => res.json())
        .then((json: SearchResponse) => setData(json))
        .catch((err) => {
          if (err?.name !== "AbortError") setData({ posts: [], templates: [], media: [], links: [], error: "Search failed" });
        })
        .finally(() => setLoading(false));
    }, 220);
  };

  const hasResults = useMemo(() => {
    if (!data) return false;
    return (data.posts?.length || 0) + (data.templates?.length || 0) + (data.media?.length || 0) + (data.links?.length || 0) > 0;
  }, [data]);

  return (
    <header className="glass mb-6 flex items-center justify-between rounded-2xl border border-white/10 px-6 py-4 shadow-lg">
      <div>
        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">
          Command Center
        </div>
        <div className="text-lg font-semibold text-white">Mission Control</div>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <input
            value={q}
            onChange={(e) => {
              const next = e.target.value;
              setQ(next);
              scheduleSearch(next);
            }}
            onFocus={() => {
              setOpen(true);
              scheduleSearch(q);
            }}
            onBlur={() => {
              window.setTimeout(() => setOpen(false), 140);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const query = q.trim();
                if (query.length >= 2) router.push(`/search?q=${encodeURIComponent(query)}`);
              }
              if (e.key === "Escape") setOpen(false);
            }}
            placeholder="Search posts, templates, media, links..."
            className="w-72 rounded-xl bg-white/5 px-4 py-2 pr-10 text-sm text-white placeholder:text-slate-500 outline-none ring-1 ring-white/5 focus:ring-2 focus:ring-purple-400/70"
          />
          <div className="absolute right-3 top-2.5 text-slate-500">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </div>

          {open && (
            <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/80 shadow-2xl backdrop-blur">
              {data?.error && (
                <div className="px-4 py-3 text-xs text-rose-200">{data.error}</div>
              )}

              {!loading && !hasResults && q.trim().length >= 2 && (
                <div className="px-4 py-3 text-xs text-slate-300">No results</div>
              )}

              {hasResults && (
                <div className="max-h-96 overflow-y-auto">
                  {data?.posts?.length ? (
                    <div className="border-b border-white/10">
                      <div className="px-4 pt-3 text-[11px] uppercase tracking-widest text-slate-400">Posts</div>
                      <div className="p-2">
                        {data.posts.map((p) => (
                          <button
                            key={p.id}
                            className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => router.push(`/schedule?highlight=${encodeURIComponent(p.id)}`)}
                          >
                            <div className="line-clamp-1 font-semibold text-white">{p.content}</div>
                            <div className="mt-0.5 text-xs text-slate-400">
                              {p.status}
                              {p.scheduled_for ? ` · ${new Date(p.scheduled_for).toLocaleString()}` : ""}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {data?.templates?.length ? (
                    <div className="border-b border-white/10">
                      <div className="px-4 pt-3 text-[11px] uppercase tracking-widest text-slate-400">Templates</div>
                      <div className="p-2">
                        {data.templates.map((t) => (
                          <button
                            key={t.id}
                            className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => router.push(`/templates?highlight=${encodeURIComponent(t.id)}`)}
                          >
                            <div className="line-clamp-1 font-semibold text-white">{t.title}</div>
                            <div className="mt-0.5 line-clamp-1 text-xs text-slate-400">{t.body}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {data?.media?.length ? (
                    <div className="border-b border-white/10">
                      <div className="px-4 pt-3 text-[11px] uppercase tracking-widest text-slate-400">Media</div>
                      <div className="p-2">
                        {data.media.map((m) => (
                          <button
                            key={m.id}
                            className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => router.push(`/media?highlight=${encodeURIComponent(m.id)}`)}
                          >
                            <div className="line-clamp-1 font-semibold text-white">{m.title}</div>
                            <div className="mt-0.5 line-clamp-1 text-xs text-slate-400">{m.url}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {data?.links?.length ? (
                    <div>
                      <div className="px-4 pt-3 text-[11px] uppercase tracking-widest text-slate-400">Links</div>
                      <div className="p-2">
                        {data.links.map((l) => (
                          <button
                            key={l.id}
                            className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => router.push(`/links?highlight=${encodeURIComponent(l.id)}`)}
                          >
                            <div className="line-clamp-1 font-semibold text-white">/{l.code}</div>
                            <div className="mt-0.5 line-clamp-1 text-xs text-slate-400">{l.long_url}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-xs text-slate-400">
                <span>{q.trim().length < 2 ? "Type at least 2 characters" : "Press Enter for all results"}</span>
                <Link
                  href={q.trim().length >= 2 ? `/search?q=${encodeURIComponent(q.trim())}` : "/search"}
                  className="text-cyan-200 hover:text-cyan-100"
                  onMouseDown={(e) => e.preventDefault()}
                >
                  Open search
                </Link>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500/40 to-cyan-400/30 px-3 py-2 text-sm text-white">
          <div className="flex size-8 items-center justify-center rounded-full bg-white/10">
            <UserRound size={16} />
          </div>
          <div className="leading-tight">
            <div className="text-xs text-slate-200">Team</div>
            <div className="font-semibold">Pulse</div>
          </div>
        </div>
      </div>
    </header>
  );
}
