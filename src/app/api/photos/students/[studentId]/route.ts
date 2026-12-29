import { getCurrentUser } from "@/lib/auth/session";
import { getStudent } from "@/lib/database/queries";
import { readPhotoFile } from "@/lib/photos/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ studentId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { studentId } = await params;
  const student = await getStudent(user.id, studentId);
  if (!student?.photo_path) {
    return new Response("Not found", { status: 404 });
  }

  const photo = await readPhotoFile(student.photo_path);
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
