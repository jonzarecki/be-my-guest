import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

export type Db = BetterSQLite3Database<typeof schema>;

let cached: Db | undefined;
let cachedRaw: Database.Database | undefined;

export function sqlitePath(): string {
  const raw = process.env.DATABASE_URL ?? "file:./data/bmg.sqlite";
  return raw.replace(/^file:/, "");
}

export function getDb(): Db {
  if (cached) {
    return cached;
  }
  const file = sqlitePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.exec(DDL);
  cachedRaw = sqlite;
  cached = drizzle(sqlite, { schema });
  return cached;
}

/** Raw better-sqlite3 handle, for operations Drizzle doesn't expose (e.g. online `.backup()`). */
export function getRawSqlite(): Database.Database {
  getDb();
  if (!cachedRaw) {
    throw new Error("sqlite not initialized");
  }
  return cachedRaw;
}

/** Idempotent schema for greenfield (no migration runner in v1). */
const DDL = `
CREATE TABLE IF NOT EXISTS seasons (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  timezone TEXT NOT NULL,
  default_locale TEXT NOT NULL,
  supported_locales TEXT NOT NULL,
  google_form_id TEXT,
  google_response_sheet_id TEXT,
  starts_at TEXT NOT NULL,
  signup_opens_at TEXT,
  dinner_window_start TEXT,
  dinner_window_end TEXT
);
CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  instagram TEXT,
  city TEXT,
  address TEXT NOT NULL,
  diet TEXT NOT NULL DEFAULT '',
  season_admin INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS signups (
  id TEXT PRIMARY KEY,
  season_id TEXT NOT NULL REFERENCES seasons(id),
  person_id TEXT NOT NULL REFERENCES people(id),
  format TEXT NOT NULL,
  partner_name TEXT,
  who_i_know TEXT,
  notes TEXT,
  sheet_row_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
);
CREATE TABLE IF NOT EXISTS groups (
  id TEXT PRIMARY KEY,
  season_id TEXT NOT NULL REFERENCES seasons(id),
  display_number INTEGER NOT NULL,
  format TEXT NOT NULL,
  whatsapp_invite_url TEXT,
  memberships_locked INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS memberships (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id),
  person_id TEXT NOT NULL REFERENCES people(id),
  role TEXT NOT NULL DEFAULT 'participant'
);
CREATE UNIQUE INDEX IF NOT EXISTS memberships_group_person ON memberships(group_id, person_id);
CREATE TABLE IF NOT EXISTS host_units (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id),
  kind TEXT NOT NULL,
  plus_one_name TEXT
);
CREATE TABLE IF NOT EXISTS host_unit_members (
  id TEXT PRIMARY KEY,
  host_unit_id TEXT NOT NULL REFERENCES host_units(id),
  person_id TEXT NOT NULL REFERENCES people(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS hum_unit_person ON host_unit_members(host_unit_id, person_id);
CREATE TABLE IF NOT EXISTS dinners (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id),
  host_unit_id TEXT NOT NULL REFERENCES host_units(id),
  starts_at TEXT,
  address TEXT NOT NULL,
  access_notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  scores_revealed_at TEXT,
  google_calendar_event_id TEXT
);
CREATE TABLE IF NOT EXISTS ballots (
  id TEXT PRIMARY KEY,
  dinner_id TEXT NOT NULL REFERENCES dinners(id),
  grader_id TEXT NOT NULL REFERENCES people(id),
  food INTEGER NOT NULL,
  hagasha INTEGER NOT NULL,
  hospitality INTEGER NOT NULL,
  general INTEGER NOT NULL,
  submitted_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ballots_dinner_grader ON ballots(dinner_id, grader_id);
CREATE TABLE IF NOT EXISTS polls (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id),
  dinner_id TEXT,
  locked_at TEXT
);
CREATE TABLE IF NOT EXISTS poll_options (
  id TEXT PRIMARY KEY,
  poll_id TEXT NOT NULL REFERENCES polls(id),
  starts_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS poll_votes (
  id TEXT PRIMARY KEY,
  option_id TEXT NOT NULL REFERENCES poll_options(id),
  person_id TEXT NOT NULL REFERENCES people(id),
  choice TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS poll_votes_option_person ON poll_votes(option_id, person_id);
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  dinner_id TEXT NOT NULL REFERENCES dinners(id),
  kind TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  uploaded_by TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tokens (
  id TEXT PRIMARY KEY,
  secret TEXT NOT NULL UNIQUE,
  person_id TEXT NOT NULL REFERENCES people(id),
  scope TEXT NOT NULL,
  foreign_id TEXT NOT NULL,
  expires_at TEXT
);
CREATE TABLE IF NOT EXISTS acquaintances (
  id TEXT PRIMARY KEY,
  season_id TEXT NOT NULL REFERENCES seasons(id),
  person_a_id TEXT NOT NULL REFERENCES people(id),
  person_b_id TEXT NOT NULL REFERENCES people(id)
);
CREATE TABLE IF NOT EXISTS agent_keys (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,
  hash TEXT NOT NULL,
  scopes TEXT NOT NULL,
  season_ids TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  agent_key_id TEXT,
  action TEXT NOT NULL,
  season_id TEXT,
  created_at TEXT NOT NULL,
  meta TEXT
);
CREATE TABLE IF NOT EXISTS backups (
  id TEXT PRIMARY KEY,
  reason TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  agent_key_id TEXT
);
CREATE TABLE IF NOT EXISTS idempotency_keys (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL,
  agent_key_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  response_status INTEGER NOT NULL,
  response_body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idem_key_agent_endpoint ON idempotency_keys(key, agent_key_id, endpoint);
`;
