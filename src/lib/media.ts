import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { getDb } from "./db";
import { media } from "./db/schema";

export function uploadDir(): string {
  return process.env.UPLOAD_DIR ?? "./public/uploads";
}

export async function storeMedia(
  file: File,
  dinnerId: string,
  kind: "menu" | "photo",
  uploadedBy: string | null,
): Promise<string> {
  const dir = path.join(uploadDir(), dinnerId);
  fs.mkdirSync(dir, { recursive: true });
  const ext = path.extname(file.name) || ".bin";
  const filename = `${kind}-${nanoid(8)}${ext}`;
  const abs = path.join(dir, filename);
  const buf = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(abs, buf);
  const publicPath = `/uploads/${dinnerId}/${filename}`;
  getDb()
    .insert(media)
    .values({
      id: `media_${nanoid(8)}`,
      dinnerId,
      kind,
      storageKey: publicPath,
      uploadedBy,
      createdAt: new Date().toISOString(),
    })
    .run();
  return publicPath;
}
