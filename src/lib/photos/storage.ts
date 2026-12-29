import "server-only";

import { mkdirSync, readFileSync, unlinkSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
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
  const relative = path.join(
    /* turbopackIgnore: true */ userId,
    kind,
    `${ownerId}.${extensionForType(type)}`,
  );
  const absolute = resolveUploadPath(relative);
  if (!absolute) {
    return { error: "Could not save this photo." };
  }

  mkdirSync(path.dirname(absolute), { recursive: true });
  writeFileSync(absolute, buffer);
  return { path: relative.replaceAll("\\", "/") };
}

export function readPhotoFile(relativePath: string) {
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

export function deletePhotoFile(relativePath: string | null | undefined) {
  if (!relativePath) {
    return;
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
