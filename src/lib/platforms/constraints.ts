export type Platform =
  | "facebook"
  | "instagram"
  | "twitter"
  | "linkedin"
  | "tiktok"
  | "unknown";

export function normalizePlatform(value: string | null | undefined): Platform {
  const v = (value || "").toLowerCase();
  if (v.includes("facebook")) return "facebook";
  if (v.includes("instagram")) return "instagram";
  if (v.includes("twitter") || v.includes("x")) return "twitter";
  if (v.includes("linkedin")) return "linkedin";
  if (v.includes("tiktok")) return "tiktok";
  return "unknown";
}

const captionLimits: Record<Platform, number> = {
  facebook: 63206,
  instagram: 2200,
  twitter: 280,
  linkedin: 3000,
  tiktok: 2200,
  unknown: 3000,
};

export function validateCaption(platform: Platform, caption: string) {
  const limit = captionLimits[platform];
  if (caption.length > limit) {
    return {
      ok: false as const,
      reason: `Caption exceeds limit (${caption.length}/${limit}).`,
    };
  }
  return { ok: true as const };
}
