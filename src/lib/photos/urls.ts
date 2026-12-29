export function teacherPhotoUrl(photoPath: string | null | undefined) {
  return photoPath ? `/api/photos/teacher?v=${encodeURIComponent(photoPath)}` : null;
}

export function studentPhotoUrl(
  studentId: string,
  photoPath: string | null | undefined,
) {
  return photoPath
    ? `/api/photos/students/${studentId}?v=${encodeURIComponent(photoPath)}`
    : null;
}

export function initialsFor(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
