import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// Thư viện test nằm trong web/node_modules.
const require = createRequire(new URL("../../web/package.json", import.meta.url));
const { PGlite } = require("@electric-sql/pglite");

const migrations = fileURLToPath(new URL("../migrations/", import.meta.url));

/** Postgres thật (PGlite) với phần khung auth và realtime tối thiểu mà Supabase cung cấp sẵn. */
export async function createDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create schema realtime;
    create table realtime.messages (n serial, topic text, extension text, payload jsonb, event text, private boolean);
    alter table realtime.messages enable row level security;
    create function realtime.topic() returns text language sql stable as
      $$ select nullif(current_setting('realtime.topic', true), '') $$;
    create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as
      $$ insert into realtime.messages (payload, event, topic, private, extension) values (payload, event, topic, private, 'broadcast') $$;
    grant usage on schema realtime to anon, authenticated;
    grant select, insert on realtime.messages to anon, authenticated;
    grant usage on all sequences in schema realtime to anon, authenticated;
    grant usage on schema auth, public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  `);
  for (const file of readdirSync(migrations).sort()) {
    await db.exec(readFileSync(migrations + file, "utf8"));
  }

  const as = async (role: string, uid: string, sql: string, params: unknown[] = []): Promise<any[]> =>
    db.transaction(async (tx: any) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid]);
      await tx.exec(`set local role ${role}`);
      return (await tx.query(sql, params)).rows;
    });

  return {
    db,
    as: (uid: string, sql: string, params?: unknown[]) => as("authenticated", uid, sql, params),
    anon: (sql: string, params?: unknown[]) => as("anon", "", sql, params),
    async user(n: number, name: string) {
      const id = `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
      await db.query("insert into auth.users (id) values ($1)", [id]);
      await as("authenticated", id, "select set_display_name($1)", [name]);
      return id;
    },
  };
}
