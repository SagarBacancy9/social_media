"use server";

import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";
import { pgUuid } from "@/lib/ids";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const schema = z.object({
  media_asset_id: pgUuid(),
});

export async function deleteMediaAsset(input: z.infer<typeof schema>) {
  const payload = schema.parse(input);
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not authenticated");

  const publicPathFromUrl = (url: string) => {
    const marker = "/storage/v1/object/public/media/";
    const idx = url.indexOf(marker);
    if (idx === -1) return null;
    const raw = url.slice(idx + marker.length);
    return decodeURIComponent(raw.split("?")[0] || "");
  };

  const assetRes = await supabase
    .from("media_assets")
    .select("id, organization_id, url")
    .eq("id", payload.media_asset_id)
    .maybeSingle();
  if (assetRes.error) throw assetRes.error;
  if (!assetRes.data) throw new Error("Not found");

  const membership = await supabase
    .from("memberships")
    .select("role")
    .eq("profile_id", auth.user.id)
    .eq("organization_id", assetRes.data.organization_id)
    .maybeSingle();
  if (membership.error || !membership.data) throw new Error("Forbidden");

  const { error: deleteRowError } = await supabase
    .from("media_assets")
    .delete()
    .eq("id", payload.media_asset_id)
    .eq("organization_id", assetRes.data.organization_id);
  if (deleteRowError) throw deleteRowError;

  const storagePath = assetRes.data?.url ? publicPathFromUrl(assetRes.data.url) : null;
  if (storagePath) {
    const { supabaseUrl, supabaseServiceKey } = getEnv();
    if (supabaseUrl && supabaseServiceKey) {
      const admin = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      await admin.storage.from("media").remove([storagePath]);
    }
  }

  revalidatePath("/media");
}
