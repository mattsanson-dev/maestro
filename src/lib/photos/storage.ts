import "server-only";

import { mkdirSync, readFileSync, unlinkSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { getDb, nowIso } from "@/lib/database/client";
import {
  extensionForType,
  validatePhotoBytes,
  type DetectedImageType,
} from "@/lib/photos/validate";

const UPLOAD_ROOT = path.join(/* turbopackIgnore: true */ process.cwd(), "data", "uploads");

export async function savePhotoFile(
  userId: string,
  kind: "teacher" | "student",
  ownerId: string,
  file: File,
) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const result = validatePhotoBytes(buffer, file.size);
  if ("error" in result) {
    return { error: result.error };
  }

  const type = result.type as DetectedImageType;
  const relative = path
    .join(
      /* turbopackIgnore: true */ userId,
      kind,
      `${ownerId}.${extensionForType(type)}`,
    )
    .replaceAll("\\", "/");

  try {
    const db = await getDb();
    await db.run(
      `INSERT INTO photo_files (path, user_id, content_type, data, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(path) DO UPDATE SET
         user_id = excluded.user_id,
         content_type = excluded.content_type,
         data = excluded.data`,
      [relative, userId, type, buffer.toString("base64"), nowIso()],
    );
  } catch {
    return { error: "Could not save this photo." };
  }

  if (!process.env.VERCEL) {
    const absolute = resolveUploadPath(relative);
    if (absolute) {
      mkdirSync(path.dirname(absolute), { recursive: true });
      writeFileSync(absolute, buffer);
    }
  }

  return { path: relative };
}

export async function readPhotoFile(relativePath: string) {
  try {
    const db = await getDb();
    const stored = await db.get<{ content_type: string; data: string }>(
      "SELECT content_type, data FROM photo_files WHERE path = ?",
      [relativePath],
    );
    if (stored?.data) {
      const bytes = Buffer.from(stored.data, "base64");
      const type = validatePhotoBytes(bytes);
      if (!("error" in type)) {
        return {
          bytes,
          contentType: stored.content_type || type.type,
        };
      }
    }
  } catch {
    // Fall back to a local file when the hosted photo row is missing.
  }

  const absolute = resolveUploadPath(relativePath);
  if (!absolute || !existsSync(absolute)) {
    return null;
  }

  const bytes = readFileSync(absolute);
  const type = validatePhotoBytes(bytes);
  if ("error" in type) {
    return null;
  }

  return {
    bytes,
    contentType: type.type,
  };
}

export async function deletePhotoFile(relativePath: string | null | undefined) {
  if (!relativePath) {
    return;
  }

  try {
    const db = await getDb();
    await db.run("DELETE FROM photo_files WHERE path = ?", [relativePath]);
  } catch {
    // Keep going so a missing database row does not block local cleanup.
  }

  const absolute = resolveUploadPath(relativePath);
  if (absolute && existsSync(absolute)) {
    unlinkSync(absolute);
  }
}

function resolveUploadPath(relativePath: string) {
  const root = path.resolve(UPLOAD_ROOT);
  const absolute = path.resolve(/* turbopackIgnore: true */ root, relativePath);
  if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
    return null;
  }
  return absolute;
}
