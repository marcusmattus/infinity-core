// One-off copy of the old Lovable Cloud (Supabase) data into the new database.
//
//   OLD_SUPABASE_URL=https://ehrlleyzimuhfaboneyg.supabase.co \
//   OLD_SUPABASE_SERVICE_ROLE_KEY=… \
//   DATABASE_URL=postgres://… \
//   bun run db:import-lovable
//
// Reads every row through the old project's REST API with the service-role
// key (Lovable Cloud → Settings → secrets shows it as SUPABASE_SERVICE_ROLE_KEY)
// and upserts it by id, so it is safe to run more than once, e.g. a first copy
// now and a final one at cutover. Tokens, referral codes and referral links
// are kept, so existing confirm/unsubscribe/share links keep working.
import postgres from "postgres";

const OLD_URL = process.env.OLD_SUPABASE_URL?.replace(/\/+$/, "");
const OLD_KEY = process.env.OLD_SUPABASE_SERVICE_ROLE_KEY;
const DB = process.env.DATABASE_URL;
if (!OLD_URL || !OLD_KEY || !DB) {
  console.error("Set OLD_SUPABASE_URL, OLD_SUPABASE_SERVICE_ROLE_KEY and DATABASE_URL.");
  process.exit(1);
}

const sql = postgres(DB, { max: 1, onnotice: () => {} });

async function readAll(table, order = "created_at.asc,id.asc") {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${OLD_URL}/rest/v1/${table}?select=*&order=${order}`, {
      headers: {
        apikey: OLD_KEY,
        authorization: `Bearer ${OLD_KEY}`,
        range: `${from}-${from + 999}`,
      },
    });
    if (res.status === 404) return rows; // table never created there
    if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
    const page = await res.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function copy(table, columnsOf) {
  const rows = await readAll(table);
  if (!rows.length) return console.log(`${table}: 0 rows`);
  const existing = new Set(
    (await sql`select column_name from information_schema.columns where table_name = ${table}`).map(
      (r) => r.column_name,
    ),
  );
  let n = 0;
  for (const raw of rows) {
    const row = Object.fromEntries(Object.entries(columnsOf(raw)).filter(([k]) => existing.has(k)));
    for (const k of ["utm", "detail", "segment"]) if (k in row) row[k] = sql.json(row[k] ?? {});
    const cols = Object.keys(row);
    await sql`
      insert into ${sql(table)} ${sql(row, cols)}
      on conflict (id) do update set ${sql(
        row,
        cols.filter((c) => c !== "id"),
      )}
    `;
    n += 1;
  }
  console.log(`${table}: ${n} rows`);
}

try {
  await copy("dev_leads", (r) => r);
  // referred_by points at other subscribers: insert without it, then set it.
  const subs = await readAll("waitlist_subscribers");
  await copy("waitlist_subscribers", ({ referred_by, ...r }) => r);
  for (const s of subs.filter((s) => s.referred_by)) {
    await sql`update waitlist_subscribers set referred_by = ${s.referred_by} where id = ${s.id}`;
  }
  // Confirmed people mid-way through nothing yet: start them on the nurture
  // sequence at step 1, spread over the next day so it is not one big burst.
  await sql`
    update waitlist_subscribers
    set drip_next_at = now() + (random() * interval '24 hours')
    where status = 'confirmed' and drip_step = 0 and drip_next_at is null
  `;
  await copy("waitlist_events", (r) => r);
  await copy("waitlist_broadcasts", (r) => r);
  await copy("waitlist_deliveries", (r) => r);
  console.log("import finished");
} finally {
  await sql.end();
}
