/**
 * Safe local DB console for ad-hoc Cursor-session work.
 *
 * Usage: npm run db:console
 *
 * - Always takes an automatic backup before opening a write-capable handle —
 *   not a manual step anyone has to remember.
 * - Refuses to point at anything that doesn't look like a local file unless
 *   CONFIRM_PROD=1 is set, to prevent accidentally running ad-hoc queries
 *   against the production database from a laptop.
 * - For real production inspection, prefer Fly's own tooling instead of this
 *   script: `fly ssh console -a be-my-guest` then sqlite3 on the volume, or
 *   `fly proxy 10001:22` + sftp to pull a read-only copy. This script is for
 *   local/dev work only.
 */
import repl from "repl";
import { createBackup } from "../src/lib/backup";
import { getDb, getRawSqlite, sqlitePath } from "../src/lib/db";
import * as schema from "../src/lib/db/schema";
import * as mutations from "../src/lib/mutations";
import * as queries from "../src/lib/queries";

function looksLocal(databaseUrl: string): boolean {
  const filePath = databaseUrl.replace(/^file:/, "");
  // Fly mounts the volume at /data — an absolute path rooted there is production.
  return !filePath.startsWith("/data/");
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL ?? "file:./data/bmg.sqlite";
  if (!looksLocal(databaseUrl) && process.env.CONFIRM_PROD !== "1") {
    console.error(
      `Refusing to open "${databaseUrl}" — it looks like a production path.\n` +
        "Set CONFIRM_PROD=1 if you really mean it, or prefer `fly ssh console` for real prod access.",
    );
    process.exit(1);
  }

  console.log(`Backing up ${sqlitePath()} before opening the console...`);
  const backup = await createBackup("dev-console", null);
  console.log(`Backup ${backup.id} saved (${backup.storageKey}).`);

  const server = repl.start({ prompt: "bmg> " });
  server.context.db = getDb();
  server.context.raw = getRawSqlite();
  server.context.schema = schema;
  server.context.queries = queries;
  server.context.mutations = mutations;
  console.log("Ready. `db` (drizzle), `raw` (better-sqlite3), `schema`, `queries`, `mutations` are in scope.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
