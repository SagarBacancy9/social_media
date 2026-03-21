import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

function loadEnvFromFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

async function main() {
  loadEnvFromFile(path.join(process.cwd(), ".env.local"));
  loadEnvFromFile(path.join(process.cwd(), ".env"));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const orgRes = await supabase.from("organizations").select("id").limit(1).maybeSingle();
  if (orgRes.error) throw orgRes.error;
  if (!orgRes.data?.id) throw new Error("No organization found");

  const profileRes = await supabase.from("profiles").select("id").limit(1).maybeSingle();
  if (profileRes.error) throw profileRes.error;
  if (!profileRes.data?.id) throw new Error("No profile found");

  const testRow = {
    organization_id: orgRes.data.id,
    uploaded_by: profileRes.data.id,
    title: `schema-check-${Date.now()}.png`,
    url: "https://example.com/test.png",
    storage_path: `test/${Date.now()}.png`,
    type: "image",
    tags: [],
  };

  const insertRes = await supabase.from("media_assets").insert(testRow).select("id").maybeSingle();
  if (insertRes.error) throw insertRes.error;
  const id = insertRes.data?.id;
  if (!id) throw new Error("Insert succeeded but returned no id");

  const deleteRes = await supabase.from("media_assets").delete().eq("id", id);
  if (deleteRes.error) throw deleteRes.error;

  console.log("POSTGREST_MEDIA_ASSETS_OK");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
