import { getEnv } from "@/lib/env";

export function getShortBaseUrl() {
  const { siteUrl } = getEnv();
  const origin = siteUrl || "http://localhost:3000";
  return origin.replace(/\/$/, "");
}

