import { Client } from "pg";

async function main() {
  const supabaseDbUrl = process.env.SUPABASE_DB_URL;
  if (!supabaseDbUrl) {
    throw new Error("Missing SUPABASE_DB_URL");
  }

  const url = new URL(supabaseDbUrl);
  const dbUser = decodeURIComponent(url.username);
  const dbPassword = decodeURIComponent(url.password);
  const dbHost = url.hostname;
  const dbPort = url.port ? Number(url.port) : 5432;
  const dbName = url.pathname.replace(/^\//, "") || "postgres";

  const client = new Client({
    host: dbHost,
    port: dbPort,
    database: dbName,
    user: dbUser,
    password: dbPassword,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    const before = await client.query(
      `
      select column_name
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'media_assets'
        and column_name = 'storage_path'
      `
    );

    if (before.rowCount === 0) {
      console.log("Adding column public.media_assets.storage_path ...");
      await client.query(`alter table public.media_assets add column if not exists storage_path text;`);
    } else {
      console.log("Column public.media_assets.storage_path already exists.");
    }

    console.log("Requesting PostgREST schema reload ...");
    await client.query(`notify pgrst, 'reload schema';`);
    await client.query(`select pg_notify('pgrst', 'reload schema');`);

    const after = await client.query(
      `
      select column_name
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'media_assets'
        and column_name = 'storage_path'
      `
    );

    console.log(`storage_path present: ${after.rowCount > 0 ? "yes" : "no"}`);
    console.log("DONE");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
