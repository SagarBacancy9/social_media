import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock3,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { createSupabaseServer } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";
import { getDashboardData } from "@/lib/data/dashboard";
import { getActiveOrgId } from "@/lib/org";

export default async function DashboardPage() {
  const orgId = await getActiveOrgId();
  let userEmail = "";

  try {
    const supabase = await createSupabaseServer();
    const { data } = await supabase.auth.getUser();
    userEmail = data.user?.email || "";
  } catch (error) {
    console.warn("Auth lookup skipped", error);
  }

  if (!orgId) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        No workspace found for this account.
      </div>
    );
  }

  const data = await getDashboardData(orgId);

  return (
    <div className="flex flex-col gap-6">
      <section className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Pulse</p>
            <h1 className="text-3xl font-semibold text-white">Social Media Control Center</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Publish, schedule, and measure across channels with a clean calendar, media library, and team workflows.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="pill border border-purple-400/30 bg-purple-500/20 text-purple-100">
                Connected: Instagram · LinkedIn · TikTok
              </span>
              <span className="pill border border-cyan-200/30 bg-cyan-500/15 text-cyan-100">
                Team: Ops · Content · Performance
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2 text-sm text-slate-200">
            <Sparkles size={16} className="text-cyan-300" />
            <div>
              <div className="text-[11px] uppercase tracking-widest text-slate-400">Signed in</div>
              <div className="font-semibold">{userEmail || "Account"}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="card-grid card-grid-4">
        {data.metricCards.map((card) => (
          <div key={card.title} className="glass rounded-2xl border border-white/10 p-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-400">{card.title}</div>
              <div
                className={cn(
                  "flex items-center gap-1 text-xs",
                  card.trend === "up" && "text-emerald-300",
                  card.trend === "down" && "text-rose-300",
                  card.trend === "flat" && "text-slate-200"
                )}
              >
                {card.trend === "up" && <ArrowUpRight size={14} />}
                {card.trend === "down" && <ArrowDownRight size={14} />}
                {card.delta}
              </div>
            </div>
            <div className="mt-3 text-3xl font-semibold text-white">{card.value}</div>
            <div className="mt-4 h-2 rounded-full bg-white/5">
              <div className="h-2 w-3/4 rounded-full bg-gradient-to-r from-purple-500 to-cyan-400" />
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="glass rounded-2xl border border-white/10 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Activity size={18} className="text-cyan-300" />
              Live Performance
            </div>
            <div className="pill bg-white/5 text-xs text-slate-200">Last 24h</div>
          </div>
          <div className="mt-5 h-48 rounded-xl bg-gradient-to-r from-white/5 via-purple-500/10 to-cyan-400/10 p-4">
            <div className="flex h-full items-end gap-2">
              {[35, 60, 45, 70, 55, 80, 95, 65, 78].map((bar, idx) => (
                <div
                  key={idx}
                  className="w-full rounded-t-lg bg-gradient-to-t from-purple-600/50 to-cyan-300/70"
                  style={{ height: `${bar}%` }}
                />
              ))}
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-sm text-slate-300">
            <div>
              <div className="text-xs uppercase text-slate-500">Impressions</div>
              <div className="text-lg font-semibold text-white">20.1k</div>
            </div>
            <div>
              <div className="text-xs uppercase text-slate-500">Engagements</div>
              <div className="text-lg font-semibold text-white">3.8k</div>
            </div>
            <div>
              <div className="text-xs uppercase text-slate-500">Clicks</div>
              <div className="text-lg font-semibold text-white">1.4k</div>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl border border-white/10 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Clock3 size={18} className="text-purple-300" />
              Queue Health
            </div>
            <div className="pill border border-purple-400/30 bg-purple-500/20 text-purple-100">
              On-track
            </div>
          </div>
          <div className="mt-4 space-y-3 text-sm text-slate-300">
            {data.scheduledPosts.map((post) => (
              <div key={post.id} className="flex items-start gap-3 rounded-xl bg-white/5 p-3">
                <StatusBadge status={post.status} />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-white">
                      {post.platform}
                      {post.handle ? ` · ${post.handle}` : ""}
                    </div>
                    <div className="text-xs text-slate-400">{post.time}</div>
                  </div>
                  <div className="text-sm text-slate-300">{post.content}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="glass rounded-2xl border border-white/10 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <BarChart3 size={18} className="text-emerald-300" />
              Top Content
            </div>
            <div className="pill bg-white/5 text-xs text-slate-200">7d</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {data.media.slice(0, 3).map((asset) => (
              <div
                key={asset.id}
                className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/5"
              >
                <Image
                  src={`${asset.url}?auto=format&fit=crop&w=400&q=80`}
                  alt={asset.title}
                  width={400}
                  height={220}
                  className="h-40 w-full object-cover"
                />
                <div className="p-3">
                  <div className="text-sm font-semibold text-white">{asset.title}</div>
                  <div className="text-xs text-slate-400">{asset.tags?.join(" · ")}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl border border-white/10 p-5 shadow-lg">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <Activity size={18} className="text-cyan-300" />
              Team Stream
            </div>
            <div className="pill bg-white/5 text-xs text-slate-200">Live</div>
          </div>
          <div className="space-y-3 text-sm text-slate-200">
            {data.activity.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2"
              >
                <div>
                  <span className="font-semibold text-white">{item.actor}</span> {item.action}{" "}
                  <span className="text-slate-300">{item.target}</span>
                </div>
                <span className="text-xs text-slate-500">{item.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
