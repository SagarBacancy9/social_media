import Link from "next/link";
import { Cable, Facebook, Instagram, Linkedin, Twitter } from "lucide-react";
import type React from "react";

type Platform = {
  key: string;
  name: string;
  icon: React.ReactNode;
  enabled: boolean;
};

export default function ConnectIntegrationsPage() {
  const hasSiteUrl = Boolean(process.env.NEXT_PUBLIC_SITE_URL);
  const platforms: Platform[] = [
    {
      key: "facebook",
      name: "Facebook",
      icon: <Facebook size={18} className="text-indigo-200" />,
      enabled: hasSiteUrl && Boolean(process.env.FACEBOOK_CLIENT_ID),
    },
    {
      key: "instagram",
      name: "Instagram",
      icon: <Instagram size={18} className="text-pink-200" />,
      enabled: hasSiteUrl && Boolean(process.env.INSTAGRAM_CLIENT_ID),
    },
    {
      key: "twitter",
      name: "Twitter / X",
      icon: <Twitter size={18} className="text-sky-200" />,
      enabled: hasSiteUrl && Boolean(process.env.TWITTER_CLIENT_ID),
    },
    {
      key: "linkedin",
      name: "LinkedIn",
      icon: <Linkedin size={18} className="text-cyan-200" />,
      enabled: hasSiteUrl && Boolean(process.env.LINKEDIN_CLIENT_ID),
    },
    {
      key: "tiktok",
      name: "TikTok",
      icon: <Cable size={18} className="text-emerald-200" />,
      enabled: hasSiteUrl && Boolean(process.env.TIKTOK_CLIENT_KEY),
    },
  ];

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="text-sm text-slate-300">Connect a social account</div>
        <Link
          href="/integrations"
          className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15"
        >
          Back
        </Link>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {platforms.map((p) => (
          <div
            key={p.key}
            className="rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                {p.icon} {p.name}
              </div>
              <span className="pill bg-white/5 px-2 text-[11px] text-slate-300">
                OAuth
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Authorize Pulse to publish and fetch analytics.
            </div>
            <div className="mt-4">
              {p.enabled ? (
                <a
                  href={`/api/oauth/${p.key}/start`}
                  className="pill bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/15"
                >
                  Connect
                </a>
              ) : (
                <button
                  className="pill bg-white/5 px-3 text-xs font-semibold text-slate-400"
                  disabled
                >
                  Connect
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
