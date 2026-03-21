"use client";

import Link from "next/link";
import { ArrowRight, Facebook, Instagram, Linkedin, Twitter } from "lucide-react";
import type React from "react";

function FloatingIcon({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  return (
    <div
      className={`absolute flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-md ${className}`}
    >
      {children}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-950 px-6 py-24 text-center sm:px-10">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <div className="absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="absolute top-1/3 -left-24 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
      </div>

      <FloatingIcon className="left-8 top-24 animate-[float_8s_ease-in-out_infinite]">
        <Instagram className="text-pink-200" />
      </FloatingIcon>
      <FloatingIcon className="right-10 top-28 animate-[float_9s_ease-in-out_infinite]">
        <Linkedin className="text-cyan-200" />
      </FloatingIcon>
      <FloatingIcon className="left-16 bottom-28 animate-[float_10s_ease-in-out_infinite]">
        <Twitter className="text-sky-200" />
      </FloatingIcon>
      <FloatingIcon className="right-16 bottom-20 animate-[float_11s_ease-in-out_infinite]">
        <Facebook className="text-indigo-200" />
      </FloatingIcon>

      <div className="glass relative w-full max-w-5xl rounded-3xl border border-white/10 p-10 shadow-2xl">
        <p className="text-xs uppercase tracking-[0.5em] text-slate-400">
          Social Media Command Center
        </p>
        <h1 className="mt-4 text-4xl font-semibold text-white sm:text-6xl">
          Pulse
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-300">
          Publish, schedule, and measure content across platforms with a clean calendar,
          media library, analytics, and team workflows.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Sign in
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
