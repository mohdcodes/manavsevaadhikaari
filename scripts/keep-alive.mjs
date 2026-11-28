// Pings the deployed site so the Render free instance never goes to sleep.
// Runs only while this terminal/PC is on — for 24/7 use a free cron service (see README).
//
// Usage:
//   node scripts/keep-alive.mjs https://your-site.onrender.com          (every 5 min)
//   node scripts/keep-alive.mjs https://your-site.onrender.com 30       (every 30 s)

const base = (process.argv[2] || process.env.KEEP_ALIVE_URL || "").replace(/\/$/, "");
const seconds = Math.max(10, Number(process.argv[3] || process.env.KEEP_ALIVE_SECONDS || 300));
if (!/^https?:\/\//.test(base)) {
  console.error("Usage: node scripts/keep-alive.mjs <site-url> [seconds]");
  process.exit(1);
}
const url = `${base}/api/health`;

async function ping() {
  const t = Date.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(90_000), headers: { "User-Agent": "keep-alive" } });
    const body = await res.json().catch(() => ({}));
    console.log(`${new Date().toLocaleTimeString()}  ${res.status}  db=${body.db ?? "?"}  ${Date.now() - t} ms`);
  } catch (e) {
    console.log(`${new Date().toLocaleTimeString()}  FAILED  ${e instanceof Error ? e.message : e}`);
  }
}

console.log(`Pinging ${url} every ${seconds}s — Ctrl+C to stop`);
await ping();
setInterval(ping, seconds * 1000);
