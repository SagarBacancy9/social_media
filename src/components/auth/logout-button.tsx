"use client";

import { createSupabaseBrowser } from "@/lib/supabase/client";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const supabase = createSupabaseBrowser();
  const [busy, setBusy] = useState(false);

  return (
    <button
      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 hover:bg-white/10 disabled:opacity-60"
      onClick={async () => {
        setBusy(true);
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
      }}
      disabled={busy}
      type="button"
    >
      <span>Log out</span>
      <LogOut size={16} />
    </button>
  );
}

