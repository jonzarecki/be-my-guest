import fs from "fs";
import os from "os";
import path from "path";
import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import Database from "better-sqlite3";
import { getDb, getRawSqlite, sqlitePath } from "./db";
import { backups } from "./db/schema";

export type BackupReason = "manual" | "scheduled" | "pre-write" | "dev-console";

export type BackupRecord = {
  id: string;
  reason: BackupReason;
  storageKey: string;
  sizeBytes: number;
  createdAt: string;
  agentKeyId: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const FULL_RETENTION_DAYS = 7;
const DAILY_RETENTION_DAYS = 30;

function backupsLocalDir(): string {
  return process.env.BACKUP_LOCAL_DIR ?? "./data/backups";
}

function tigrisConfigured(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.BUCKET_NAME,
  );
}

async function s3Client() {
  const { S3Client } = await import("@aws-sdk/client-s3");
  return new S3Client({
    region: "auto",
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
    },
  });
}

async function snapshotToTempFile(): Promise<{ tmpPath: string; sizeBytes: number }> {
  const raw = getRawSqlite();
  const tmpPath = path.join(os.tmpdir(), `bmg-backup-${nanoid(8)}.sqlite`);
  await raw.backup(tmpPath);
  const sizeBytes = fs.statSync(tmpPath).size;
  return { tmpPath, sizeBytes };
}

async function uploadSnapshot(localPath: string, key: string): Promise<void> {
  if (tigrisConfigured()) {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await s3Client();
    const body = fs.readFileSync(localPath);
    await client.send(new PutObjectCommand({ Bucket: process.env.BUCKET_NAME, Key: key, Body: body }));
    return;
  }
  const dir = backupsLocalDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(localPath, path.join(dir, path.basename(key)));
}

async function downloadSnapshot(key: string): Promise<string> {
  const dest = path.join(os.tmpdir(), `bmg-restore-${nanoid(8)}.sqlite`);
  if (tigrisConfigured()) {
    const { GetObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await s3Client();
    const res = await client.send(new GetObjectCommand({ Bucket: process.env.BUCKET_NAME, Key: key }));
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) {
      throw new Error("empty backup body");
    }
    fs.writeFileSync(dest, Buffer.from(bytes));
    return dest;
  }
  fs.copyFileSync(path.join(backupsLocalDir(), path.basename(key)), dest);
  return dest;
}

async function deleteSnapshot(key: string): Promise<void> {
  if (tigrisConfigured()) {
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await s3Client();
    await client.send(new DeleteObjectCommand({ Bucket: process.env.BUCKET_NAME, Key: key }));
    return;
  }
  try {
    fs.rmSync(path.join(backupsLocalDir(), path.basename(key)), { force: true });
  } catch {
    // best-effort cleanup only
  }
}

export function isBackupStorageConfigured(): boolean {
  return tigrisConfigured();
}

export async function createBackup(reason: BackupReason, agentKeyId: string | null = null): Promise<BackupRecord> {
  const { tmpPath, sizeBytes } = await snapshotToTempFile();
  try {
    const createdAt = new Date().toISOString();
    const id = `bkp_${nanoid(10)}`;
    const storageKey = `backups/${createdAt.slice(0, 10)}/${id}.sqlite`;
    await uploadSnapshot(tmpPath, storageKey);
    const record: BackupRecord = { id, reason, storageKey, sizeBytes, createdAt, agentKeyId };
    getDb().insert(backups).values(record).run();
    await pruneOldBackups();
    return record;
  } finally {
    fs.rmSync(tmpPath, { force: true });
  }
}

export function listBackups(): BackupRecord[] {
  return getDb()
    .select()
    .from(backups)
    .orderBy(desc(backups.createdAt))
    .all()
    .map((row) => ({ ...row, reason: row.reason as BackupReason }));
}

/**
 * Pure retention policy: keep everything from the last `FULL_RETENTION_DAYS` days,
 * then at most one backup per calendar day for the following `DAILY_RETENTION_DAYS`
 * days, then drop the rest. Exported so the policy is unit-testable without a DB.
 */
export function selectBackupIdsToKeep(
  records: { id: string; createdAt: string }[],
  now: Date = new Date(),
): Set<string> {
  const sorted = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const keep = new Set<string>();
  const seenDays = new Set<string>();
  for (const record of sorted) {
    const ageMs = now.getTime() - new Date(record.createdAt).getTime();
    if (ageMs <= FULL_RETENTION_DAYS * DAY_MS) {
      keep.add(record.id);
      continue;
    }
    if (ageMs > (FULL_RETENTION_DAYS + DAILY_RETENTION_DAYS) * DAY_MS) {
      continue;
    }
    const day = record.createdAt.slice(0, 10);
    if (!seenDays.has(day)) {
      seenDays.add(day);
      keep.add(record.id);
    }
  }
  return keep;
}

export async function pruneOldBackups(now: Date = new Date()): Promise<void> {
  const all = listBackups();
  const keep = selectBackupIdsToKeep(all, now);
  const toDelete = all.filter((record) => !keep.has(record.id));
  for (const record of toDelete) {
    await deleteSnapshot(record.storageKey);
    getDb().delete(backups).where(eq(backups.id, record.id)).run();
  }
}

export type RestoreResult = { ok: true } | { ok: false; error: "not_found" | "integrity_check_failed" };

/**
 * Downloads a backup and verifies it before use. Does NOT swap it into place —
 * callers get back a verified local file path they can act on (see restoreBackupToDisk),
 * kept separate so the integrity check is testable/callable without touching the live DB file.
 */
export async function fetchAndVerifyBackup(backupId: string): Promise<RestoreResult & { tmpPath?: string }> {
  const record = getDb().select().from(backups).where(eq(backups.id, backupId)).get();
  if (!record) {
    return { ok: false, error: "not_found" };
  }
  const tmpPath = await downloadSnapshot(record.storageKey);
  const check = new Database(tmpPath, { readonly: true });
  let integrityOk = false;
  try {
    const rows = check.pragma("integrity_check") as Array<{ integrity_check: string }>;
    integrityOk = rows.length === 1 && rows[0].integrity_check === "ok";
  } finally {
    check.close();
  }
  if (!integrityOk) {
    fs.rmSync(tmpPath, { force: true });
    return { ok: false, error: "integrity_check_failed" };
  }
  return { ok: true, tmpPath };
}

/**
 * Restores a verified backup over the live database file. The running process must
 * restart afterwards — better-sqlite3 holds an open handle to the old file and Node
 * won't see the swap otherwise. Admin-only; never call this from an agent-scoped route.
 */
export async function restoreBackupToDisk(backupId: string): Promise<RestoreResult> {
  const verified = await fetchAndVerifyBackup(backupId);
  if (!verified.ok || !verified.tmpPath) {
    return verified;
  }
  fs.copyFileSync(verified.tmpPath, sqlitePath());
  fs.rmSync(verified.tmpPath, { force: true });
  return { ok: true };
}
