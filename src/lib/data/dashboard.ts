import { createSupabaseServer } from "@/lib/supabase/server";

function formatCompact(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

type MetricCard = {
  title: string;
  value: string;
  delta: string;
  trend: "up" | "down" | "flat";
};

export async function getDashboardData(organizationId: string) {
  const supabase = await createSupabaseServer();

  const postsRes = await supabase
    .from("posts")
    .select("id, content, status, scheduled_for, timezone, social_accounts(platform, handle)")
    .eq("organization_id", organizationId)
    .limit(50);
  const mediaRes = await supabase
    .from("media_assets")
    .select("id, title, url, type, tags, created_at")
    .eq("organization_id", organizationId)
    .limit(24);
  const analyticsRes = await supabase
    .from("analytics_events")
    .select("metric, value, recorded_at")
    .eq("organization_id", organizationId)
    .gte("recorded_at", new Date(Date.now() - 14 * 86400000).toISOString())
    .limit(1000);
  const activityRes = await supabase
    .from("audit_logs")
    .select("id, actor_id, action, entity, meta, created_at")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(10);

  const posts = postsRes.data ?? [];
  const media = mediaRes.data ?? [];
  const analytics = analyticsRes.data ?? [];
  const activity = activityRes.data ?? [];

  type PostRow = {
    id: string;
    content: string;
    status: string;
    scheduled_for: string | null;
    timezone?: string | null;
    social_accounts?:
      | { platform: string; handle: string }
      | { platform: string; handle: string }[]
      | null;
  };

  const scheduled = (posts as unknown as PostRow[])
    .filter((p) => p.status === "scheduled")
    .map((p) => {
      const account = Array.isArray(p.social_accounts) ? p.social_accounts[0] : p.social_accounts;
      const tz = p.timezone || "UTC";
      return {
        id: p.id,
        platform: account?.platform ?? "Social",
        handle: account?.handle ?? "",
        time: p.scheduled_for ? `${p.scheduled_for} (${tz})` : "",
        status: "scheduled" as const,
        content: p.content,
      };
    });

  const actorIds = Array.from(new Set(activity.map((a) => a.actor_id).filter(Boolean))) as string[];
  const profilesRes = actorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", actorIds)
    : { data: [], error: null };
  const actorMap = new Map(
    (profilesRes.data || []).map((p) => [p.id, p.full_name || p.email || "Member"])
  );

  const entityIds = activity
    .map((a) => a.entity)
    .filter((e) => typeof e === "string" && /^[0-9a-fA-F-]{36}$/.test(e)) as string[];
  const postsForEntityRes = entityIds.length
    ? await supabase
        .from("posts")
        .select("id, content, social_accounts(platform, handle)")
        .in("id", entityIds)
    : { data: [], error: null };
  const postMap = new Map(
    (postsForEntityRes.data || []).map((p) => {
      const acc = Array.isArray(p.social_accounts) ? p.social_accounts[0] : p.social_accounts;
      const label = `${acc?.platform ?? "Post"}${acc?.handle ? ` · ${acc.handle}` : ""}`.trim();
      return [p.id, { label, content: p.content as string }];
    })
  );

  const friendlyAction = (action: string) => {
    if (action === "post.schedule") return "Scheduled a post";
    if (action === "post.published") return "Published a post";
    if (action === "media.upload") return "Added media";
    if (action.includes("failed")) return "Action failed";
    return action.replaceAll(".", " ");
  };

  const activityItems = activity.map((item) => {
    const actor = item.actor_id ? actorMap.get(item.actor_id) : null;
    const post = item.entity ? postMap.get(item.entity) : null;
    const target = post ? `${post.label} — ${post.content.slice(0, 48)}…` : "Workspace";
    return {
      id: item.id,
      actor: actor || "System",
      action: friendlyAction(item.action),
      target,
      timestamp: new Date(item.created_at).toLocaleString("en-US"),
    };
  });

  const now = Date.now();
  const currentFrom = now - 7 * 86400000;
  const prevFrom = now - 14 * 86400000;

  const sumMetric = (from: number, to: number, metric: string) =>
    analytics
      .filter((e) => e.metric === metric)
      .filter((e) => {
        const t = Date.parse(e.recorded_at);
        return t >= from && t < to;
      })
      .reduce((acc, e) => acc + Number(e.value), 0);

  const impressionsCur = sumMetric(currentFrom, now, "impressions");
  const impressionsPrev = sumMetric(prevFrom, currentFrom, "impressions");
  const engagementsCur = sumMetric(currentFrom, now, "engagements");
  const engagementsPrev = sumMetric(prevFrom, currentFrom, "engagements");
  const clicksCur = sumMetric(currentFrom, now, "clicks");
  const clicksPrev = sumMetric(prevFrom, currentFrom, "clicks");

  const ctrCur = impressionsCur ? clicksCur / impressionsCur : 0;
  const ctrPrev = impressionsPrev ? clicksPrev / impressionsPrev : 0;

  const trend = (cur: number, prev: number): MetricCard["trend"] => {
    if (cur === prev) return "flat";
    return cur > prev ? "up" : "down";
  };
  const deltaPct = (cur: number, prev: number) => {
    if (!prev && !cur) return "0%";
    if (!prev) return "+100%";
    const d = (cur - prev) / prev;
    const sign = d >= 0 ? "+" : "";
    return `${sign}${pct(d)}`;
  };

  const metricCards: MetricCard[] = [
    {
      title: "Impressions (7d)",
      value: formatCompact(impressionsCur),
      delta: deltaPct(impressionsCur, impressionsPrev),
      trend: trend(impressionsCur, impressionsPrev),
    },
    {
      title: "Engagements (7d)",
      value: formatCompact(engagementsCur),
      delta: deltaPct(engagementsCur, engagementsPrev),
      trend: trend(engagementsCur, engagementsPrev),
    },
    {
      title: "CTR (7d)",
      value: pct(ctrCur),
      delta: deltaPct(ctrCur, ctrPrev),
      trend: trend(ctrCur, ctrPrev),
    },
    {
      title: "Queue",
      value: `${scheduled.length} scheduled`,
      delta: `${(posts as unknown as PostRow[]).filter((p) => p.status === "draft").length} drafts`,
      trend: "flat",
    },
  ];

  return {
    metricCards,
    scheduledPosts: scheduled,
    media,
    analytics,
    activity: activityItems,
    errors: {
      posts: postsRes.error?.message,
      media: mediaRes.error?.message,
      analytics: analyticsRes.error?.message,
      activity: activityRes.error?.message,
    },
  };
}
