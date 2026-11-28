// Creates (or promotes) an admin account.
// Usage: node scripts/create-admin.mjs <email> "<full name>"
// A random temporary password is printed once; change it in Admin → Settings after logging in.
import { randomBytes } from "node:crypto";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const [email, name = "Admin"] = process.argv.slice(2);
if (!url || !key || !email) {
  console.error('Usage: node scripts/create-admin.mjs <email> "<full name>"  (needs URL + SUPABASE_SECRET_KEY in .env.local)');
  process.exit(1);
}

const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const api = async (path, init = {}) => {
  const r = await fetch(`${url}${path}`, { ...init, headers: { ...headers, ...init.headers } });
  const body = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${path}: ${body}`);
  return body ? JSON.parse(body) : null;
};

let password = null;
const list = await api(`/auth/v1/admin/users?per_page=1000`);
let user = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
if (!user) {
  password = process.env.ADMIN_PASSWORD || randomBytes(12).toString("base64url");
  user = await api(`/auth/v1/admin/users`, {
    method: "POST",
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: name } }),
  });
}

await api(`/rest/v1/staff?on_conflict=user_id`, {
  method: "POST",
  headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
  body: JSON.stringify({ user_id: user.id, full_name: name, role: "admin" }),
});

console.log(`Admin ready: ${email}`);
console.log(password ? `Temporary password: ${password}` : "User already existed — password unchanged.");
