"use client";

import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { Eye, EyeOff, LogIn, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const supabase = createSupabaseBrowser();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignIn = async (evt: React.FormEvent) => {
    evt.preventDefault();
    setLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950">
      <div className="glass w-full max-w-md rounded-3xl border border-white/10 p-8 shadow-2xl">
        <div className="mb-6">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">
            Pulse
          </div>
          <h1 className="text-2xl font-semibold text-white">Sign in</h1>
          <p className="text-sm text-slate-400">
            Enter your email and password to continue.
          </p>
        </div>
        <form className="space-y-4" onSubmit={handleSignIn}>
          <div>
            <label className="text-xs text-slate-400">Email</label>
            <input
              className="mt-1 w-full rounded-xl bg-white/5 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              name="email"
              autoComplete="email"
              required
            />
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-slate-400">Password</label>
              <div className="relative mt-1">
                <input
                  className="w-full rounded-xl bg-white/5 px-3 py-2 pr-10 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-purple-400/70"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-300 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:opacity-90"
              disabled={loading}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
              Sign in
            </button>
          </div>
          {message && (
            <div className="rounded-xl bg-white/5 px-3 py-2 text-xs text-slate-200">
              {message}
            </div>
          )}
        </form>
        <div className="mt-6 text-center text-xs text-slate-500">
          Back to{" "}
          <Link href="/" className="text-cyan-300">
            home
          </Link>
        </div>
      </div>
    </div>
  );
}
