import { cn } from "@/lib/utils";

type Status = "scheduled" | "draft" | "published" | "connected" | "failed";

const colors: Record<Status, string> = {
  scheduled: "bg-amber-400/20 text-amber-200 border border-amber-200/30",
  draft: "bg-slate-700/60 text-slate-100 border border-slate-500/40",
  published: "bg-emerald-500/20 text-emerald-200 border border-emerald-200/30",
  connected: "bg-cyan-500/20 text-cyan-100 border border-cyan-200/30",
  failed: "bg-rose-500/20 text-rose-100 border border-rose-200/30",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={cn("pill text-xs font-medium", colors[status])}>
      {status}
    </span>
  );
}
