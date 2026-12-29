"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canEdit, requireUser } from "@/lib/auth/session";
import { nextStudentCode } from "@/lib/auth/seed-account";
import { getDb, newId, nowIso } from "@/lib/database/client";
import { deletePhotoFile, savePhotoFile } from "@/lib/photos/storage";

export type WorkspaceState = {
  error?: string;
  success?: string;
};

async function editor() {
  const user = await requireUser();
  if (!canEdit(user)) {
    throw new Error("Your subscription is expired. Renew to edit again.");
  }
  return user;
}

function refresh(paths: string[]) {
  for (const path of paths) {
    revalidatePath(path);
  }
}

export async function createSubjectAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const name = String(formData.get("name") ?? "").trim();
    if (!name) return { error: "Enter a subject name." };
    const db = await getDb();
    await db.run(
      "INSERT INTO subjects (id, user_id, name, created_at) VALUES (?, ?, ?, ?)",
      [newId(), user.id, name, nowIso()],
    );
    refresh(["/classroom", "/dashboard"]);
    return { success: "Subject created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function archiveSubjectAction(subjectId: string) {
  const user = await editor();
  const db = await getDb();
  await db.run(
    "UPDATE subjects SET archived = 1 WHERE id = ? AND user_id = ?",
    [subjectId, user.id],
  );
  refresh(["/classroom"]);
}

