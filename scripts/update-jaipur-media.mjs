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

const NEW_URL = "https://images.unsplash.com/photo-1599661046289-e31897846e41";

const { data: rows, error: findError } = await supabase
  .from("media_assets")
  .select("id, title, url")
  .ilike("title", "%Jaipur%")
  .limit(20);
if (findError) throw findError;
if (!rows?.length) {
  console.log("No Jaipur media rows found. Nothing to update.");
  process.exit(0);
}

for (const row of rows) {
  const { error: updateError } = await supabase
    .from("media_assets")
    .update({ url: NEW_URL, tags: ["pink-city", "architecture", "city"] })
    .eq("id", row.id);
  if (updateError) throw updateError;
  console.log(`Updated: ${row.id} (${row.title})`);
}

console.log("DONE");

