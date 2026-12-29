import { getCurrentUser } from "@/lib/auth/session";
import { readPhotoFile } from "@/lib/photos/storage";

export async function GET() {
  const user = await getCurrentUser();
  if (!user?.photoPath) {
    return new Response("Not found", { status: 404 });
  }

  const photo = await readPhotoFile(user.photoPath);
  if (!photo) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(photo.bytes, {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": "private, max-age=0, must-revalidate",
    },
  });
}
