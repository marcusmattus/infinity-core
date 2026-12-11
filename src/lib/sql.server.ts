import "@tanstack/react-start/server-only";
import postgres from "postgres";

/**
 * The one database connection: plain Postgres over DATABASE_URL.
 *
 * Neon (or any Postgres) works as-is. On serverless hosts use the pooled
 * connection string; `prepare: false` keeps it compatible with PgBouncer's
 * transaction mode. Timestamps come back as ISO strings rather than Date
 * objects, because every row crosses a server-function boundary as JSON.
 */

type Sql = ReturnType<typeof postgres>;

/**
 * "2026-12-11 13:20:00.123456+00" (Postgres text format, session in UTC) →
 * "2026-12-11T13:20:00.123456Z". Kept as text rather than a Date so the
 * microseconds survive: keyset cursors (broadcast batches, the live feed)
 * compare against these values and must not round down onto the last row.
 */
const TIMESTAMP_OIDS = [1114, 1184]; // timestamp, timestamptz

function toIso(value: string): string {
  const text = value.replace(" ", "T");
  if (/[+-]00(:00)?$/.test(text)) return text.replace(/[+-]00(:00)?$/, "Z");
  if (/(Z|[+-]\d\d(:?\d\d)?)$/.test(text)) {
    const date = new Date(/[+-]\d\d$/.test(text) ? `${text}:00` : text);
    return Number.isNaN(date.getTime()) ? value : date.toISOString();
  }
  return `${text}Z`; // timestamp without time zone: stored as UTC
}

function createSql(): Sql {
  const url = process.env["DATABASE_URL"];
  if (!url) {
    throw new Error("Missing environment variable DATABASE_URL. See .env.example.");
  }
  return postgres(url, {
    max: Number(process.env["DATABASE_POOL_MAX"] ?? 5),
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
    connection: { TimeZone: "UTC" },
    types: {
      isoTimestamp: {
        to: 1184,
        from: TIMESTAMP_OIDS,
        serialize: (value: unknown) =>
          value instanceof Date ? value.toISOString() : String(value),
        parse: (value: string) => toIso(value),
      },
    },
  });
}

let instance: Sql | undefined;

/** Lazily connected, so importing this module never needs the env var. */
export const sql: Sql = new Proxy(function () {} as unknown as Sql, {
  apply(_target, thisArg, args) {
    instance ??= createSql();
    return Reflect.apply(instance as unknown as (...a: unknown[]) => unknown, thisArg, args);
  },
  get(_target, prop) {
    instance ??= createSql();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

/** Postgres's unique-violation code, for insert races. */
export function isUniqueViolation(error: unknown, constraintHint?: string): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string; constraint_name?: string; message?: string };
  if (e.code !== "23505") return false;
  if (!constraintHint) return true;
  return (e.constraint_name ?? e.message ?? "").includes(constraintHint);
}
