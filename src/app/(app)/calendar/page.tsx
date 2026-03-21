import { updateScheduleSlot } from "@/lib/actions/schedules";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import { CalendarClock, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import Link from "next/link";

type View = "day" | "week" | "month";

type ScheduleRow = {
  id: string;
  slot: string;
  post?: {
    id: string;
    content: string;
    status: "scheduled" | "draft" | "published" | "failed";
    social_accounts?:
      | { platform: string; handle: string }
      | { platform: string; handle: string }[]
      | null;
  } | null;
};

function statusStyles(status: "scheduled" | "draft" | "published" | "failed") {
  if (status === "published") return { dot: "bg-emerald-300", text: "text-emerald-200" };
  if (status === "scheduled") return { dot: "bg-amber-300", text: "text-amber-200" };
  if (status === "failed") return { dot: "bg-rose-300", text: "text-rose-200" };
  return { dot: "bg-slate-300", text: "text-slate-200" };
}

function periodLabel(view: View, baseDate: Date) {
  if (view === "day") return format(baseDate, "EEEE, d MMM yyyy");
  if (view === "month") return format(baseDate, "MMMM yyyy");
  const ws = startOfWeek(baseDate, { weekStartsOn: 1 });
  const we = endOfWeek(baseDate, { weekStartsOn: 1 });
  return `${format(ws, "d MMM")} - ${format(we, "d MMM")}`;
}

function shiftBaseDate(view: View, baseDate: Date, delta: -1 | 1) {
  if (view === "day") return addDays(baseDate, delta);
  if (view === "month") return addMonths(baseDate, delta);
  return addWeeks(baseDate, delta);
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams?: Promise<{ view?: string; date?: string }>;
}) {
  const params = (await searchParams) || {};
  const view: View = params.view === "day" || params.view === "month" ? params.view : "week";
  const baseDate = params.date ? new Date(params.date) : new Date();

  const start =
    view === "day"
      ? startOfDay(baseDate)
      : view === "month"
        ? startOfWeek(startOfMonth(baseDate), { weekStartsOn: 1 })
        : startOfWeek(baseDate, { weekStartsOn: 1 });
  const end =
    view === "day"
      ? endOfDay(baseDate)
      : view === "month"
        ? endOfWeek(endOfMonth(baseDate), { weekStartsOn: 1 })
        : endOfWeek(baseDate, { weekStartsOn: 1 });

  const orgId = await getActiveOrgId();
  if (!orgId) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        No workspace found for this account.
      </div>
    );
  }

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase
    .from("schedules")
    .select("id, slot, post:posts(id, content, status, social_accounts(platform, handle))")
    .eq("organization_id", orgId)
    .gte("slot", start.toISOString())
    .lte("slot", end.toISOString())
    .order("slot", { ascending: true })
    .limit(500);

  const schedules = (data as unknown as ScheduleRow[] | null) ?? [];

  const dayCount =
    view === "day"
      ? 1
      : view === "month"
        ? Math.min(42, Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1)
        : 7;

  const days = Array.from({ length: dayCount }).map((_, idx) => {
    const date = addDays(start, idx);
    const key = format(date, "yyyy-MM-dd");
    const items = schedules.filter((s) => format(new Date(s.slot), "yyyy-MM-dd") === key);
    return { date, key, items };
  });

  const prevDate = shiftBaseDate(view, baseDate, -1);
  const nextDate = shiftBaseDate(view, baseDate, 1);
  const today = new Date();

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <CalendarClock size={18} className="text-cyan-300" />
          Content Calendar
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-full border border-white/10 bg-white/5 p-1 text-xs">
            <Link
              href={`/calendar?view=day&date=${format(baseDate, "yyyy-MM-dd")}`}
              className={`pill px-3 ${view === "day" ? "bg-white/15 text-white" : "bg-transparent text-slate-300"}`}
            >
              Day
            </Link>
            <Link
              href={`/calendar?view=week&date=${format(baseDate, "yyyy-MM-dd")}`}
              className={`pill px-3 ${view === "week" ? "bg-white/15 text-white" : "bg-transparent text-slate-300"}`}
            >
              Week
            </Link>
            <Link
              href={`/calendar?view=month&date=${format(baseDate, "yyyy-MM-dd")}`}
              className={`pill px-3 ${view === "month" ? "bg-white/15 text-white" : "bg-transparent text-slate-300"}`}
            >
              Month
            </Link>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            <Link
              aria-label="Previous"
              href={`/calendar?view=${view}&date=${format(prevDate, "yyyy-MM-dd")}`}
              className="pill px-2 text-slate-200 hover:bg-white/10"
            >
              <ChevronLeft size={16} />
            </Link>
            <div className="px-2 text-xs text-slate-200">{periodLabel(view, baseDate)}</div>
            <Link
              aria-label="Next"
              href={`/calendar?view=${view}&date=${format(nextDate, "yyyy-MM-dd")}`}
              className="pill px-2 text-slate-200 hover:bg-white/10"
            >
              <ChevronRight size={16} />
            </Link>
          </div>

          <Link
            href={`/calendar?view=${view}&date=${format(today, "yyyy-MM-dd")}`}
            className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15"
          >
            Today
          </Link>

          <Link
            href="/schedule"
            className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15"
          >
            <Plus size={14} className="mr-1 inline-block" />
            Create post
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {error.message}
        </div>
      )}

      <div className={view === "day" ? "" : "overflow-x-auto"}>
        <div className={view === "day" ? "" : "min-w-[980px]"}>
          <div className={`grid gap-3 ${view === "day" ? "grid-cols-1" : "grid-cols-7"}`}>
            {days.map((day) => {
              const isToday = day.key === format(today, "yyyy-MM-dd");
              const isOutsideMonth = view === "month" && format(day.date, "MM") !== format(baseDate, "MM");

              const maxItems = view === "month" ? 3 : view === "week" ? 7 : 12;
              const hiddenCount = Math.max(0, day.items.length - maxItems);
              const dayHref = `/calendar?view=day&date=${day.key}`;

              const cellHeight =
                view === "month" ? "h-[196px]" : view === "week" ? "h-[280px]" : "min-h-[320px]";

              return (
                <div
                  key={day.key}
                  className={[
                    "flex flex-col rounded-2xl border border-white/10 bg-white/5 p-3",
                    cellHeight,
                    isOutsideMonth ? "opacity-60" : "",
                    isToday ? "ring-1 ring-cyan-300/40" : "",
                  ].join(" ")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <div className="truncate text-sm font-semibold text-slate-200 leading-tight">
                          {view === "day" ? format(day.date, "EEEE") : format(day.date, "EEE")}
                        </div>
                        <div className="text-xs text-slate-400 leading-tight">
                          {view === "month" ? format(day.date, "d MMM") : format(day.date, "d MMM")}
                        </div>
                        {isToday && view !== "day" && (
                          <span className="pill bg-cyan-500/15 px-2 text-[10px] text-cyan-100">
                            Today
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/5 text-xs text-slate-200">
                      {day.items.length}
                    </span>
                  </div>

                  <div
                    className={[
                      "mt-3 flex min-h-0 flex-1 flex-col gap-1",
                      view === "month" ? "overflow-y-auto pr-1" : "overflow-y-auto pr-1",
                    ].join(" ")}
                  >
                    {!error && day.items.length === 0 && (
                      <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] text-slate-400">
                        No posts
                      </div>
                    )}

                    {day.items.slice(0, maxItems).map((item) => {
                      const post = item.post;
                      const account = Array.isArray(post?.social_accounts)
                        ? post?.social_accounts[0]
                        : post?.social_accounts;
                      const platformLabel = account?.platform ?? "Social";
                      const handleLabel = account?.handle ? ` · ${account.handle}` : "";
                      const status = post?.status ?? "draft";
                      const styles = statusStyles(status);
                      const time = format(new Date(item.slot), view === "month" ? "HH:mm" : "p");

                      if (view !== "day") {
                        return (
                          <Link
                            key={item.id}
                            href={dayHref}
                            className={[
                              "block rounded-lg border border-white/10 bg-white/5 hover:bg-white/10",
                              view === "month" ? "px-2 py-1" : "px-2 py-1.5",
                            ].join(" ")}
                          >
                            <div className="flex items-start gap-2">
                              <span className={`mt-1 size-2 shrink-0 rounded-full ${styles.dot}`} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0 truncate text-[11px] font-semibold text-white">
                                    <span className="mr-2">{time}</span>
                                    <span className="text-slate-300">
                                      {platformLabel}
                                      {view === "week" ? handleLabel : ""}
                                    </span>
                                  </div>
                                  <span
                                    className={[
                                      "shrink-0 text-[10px] font-semibold uppercase tracking-wide",
                                      styles.text,
                                    ].join(" ")}
                                  >
                                    {status}
                                  </span>
                                </div>
                                <div className={["text-[11px] text-slate-400", view === "month" ? "line-clamp-1" : "line-clamp-2"].join(" ")}>
                                  {post?.content ?? "Post not found"}
                                </div>
                              </div>
                            </div>
                          </Link>
                        );
                      }

                      return (
                        <details
                          key={item.id}
                          className="group rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 open:bg-white/10"
                        >
                          <summary className="flex cursor-pointer list-none items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-1 items-start gap-2">
                              <span className={`mt-1 size-2 shrink-0 rounded-full ${styles.dot}`} />
                              <div className="min-w-0">
                                <div className="truncate text-[11px] font-semibold text-white">
                                  <span className="mr-2">{time}</span>
                                  <span className="text-slate-300">
                                    {platformLabel}
                                    {handleLabel}
                                  </span>
                                </div>
                                <div className="line-clamp-2 text-[11px] text-slate-400">
                                  {post?.content ?? "Post not found"}
                                </div>
                              </div>
                            </div>
                            <span className={`text-[10px] font-semibold uppercase tracking-wide ${styles.text}`}>
                              {status}
                            </span>
                          </summary>

                          <div className="mt-2">
                            <form
                              className="flex items-center gap-2"
                              action={async (formData) => {
                                "use server";
                                const slotLocal = String(formData.get("slot") || "");
                                await updateScheduleSlot(item.id, new Date(slotLocal).toISOString());
                              }}
                            >
                              <input
                                name="slot"
                                type="datetime-local"
                                defaultValue={format(new Date(item.slot), "yyyy-MM-dd'T'HH:mm")}
                                className="w-full rounded-lg bg-white/5 px-2 py-1 text-[11px] text-slate-200 outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-cyan-300/60"
                              />
                              <button className="pill bg-white/10 px-2 text-[11px] text-white hover:bg-white/15">
                                Save
                              </button>
                            </form>
                          </div>
                        </details>
                      );
                    })}

                    {view !== "day" && hiddenCount > 0 && (
                      <Link href={dayHref} className="block text-[11px] text-cyan-200 hover:text-cyan-100">
                        +{hiddenCount} more
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
