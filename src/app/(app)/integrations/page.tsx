import { Cable, ShieldCheck, Zap } from "lucide-react";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId } from "@/lib/org";
import Link from "next/link";

export default async function IntegrationsPage() {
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
    .from("social_accounts")
    .select("*")
    .eq("organization_id", orgId)
    .limit(20);

  const items =
    data?.map((acc) => ({
      name: acc.platform,
      description: acc.handle,
      capabilities: acc.scopes?.join(", ") || "Publishing · Analytics",
      status: acc.status ?? "connected",
      tier: acc.access_token ? "Connected" : "Auth required",
    })) ?? [];

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Cable size={18} className="text-cyan-300" />
          Integrations
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/integrations/connect"
            className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15"
          >
            Connect
          </Link>
        </div>
      </div>
      {error && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {error.message}
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        {!error && items.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
            No social accounts connected yet.
          </div>
        )}
        {items.map((item) => (
          <div
            key={item.name + item.description}
            className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white">{item.name}</div>
              <span className="pill bg-white/5 px-2 text-[11px] text-slate-300">{item.tier}</span>
            </div>
            <div className="mt-1 text-xs text-slate-400">{item.description}</div>
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-300">
              <Zap size={14} className="text-amber-300" />
              <span>{item.capabilities}</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck size={14} className="text-emerald-300" />
              <span>{item.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