export async function createClassAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const name = String(formData.get("name") ?? "").trim();
    if (!name) return { error: "Enter a class name." };
    const db = await getDb();
    await db.run(
      `INSERT INTO classes (id, user_id, subject_id, name, grade_level, school_year, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        user.id,
        String(formData.get("subjectId") ?? "") || null,
        name,
        String(formData.get("gradeLevel") ?? "").trim() || null,
        String(formData.get("schoolYear") ?? "").trim() || null,
        nowIso(),
      ],
    );
    refresh(["/classroom", "/dashboard"]);
    return { success: "Class created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function archiveClassAction(classId: string) {
  const user = await editor();
  const db = await getDb();
  await db.run("UPDATE classes SET archived = 1 WHERE id = ? AND user_id = ?", [
    classId,
    user.id,
  ]);
  refresh(["/classroom"]);
}

export async function createStudentAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const fullName = String(formData.get("fullName") ?? "").trim();
    if (!fullName) return { error: "Enter the student's full name." };
    const db = await getDb();
    const studentId = newId();
    const studentCode =
      String(formData.get("studentCode") ?? "").trim() ||
      (await nextStudentCode(db, user.id));
    await db.run(
      `INSERT INTO students (
        id, user_id, student_code, full_name, gender, birthday,
        guardian_name, guardian_contact, contact, notes, grade_level,
        section, age, enrollment_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        user.id,
        studentCode,
        fullName,
        String(formData.get("gender") ?? "").trim() || null,
        String(formData.get("birthday") ?? "").trim() || null,
        String(formData.get("guardianName") ?? "").trim() || null,
        String(formData.get("guardianContact") ?? "").trim() || null,
        String(formData.get("contact") ?? "").trim() || null,
        String(formData.get("notes") ?? "").trim() || null,
        String(formData.get("gradeLevel") ?? "").trim() || null,
        String(formData.get("section") ?? "").trim() || null,
        parseOptionalInt(formData.get("age")),
        String(formData.get("enrollmentDate") ?? "").trim() ||
          nowIso().slice(0, 10),
        nowIso(),
      ],
    );

    const classId = String(formData.get("classId") ?? "");
    if (classId) {
      await db.run(
        `INSERT INTO student_enrollments (id, user_id, student_id, class_id, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (student_id, class_id) DO NOTHING`,
        [newId(), user.id, studentId, classId, nowIso()],
      );
    }

    refresh(["/classroom", "/dashboard"]);
    redirect(`/classroom/students/${studentId}`);
  } catch (error) {
    if (isRedirect(error)) {
      throw error;
    }
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

function isRedirect(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

export async function updateStudentAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const studentId = String(formData.get("studentId") ?? "");
    const fullName = String(formData.get("fullName") ?? "").trim();
    if (!studentId || !fullName) return { error: "Enter the student's full name." };
    const db = await getDb();
    await db.run(
      `UPDATE students SET student_code = ?, full_name = ?, gender = ?, birthday = ?,
       guardian_name = ?, guardian_contact = ?, contact = ?, notes = ?,
       grade_level = ?, section = ?, age = ?, enrollment_date = ?
       WHERE id = ? AND user_id = ?`,
      [
        String(formData.get("studentCode") ?? "").trim() || null,
        fullName,
        String(formData.get("gender") ?? "").trim() || null,
        String(formData.get("birthday") ?? "").trim() || null,
        String(formData.get("guardianName") ?? "").trim() || null,
        String(formData.get("guardianContact") ?? "").trim() || null,
        String(formData.get("contact") ?? "").trim() || null,
        String(formData.get("notes") ?? "").trim() || null,
        String(formData.get("gradeLevel") ?? "").trim() || null,
        String(formData.get("section") ?? "").trim() || null,
        parseOptionalInt(formData.get("age")),
        String(formData.get("enrollmentDate") ?? "").trim() || null,
        studentId,
        user.id,
      ],
    );
    refresh(["/classroom", `/classroom/students/${studentId}`]);
    return { success: "Student updated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function archiveStudentAction(studentId: string) {
  const user = await editor();
  const db = await getDb();
  await db.run(
    "UPDATE students SET archived = 1 WHERE id = ? AND user_id = ?",
    [studentId, user.id],
  );
  refresh(["/classroom"]);
}

export async function deleteStudentAction(studentId: string) {
  const user = await editor();
  const db = await getDb();
  const student = await db.get<{ photo_path: string | null }>(
    "SELECT photo_path FROM students WHERE id = ? AND user_id = ?",
    [studentId, user.id],
  );
  if (!student) {
    return;
  }

  await deletePhotoFile(student.photo_path);
  await db.run("DELETE FROM students WHERE id = ? AND user_id = ?", [
    studentId,
    user.id,
  ]);
  refresh(["/classroom", "/dashboard"]);
  redirect("/classroom");
}

export async function updateStudentPhotoAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const studentId = String(formData.get("studentId") ?? "");
    const db = await getDb();
    const student = await db.get<{ photo_path: string | null }>(
      "SELECT photo_path FROM students WHERE id = ? AND user_id = ?",
      [studentId, user.id],
    );
    if (!student) {
      return { error: "Student not found." };
    }

    const file = formData.get("photo");
    if (!(file instanceof File) || file.size === 0) {
      return { error: "Choose a student photo to upload." };
    }

    const saved = await savePhotoFile(user.id, "student", studentId, file);
    if ("error" in saved) {
      return { error: saved.error };
    }

    if (student.photo_path && student.photo_path !== saved.path) {
      await deletePhotoFile(student.photo_path);
    }

    await db.run(
      "UPDATE students SET photo_path = ? WHERE id = ? AND user_id = ?",
      [saved.path, studentId, user.id],
    );
    refresh(["/classroom", `/classroom/students/${studentId}`]);
    return { success: "Student photo saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function removeStudentPhotoAction(studentId: string) {
  const user = await editor();
  const db = await getDb();
  const student = await db.get<{ photo_path: string | null }>(
    "SELECT photo_path FROM students WHERE id = ? AND user_id = ?",
    [studentId, user.id],
  );
  if (!student) {
    return;
  }

  await deletePhotoFile(student.photo_path);
  await db.run(
    "UPDATE students SET photo_path = NULL WHERE id = ? AND user_id = ?",
    [studentId, user.id],
  );
  refresh(["/classroom", `/classroom/students/${studentId}`]);
}

function parseOptionalInt(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!raw) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function enrollStudentAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const studentId = String(formData.get("studentId") ?? "");
    const classId = String(formData.get("classId") ?? "");
    if (!studentId || !classId) return { error: "Choose a student and class." };
    const db = await getDb();
    await db.run(
      `INSERT INTO student_enrollments (id, user_id, student_id, class_id, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (student_id, class_id) DO NOTHING`,
      [newId(), user.id, studentId, classId, nowIso()],
    );
    refresh(["/classroom", `/classroom/students/${studentId}`]);
    return { success: "Student enrolled." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function saveAttendanceAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const classId = String(formData.get("classId") ?? "");
    const sessionDate = String(formData.get("sessionDate") ?? "");
    if (!classId || !sessionDate) {
      return { error: "Choose a class and date." };
    }

    const db = await getDb();
    const existing = await db.get<{ id: string }>(
      "SELECT id FROM attendance_sessions WHERE class_id = ? AND session_date = ? AND user_id = ?",
      [classId, sessionDate, user.id],
    );

    const sessionId = existing?.id ?? newId();
    if (!existing) {
      await db.run(
        `INSERT INTO attendance_sessions (id, user_id, class_id, session_date, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [sessionId, user.id, classId, sessionDate, nowIso()],
      );
    }

    const students = await db.all<{ student_id: string }>(
      `SELECT student_id FROM student_enrollments WHERE user_id = ? AND class_id = ?`,
      [user.id, classId],
    );

    for (const student of students) {
      const status = String(formData.get(`status-${student.student_id}`) ?? "present");
      await db.run(
        `INSERT INTO attendance_records (id, user_id, session_id, student_id, status)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(session_id, student_id) DO UPDATE SET status = excluded.status`,
        [newId(), user.id, sessionId, student.student_id, status],
      );
    }

    refresh(["/attendance", "/dashboard", "/reports"]);
    return { success: existing ? "Attendance updated." : "Attendance saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function createPeriodAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const classId = String(formData.get("classId") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    if (!classId || !name) return { error: "Choose a class and period name." };

    const categories = [
      ["Written Work", Number(formData.get("ww") ?? 30)],
      ["Performance Tasks", Number(formData.get("pt") ?? 50)],
      ["Quarterly Assessment", Number(formData.get("qa") ?? 20)],
    ] as const;

    const total = categories.reduce((sum, [, weight]) => sum + weight, 0);
    if (Math.abs(total - 100) > 0.001) {
      return { error: "Category weights must total 100%." };
    }

    const periodId = newId();
    const db = await getDb();
    await db.run(
      `INSERT INTO grading_periods (id, user_id, class_id, name, rounding, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        periodId,
        user.id,
        classId,
        name,
        Number(formData.get("rounding") ?? 0),
        nowIso(),
      ],
    );

    for (const [categoryName, weight] of categories) {
      await db.run(
        "INSERT INTO grade_categories (id, user_id, period_id, name, weight) VALUES (?, ?, ?, ?, ?)",
        [newId(), user.id, periodId, categoryName, weight],
      );
    }

    refresh(["/gradebook"]);
    return { success: "Grading period created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function createAssessmentAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const title = String(formData.get("title") ?? "").trim();
    const classId = String(formData.get("classId") ?? "");
    const periodId = String(formData.get("periodId") ?? "");
    const categoryId = String(formData.get("categoryId") ?? "");
    const maxScore = Number(formData.get("maxScore") ?? 100);
    if (!title || !classId || maxScore <= 0) {
      return { error: "Enter a title, class, and maximum score." };
    }

    const db = await getDb();
    await db.run(
      `INSERT INTO assessments (
        id, user_id, class_id, period_id, category_id, title, max_score, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
      [
        newId(),
        user.id,
        classId,
        periodId || null,
        categoryId || null,
        title,
        maxScore,
        nowIso(),
      ],
    );
    refresh(["/gradebook", "/assessments", "/dashboard"]);
    return { success: "Assessment created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function saveGradeAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const assessmentId = String(formData.get("assessmentId") ?? "");
    const studentId = String(formData.get("studentId") ?? "");
    const raw = String(formData.get("score") ?? "").trim();
    const score = raw === "" ? null : Number(raw);
    if (!assessmentId || !studentId) return { error: "Choose a student." };
    if (score !== null && Number.isNaN(score)) {
      return { error: "Enter a valid score." };
    }

    const db = await getDb();
    const assessment = await db.get<{ max_score: number }>(
      "SELECT max_score FROM assessments WHERE id = ? AND user_id = ?",
      [assessmentId, user.id],
    );
    if (!assessment) return { error: "Assessment not found." };
    if (score !== null && (score < 0 || score > assessment.max_score)) {
      return { error: `Score must be between 0 and ${assessment.max_score}.` };
    }

    await db.run(
      `INSERT INTO grades (id, user_id, assessment_id, student_id, score)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(assessment_id, student_id) DO UPDATE SET score = excluded.score`,
      [newId(), user.id, assessmentId, studentId, score],
    );
    refresh(["/gradebook", "/reports"]);
    return { success: "Score saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function saveGradeFormAction(formData: FormData) {
  await saveGradeAction({}, formData);
}

export async function finalizePeriodAction(periodId: string) {
  const user = await editor();
  const db = await getDb();
  await db.run(
    "UPDATE grading_periods SET finalized = 1 WHERE id = ? AND user_id = ?",
    [periodId, user.id],
  );
  refresh(["/gradebook"]);
}

export async function addQuestionAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const assessmentId = String(formData.get("assessmentId") ?? "");
    const prompt = String(formData.get("prompt") ?? "").trim();
    if (!assessmentId || !prompt) return { error: "Enter a question." };
    const db = await getDb();
    await db.run(
      `INSERT INTO questions (
        id, user_id, assessment_id, prompt, question_type, choices, answer_key, points, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        user.id,
        assessmentId,
        prompt,
        String(formData.get("questionType") ?? "multiple_choice"),
        String(formData.get("choices") ?? "").trim() || null,
        String(formData.get("answerKey") ?? "").trim() || null,
        Number(formData.get("points") ?? 1),
        Number(formData.get("sortOrder") ?? 0),
      ],
    );
    refresh(["/assessments"]);
    return { success: "Question added." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function saveLessonAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const title = String(formData.get("title") ?? "").trim();
    if (!title) return { error: "Enter a lesson title." };
    const db = await getDb();
    await db.run(
      `INSERT INTO lesson_plans (
        id, user_id, subject_id, class_id, title, lesson_date, objectives, activities, materials, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        user.id,
        String(formData.get("subjectId") ?? "") || null,
        String(formData.get("classId") ?? "") || null,
        title,
        String(formData.get("lessonDate") ?? "") || null,
        String(formData.get("objectives") ?? "").trim() || null,
        String(formData.get("activities") ?? "").trim() || null,
        String(formData.get("materials") ?? "").trim() || null,
        String(formData.get("status") ?? "draft"),
        nowIso(),
      ],
    );
    refresh(["/lesson-planner", "/dashboard"]);
    return { success: "Lesson saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function saveDocumentAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const id = String(formData.get("id") ?? "");
    const title = String(formData.get("title") ?? "").trim() || "Untitled document";
    const content = String(formData.get("content") ?? "");
    const db = await getDb();
    if (id) {
      await db.run(
        "UPDATE documents SET title = ?, content = ?, updated_at = ? WHERE id = ? AND user_id = ?",
        [title, content, nowIso(), id, user.id],
      );
    } else {
      await db.run(
        `INSERT INTO documents (id, user_id, title, content, template, updated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          newId(),
          user.id,
          title,
          content,
          String(formData.get("template") ?? "") || null,
          nowIso(),
          nowIso(),
        ],
      );
    }
    refresh(["/maestro-docs"]);
    return { success: "Document saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function saveEventAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const title = String(formData.get("title") ?? "").trim();
    const startsAt = String(formData.get("startsAt") ?? "");
    if (!title || !startsAt) return { error: "Enter a title and date." };
    const db = await getDb();
    await db.run(
      `INSERT INTO calendar_events (id, user_id, title, event_type, starts_at, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        user.id,
        title,
        String(formData.get("eventType") ?? "reminder"),
        startsAt,
        String(formData.get("notes") ?? "").trim() || null,
        nowIso(),
      ],
    );
    refresh(["/calendar", "/dashboard"]);
    return { success: "Event saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function deleteEventAction(eventId: string) {
  const user = await editor();
  const db = await getDb();
  await db.run("DELETE FROM calendar_events WHERE id = ? AND user_id = ?", [
    eventId,
    user.id,
  ]);
  refresh(["/calendar"]);
}

export async function saveMaterialAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const title = String(formData.get("title") ?? "").trim();
    const extractedText = String(formData.get("extractedText") ?? "").trim();
    if (!title || !extractedText) {
      return { error: "Enter a title and the reviewed text." };
    }
    const db = await getDb();
    await db.run(
      `INSERT INTO learning_materials (id, user_id, title, extracted_text, source_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        user.id,
        title,
        extractedText,
        String(formData.get("sourceName") ?? "") || null,
        nowIso(),
      ],
    );
    refresh(["/maestro-snap"]);
    return { success: "Material saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}

export async function markNotificationReadAction(notificationId: string) {
  const user = await requireUser();
  const db = await getDb();
  await db.run(
    'UPDATE notifications SET "read" = 1 WHERE id = ? AND user_id = ?',
    [notificationId, user.id],
  );
  refresh(["/notifications"]);
}

export async function markAllNotificationsReadAction() {
  const user = await requireUser();
  const db = await getDb();
  await db.run('UPDATE notifications SET "read" = 1 WHERE user_id = ?', [user.id]);
  refresh(["/notifications"]);
}

export async function updateSettingsAction(
  _prev: WorkspaceState,
  formData: FormData,
): Promise<WorkspaceState> {
  try {
    const user = await editor();
    const db = await getDb();
    await db.run("UPDATE profiles SET timezone = ? WHERE user_id = ?", [
      String(formData.get("timezone") ?? "Asia/Manila"),
      user.id,
    ]);
    refresh(["/settings", "/calendar"]);
    return { success: "Settings saved." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save." };
  }
}
