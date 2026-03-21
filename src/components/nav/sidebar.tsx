"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { navItems } from "@/lib/navigation";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";
import { BellDot, Settings } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";

export function Sidebar() {
  const pathname = usePathname();
  const [health, setHealth] = useState<{ queue: number; approvals: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/org-health")
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled && typeof j?.queue === "number" && typeof j?.approvals === "number") {
          setHealth({ queue: j.queue, approvals: j.approvals });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <aside className="glass w-64 shrink-0 rounded-2xl border border-white/10 p-4 text-sm shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <LogoMark />
        <div className="flex items-center gap-2 text-slate-400">
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="rounded-full bg-white/5 p-2 hover:bg-white/10 transition-colors"
          >
            <BellDot size={16} />
          </Link>
          <Link
            href="/settings"
            aria-label="Settings"
            className="rounded-full bg-white/5 p-2 hover:bg-white/10 transition-colors"
          >
            <Settings size={16} />
          </Link>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-slate-300 transition-colors hover:bg-white/5",
                active && "bg-white/10 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
              )}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 rounded-xl border border-white/5 bg-white/5 p-3">
        <div className="text-xs uppercase tracking-wide text-slate-400 mb-2">
          Org Health
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-300">Queue</span>
          <span className="font-semibold text-white">{health?.queue ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-300">Approvals</span>
          <span className="font-semibold text-amber-300">{health?.approvals ?? "—"}</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-white/10">
          <div
            className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-cyan-400"
            style={{ width: health ? `${Math.min(100, 12 + Math.min(88, health.queue * 3))}%` : "60%" }}
          />
        </div>
      </div>

      <div className="mt-4">
        <LogoutButton />
      </div>
    </aside>
  );
}
