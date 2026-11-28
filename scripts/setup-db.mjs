// Runs every SQL file in supabase/migrations against DATABASE_URL, then verifies the result.
// Usage: node scripts/setup-db.mjs
import { readFileSync, readdirSync } from "node:fs";
import pg from "pg";

process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL;
if (!url || /YOUR|\[|password/i.test(url)) {
  console.error("DATABASE_URL is missing or still a placeholder in .env.local");
  process.exit(1);
}

// Supabase's server cert chains to Supabase's own CA. Verify against it when available
// (Dashboard → Database → Settings → SSL → Download certificate, set SUPABASE_CA_PATH).
// Fails closed: unverified TLS only with an explicit ALLOW_INSECURE_TLS=1 opt-in.
const caPath = process.env.SUPABASE_CA_PATH;
if (!caPath && process.env.ALLOW_INSECURE_TLS !== "1") {
  console.error("Set SUPABASE_CA_PATH in .env.local to the downloaded Supabase CA certificate (or ALLOW_INSECURE_TLS=1 to skip verification).");
  process.exit(1);
}
const ssl = caPath ? { ca: readFileSync(caPath, "utf8"), rejectUnauthorized: true } : { rejectUnauthorized: false };
if (!caPath) console.warn("! ALLOW_INSECURE_TLS=1: connection is encrypted but the server certificate is NOT verified.");
// sslmode in the URL would override the `ssl` object above, so the explicit object is the single source of truth.
const client = new pg.Client({ connectionString: url.replace(/[?&]sslmode=[^&]*/, ""), ssl });
await client.connect();

for (const file of readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort()) {
  process.stdout.write(`Running ${file} … `);
  await client.query(readFileSync(`supabase/migrations/${file}`, "utf8"));
  console.log("ok");
}

const checks = {
  tables: `select count(*)::int as n from information_schema.tables where table_schema = 'public'
           and table_name in ('staff','sections','articles','comments','messages','ads','media','site_settings')`,
  rls_on: `select count(*)::int as n from pg_tables where schemaname = 'public' and rowsecurity`,
  sections: `select count(*)::int as n from public.sections`,
  settings: `select count(*)::int as n from public.site_settings`,
  bucket: `select count(*)::int as n from storage.buckets where id = 'media'`,
  staff: `select count(*)::int as n from public.staff`,
};
for (const [name, sql] of Object.entries(checks)) {
  const { rows } = await client.query(sql);
  console.log(`${name.padEnd(9)} ${rows[0].n}`);
}
await client.end();
