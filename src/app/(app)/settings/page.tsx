import { createSupabaseServer } from "@/lib/supabase/server";
import { getActiveOrgId, getActiveRole } from "@/lib/org";
import { updateProfile } from "@/lib/actions/profile";
import { Settings } from "lucide-react";

export default async function SettingsPage() {
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        Not authenticated.
      </div>
    );
  }

  const orgId = await getActiveOrgId();
  const role = orgId ? await getActiveRole(orgId) : null;

  const profileRes = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url")
    .eq("id", auth.user.id)
    .maybeSingle();
  const profile = profileRes.data;

  const orgRes = orgId
    ? await supabase.from("organizations").select("id, name, slug").eq("id", orgId).maybeSingle()
    : { data: null, error: null };

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Settings size={18} className="text-cyan-300" />
          Settings
        </div>
        <div className="pill bg-white/10 px-3 text-xs text-white">
          {role ? `Role: ${role}` : "Workspace"}
        </div>
      </div>

      {(profileRes.error || orgRes.error) && (
        <div className="mb-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
          {profileRes.error?.message || orgRes.error?.message}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Profile</div>
          <form
            action={async (formData) => {
              "use server";
              await updateProfile({
                full_name: String(formData.get("full_name") || ""),
                avatar_url: String(formData.get("avatar_url") || ""),
              });
            }}
            className="space-y-3"
          >
            <div>
              <div className="text-xs text-slate-400">Email</div>
              <div className="mt-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200">
                {profile?.email || auth.user.email}
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400" htmlFor="full_name">
                Full name
              </label>
              <input
                id="full_name"
                name="full_name"
                defaultValue={profile?.full_name || ""}
                className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400" htmlFor="avatar_url">
                Avatar URL
              </label>
              <input
                id="avatar_url"
                name="avatar_url"
                defaultValue={profile?.avatar_url || ""}
                className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
                placeholder="https://..."
              />
            </div>
            <button className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15">
              Save
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="mb-3 text-sm font-semibold text-white">Workspace</div>
          {!orgId ? (
            <div className="text-sm text-slate-300">No workspace found for this account.</div>
          ) : (
            <div className="space-y-2 text-sm text-slate-200">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="text-slate-400">Name</span>
                <span className="font-semibold text-white">{orgRes.data?.name || "Workspace"}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="text-slate-400">Slug</span>
                <span className="font-semibold text-white">{orgRes.data?.slug || "-"}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="text-slate-400">Role</span>
                <span className="font-semibold text-white">{role || "-"}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

