import { describe, expect, it } from "vitest";
import {
  detectImageType,
  MAX_PHOTO_BYTES,
  PHOTO_TOO_LARGE,
  validatePhotoBytes,
} from "@/lib/photos/validate";

describe("photo validation", () => {
  it("detects jpeg, png, and webp magic bytes", () => {
    expect(detectImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "image/jpeg",
    );
    expect(
      detectImageType(
        Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe("image/png");
    expect(
      detectImageType(
        Uint8Array.from([
          0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
        ]),
      ),
    ).toBe("image/webp");
  });

  it("rejects files larger than 5 MB", () => {
    const bytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);
    expect(validatePhotoBytes(bytes, MAX_PHOTO_BYTES + 1)).toEqual({
      error: PHOTO_TOO_LARGE,
    });
  });

  it("rejects files whose contents are not a supported image", () => {
    expect(validatePhotoBytes(Uint8Array.from([0x00, 0x01, 0x02]))).toEqual({
      error: "Use a JPG, JPEG, PNG, or WEBP image.",
    });
  });
});
