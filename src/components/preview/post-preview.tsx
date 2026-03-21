"use client";

import type { Platform } from "@/lib/platforms/constraints";
import { cn } from "@/lib/utils";

function platformLabel(platform: Platform) {
  if (platform === "twitter") return "X";
  return platform.charAt(0).toUpperCase() + platform.slice(1);
}

function platformAccent(platform: Platform) {
  if (platform === "instagram") return "from-pink-500/40 to-amber-300/20";
  if (platform === "twitter") return "from-sky-500/40 to-cyan-400/20";
  if (platform === "linkedin") return "from-cyan-500/35 to-blue-500/20";
  if (platform === "facebook") return "from-indigo-500/35 to-slate-500/10";
  if (platform === "tiktok") return "from-rose-500/35 to-emerald-400/10";
  return "from-purple-500/35 to-cyan-400/15";
}

export function PostPreview({
  platform,
  handle,
  content,
}: {
  platform: Platform;
  handle: string;
  content: string;
}) {
  const contentTrimmed = content.trim();
  const empty = contentTrimmed.length === 0;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-widest text-slate-400">Preview</div>
          <div className="truncate text-sm font-semibold text-white">
            {platformLabel(platform)}
            {handle ? ` · ${handle}` : ""}
          </div>
        </div>
        <div
          className={cn(
            "h-9 w-24 rounded-xl border border-white/10 bg-gradient-to-r",
            platformAccent(platform)
          )}
        />
      </div>

      <div className="mt-3 rounded-2xl border border-white/10 bg-slate-950/40 p-3">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-full bg-white/10" />
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">
              {handle || "Account"}
            </div>
            <div className="text-[11px] text-slate-400">{platformLabel(platform)}</div>
          </div>
        </div>

        <div className={cn("mt-3 text-sm leading-relaxed", empty ? "text-slate-500" : "text-slate-100")}>
          {empty ? "Start typing to see a live preview." : contentTrimmed}
        </div>

        <div className="mt-3 h-32 rounded-xl border border-white/10 bg-white/5" />
        <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
          <span className="pill bg-white/5 px-2">Like</span>
          <span className="pill bg-white/5 px-2">Comment</span>
          <span className="pill bg-white/5 px-2">Share</span>
        </div>
      </div>
    </div>
  );
}

