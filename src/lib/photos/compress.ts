import {
  detectImageType,
  MAX_PHOTO_BYTES,
  PHOTO_BAD_TYPE,
  PHOTO_TOO_LARGE,
} from "@/lib/photos/validate";

const MAX_EDGE = 1200;
const JPEG_QUALITY = 0.88;

export async function preparePhotoFile(file: File) {
  if (file.size > MAX_PHOTO_BYTES) {
    return { error: PHOTO_TOO_LARGE };
  }

  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const detected = detectImageType(header);
  if (!detected) {
    return { error: PHOTO_BAD_TYPE };
  }

  try {
    const compressed = await compressImage(file, detected);
    if (compressed.size > MAX_PHOTO_BYTES) {
      return { error: PHOTO_TOO_LARGE };
    }
    return { file: compressed, previewUrl: URL.createObjectURL(compressed) };
  } catch {
    return { file, previewUrl: URL.createObjectURL(file) };
  }
}

async function compressImage(file: File, type: string) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  if (scale === 1 && file.size <= 400 * 1024) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }

  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const outputType = type === "image/png" ? "image/png" : type;
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(
      resolve,
      outputType,
      outputType === "image/png" ? undefined : JPEG_QUALITY,
    );
  });

  if (!blob) {
    return file;
  }

  const extension =
    outputType === "image/png" ? "png" : outputType === "image/webp" ? "webp" : "jpg";
  return new File([blob], file.name.replace(/\.[^.]+$/, `.${extension}`), {
    type: outputType,
    lastModified: Date.now(),
  });
}
