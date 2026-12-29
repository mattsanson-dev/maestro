import "server-only";

import { getDb } from "@/lib/database/client";

export type Subject = {
  id: string;
  name: string;
  archived: number;
};

export type ClassRecord = {
  id: string;
  name: string;
  subject_id: string | null;
  subject_name: string | null;
  grade_level: string | null;
  school_year: string | null;
  archived: number;
};

export type Student = {
  id: string;
  student_code: string | null;
  full_name: string;
  gender: string | null;
  birthday: string | null;
  guardian_name: string | null;
  guardian_contact: string | null;
  contact: string | null;
  notes: string | null;
  photo_path: string | null;
  grade_level: string | null;
  section: string | null;
  age: number | null;
  enrollment_date: string | null;
  created_at: string;
  archived: number;
};

const STUDENT_COLUMNS = `id, student_code, full_name, gender, birthday, guardian_name,
  guardian_contact, contact, notes, photo_path, grade_level, section, age,
  enrollment_date, created_at, archived`;

export type GradingPeriod = {
  id: string;
  class_id: string;
  name: string;
  rounding: number;
  finalized: number;
};

export type GradeCategory = {
  id: string;
  period_id: string;
  name: string;
  weight: number;
};

export type Assessment = {
  id: string;
  class_id: string | null;
  period_id: string | null;
  category_id: string | null;
  title: string;
  max_score: number;
  status: string;
  created_at: string;
};

export type GradeRow = {
  assessment_id: string;
  student_id: string;
  score: number | null;
};

export type LessonPlan = {
  id: string;
  title: string;
  lesson_date: string | null;
  objectives: string | null;
  activities: string | null;
  materials: string | null;
  status: string;
  subject_id: string | null;
  class_id: string | null;
};

export type DocumentRecord = {
  id: string;
  title: string;
  content: string;
  template: string | null;
  updated_at: string;
};

export type CalendarEvent = {
  id: string;
  title: string;
  event_type: string;
  starts_at: string;
  notes: string | null;
};

export type NotificationRecord = {
  id: string;
  title: string;
  body: string;
  read: number;
  created_at: string;
};

export type LearningMaterial = {
  id: string;
  title: string;
  extracted_text: string;
  source_name: string | null;
  created_at: string;
};

export type AttendanceSession = {
  id: string;
  class_id: string;
  class_name: string;
  session_date: string;
};

function asCount(value: number | string | null | undefined) {
  return Number(value ?? 0);
}

export async function listSubjects(userId: string, includeArchived = false) {
  const db = await getDb();
  return db.all<Subject>(
    `SELECT id, name, archived FROM subjects
     WHERE user_id = ? ${includeArchived ? "" : "AND archived = 0"}
     ORDER BY name`,
    [userId],
  );
}

export async function listClasses(userId: string, includeArchived = false) {
  const db = await getDb();
  return db.all<ClassRecord>(
    `SELECT classes.id, classes.name, classes.subject_id, subjects.name AS subject_name,
            classes.grade_level, classes.school_year, classes.archived
     FROM classes
     LEFT JOIN subjects ON subjects.id = classes.subject_id
     WHERE classes.user_id = ? ${includeArchived ? "" : "AND classes.archived = 0"}
     ORDER BY classes.name`,
    [userId],
  );
}

export async function listStudents(userId: string, includeArchived = false) {
  const db = await getDb();
  return db.all<Student>(
    `SELECT ${STUDENT_COLUMNS}
     FROM students
     WHERE user_id = ? ${includeArchived ? "" : "AND archived = 0"}
     ORDER BY full_name`,
    [userId],
  );
}

export async function searchStudents(
  userId: string,
  filters: {
    query?: string;
    gradeLevel?: string;
    section?: string;
    subjectId?: string;
  },
) {
  const clauses = ["students.user_id = ?", "students.archived = 0"];
  const values: Array<string> = [userId];

  if (filters.query) {
    clauses.push("(students.full_name LIKE ? OR students.student_code LIKE ?)");
    values.push(`%${filters.query}%`, `%${filters.query}%`);
  }
  if (filters.gradeLevel) {
    clauses.push("students.grade_level = ?");
    values.push(filters.gradeLevel);
  }
  if (filters.section) {
    clauses.push("students.section = ?");
    values.push(filters.section);
  }
  if (filters.subjectId) {
    clauses.push(`EXISTS (
      SELECT 1 FROM student_enrollments
      JOIN classes ON classes.id = student_enrollments.class_id
      WHERE student_enrollments.student_id = students.id
        AND classes.subject_id = ?
    )`);
    values.push(filters.subjectId);
  }

  const db = await getDb();
  return db.all<Student>(
    `SELECT ${STUDENT_COLUMNS}
     FROM students
     WHERE ${clauses.join(" AND ")}
     ORDER BY students.full_name`,
    values,
  );
}

export async function getStudent(userId: string, studentId: string) {
  const db = await getDb();
  return db.get<Student>(
    `SELECT ${STUDENT_COLUMNS}
     FROM students WHERE user_id = ? AND id = ?`,
    [userId, studentId],
  );
}

export async function listClassStudents(userId: string, classId: string) {
  const db = await getDb();
  return db.all<Student>(
    `SELECT students.id, students.student_code, students.full_name, students.gender,
            students.birthday, students.guardian_name, students.guardian_contact,
            students.contact, students.notes, students.photo_path, students.grade_level,
            students.section, students.age, students.enrollment_date, students.created_at,
            students.archived
     FROM student_enrollments
     JOIN students ON students.id = student_enrollments.student_id
     WHERE student_enrollments.user_id = ? AND student_enrollments.class_id = ?
       AND students.archived = 0
     ORDER BY students.full_name`,
    [userId, classId],
  );
}

export async function listStudentClasses(userId: string, studentId: string) {
  const db = await getDb();
  return db.all<{
    id: string;
    name: string;
    grade_level: string | null;
    subject_name: string | null;
  }>(
    `SELECT classes.id, classes.name, classes.grade_level, subjects.name AS subject_name
     FROM student_enrollments
     JOIN classes ON classes.id = student_enrollments.class_id
     LEFT JOIN subjects ON subjects.id = classes.subject_id
     WHERE student_enrollments.user_id = ? AND student_enrollments.student_id = ?
     ORDER BY classes.name`,
    [userId, studentId],
  );
}

export async function listStudentSubjects(userId: string, studentId: string) {
  const db = await getDb();
  return db.all<{ id: string; name: string }>(
    `SELECT DISTINCT subjects.id, subjects.name
     FROM student_enrollments
     JOIN classes ON classes.id = student_enrollments.class_id
     JOIN subjects ON subjects.id = classes.subject_id
     WHERE student_enrollments.user_id = ? AND student_enrollments.student_id = ?
     ORDER BY subjects.name`,
    [userId, studentId],
  );
}

export async function listStudentPerformance(userId: string, studentId: string) {
  const db = await getDb();
  return db.all<{
    title: string;
    max_score: number;
    created_at: string;
    score: number | null;
    class_name: string | null;
  }>(
    `SELECT assessments.title, assessments.max_score, assessments.created_at,
            grades.score, classes.name AS class_name
     FROM assessments
     LEFT JOIN grades ON grades.assessment_id = assessments.id AND grades.student_id = ?
     LEFT JOIN classes ON classes.id = assessments.class_id
     WHERE assessments.user_id = ?
       AND (
         assessments.class_id IS NULL
         OR assessments.class_id IN (
           SELECT class_id FROM student_enrollments
           WHERE user_id = ? AND student_id = ?
         )
       )
     ORDER BY assessments.created_at DESC`,
    [studentId, userId, userId, studentId],
  );
}

export async function listStudentSubjectLinks(userId: string) {
  const db = await getDb();
  return db.all<{
    student_id: string;
    subject_id: string;
    subject_name: string;
  }>(
    `SELECT student_enrollments.student_id, subjects.id AS subject_id, subjects.name AS subject_name
     FROM student_enrollments
     JOIN classes ON classes.id = student_enrollments.class_id
     JOIN subjects ON subjects.id = classes.subject_id
     WHERE student_enrollments.user_id = ?
     ORDER BY subjects.name`,
    [userId],
  );
}

export async function listStudentAttendance(userId: string, studentId: string) {
  const db = await getDb();
  return db.all<{
    session_date: string;
    status: string;
    class_name: string;
  }>(
    `SELECT attendance_sessions.session_date, attendance_records.status, classes.name AS class_name
     FROM attendance_records
     JOIN attendance_sessions ON attendance_sessions.id = attendance_records.session_id
     JOIN classes ON classes.id = attendance_sessions.class_id
     WHERE attendance_records.user_id = ? AND attendance_records.student_id = ?
     ORDER BY attendance_sessions.session_date DESC
     LIMIT 20`,
    [userId, studentId],
  );
}

export async function listStudentFilterOptions(userId: string) {
  const db = await getDb();
  const grades = await db.all<{ value: string }>(
    `SELECT DISTINCT grade_level AS value FROM students
     WHERE user_id = ? AND archived = 0 AND grade_level IS NOT NULL AND grade_level != ''
     ORDER BY grade_level`,
    [userId],
  );
  const sections = await db.all<{ value: string }>(
    `SELECT DISTINCT section AS value FROM students
     WHERE user_id = ? AND archived = 0 AND section IS NOT NULL AND section != ''
     ORDER BY section`,
    [userId],
  );
  return {
    gradeLevels: grades.map((row) => row.value),
    sections: sections.map((row) => row.value),
  };
}

export async function dashboardStats(userId: string) {
  const db = await getDb();
  const students = await db.get<{ count: number | string }>(
    "SELECT COUNT(*) AS count FROM students WHERE user_id = ? AND archived = 0",
    [userId],
  );
  const subjects = await db.get<{ count: number | string }>(
    "SELECT COUNT(*) AS count FROM subjects WHERE user_id = ? AND archived = 0",
    [userId],
  );
  const classes = await db.get<{ count: number | string }>(
    "SELECT COUNT(*) AS count FROM classes WHERE user_id = ? AND archived = 0",
    [userId],
  );
  const pending = await db.get<{ count: number | string }>(
    `SELECT COUNT(*) AS count FROM assessments
     WHERE user_id = ? AND status != 'graded'`,
    [userId],
  );
  const unread = await db.get<{ count: number | string }>(
    'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND "read" = 0',
    [userId],
  );

  return {
    students: asCount(students?.count),
    subjects: asCount(subjects?.count),
    classes: asCount(classes?.count),
    pendingAssessments: asCount(pending?.count),
    unreadNotifications: asCount(unread?.count),
  };
}

export async function listPeriods(userId: string, classId?: string) {
  const db = await getDb();
  if (classId) {
    return db.all<GradingPeriod>(
      `SELECT id, class_id, name, rounding, finalized
       FROM grading_periods WHERE user_id = ? AND class_id = ?
       ORDER BY created_at DESC`,
      [userId, classId],
    );
  }
  return db.all<GradingPeriod>(
    `SELECT id, class_id, name, rounding, finalized
     FROM grading_periods WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId],
  );
}

export async function listCategories(userId: string, periodId: string) {
  const db = await getDb();
  return db.all<GradeCategory>(
    `SELECT id, period_id, name, weight FROM grade_categories
     WHERE user_id = ? AND period_id = ? ORDER BY name`,
    [userId, periodId],
  );
}

export async function listAssessments(userId: string, classId?: string) {
  const db = await getDb();
  if (classId) {
    return db.all<Assessment>(
      `SELECT id, class_id, period_id, category_id, title, max_score, status, created_at
       FROM assessments WHERE user_id = ? AND class_id = ?
       ORDER BY created_at DESC`,
      [userId, classId],
    );
  }
  return db.all<Assessment>(
    `SELECT id, class_id, period_id, category_id, title, max_score, status, created_at
     FROM assessments WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId],
  );
}

export async function getAssessment(userId: string, assessmentId: string) {
  const db = await getDb();
  return db.get<Assessment>(
    `SELECT id, class_id, period_id, category_id, title, max_score, status, created_at
     FROM assessments WHERE user_id = ? AND id = ?`,
    [userId, assessmentId],
  );
}

export async function listGrades(userId: string, assessmentIds: string[]) {
  if (assessmentIds.length === 0) {
    return [] as GradeRow[];
  }
  const placeholders = assessmentIds.map(() => "?").join(", ");
  const db = await getDb();
  return db.all<GradeRow>(
    `SELECT assessment_id, student_id, score FROM grades
     WHERE user_id = ? AND assessment_id IN (${placeholders})`,
    [userId, ...assessmentIds],
  );
}

export async function listQuestions(userId: string, assessmentId: string) {
  const db = await getDb();
  return db.all<{
    id: string;
    prompt: string;
    question_type: string;
    choices: string | null;
    answer_key: string | null;
    points: number;
    sort_order: number;
  }>(
    `SELECT id, prompt, question_type, choices, answer_key, points, sort_order
     FROM questions WHERE user_id = ? AND assessment_id = ?
     ORDER BY sort_order, prompt`,
    [userId, assessmentId],
  );
}

export async function listLessons(userId: string) {
  const db = await getDb();
  return db.all<LessonPlan>(
    `SELECT id, title, lesson_date, objectives, activities, materials, status, subject_id, class_id
     FROM lesson_plans WHERE user_id = ? ORDER BY lesson_date DESC, created_at DESC`,
    [userId],
  );
}

export async function listDocuments(userId: string) {
  const db = await getDb();
  return db.all<DocumentRecord>(
    `SELECT id, title, content, template, updated_at FROM documents
     WHERE user_id = ? ORDER BY updated_at DESC`,
    [userId],
  );
}

export async function getDocument(userId: string, documentId: string) {
  const db = await getDb();
  return db.get<DocumentRecord>(
    `SELECT id, title, content, template, updated_at FROM documents
     WHERE user_id = ? AND id = ?`,
    [userId, documentId],
  );
}

export async function listEvents(userId: string) {
  const db = await getDb();
  return db.all<CalendarEvent>(
    `SELECT id, title, event_type, starts_at, notes FROM calendar_events
     WHERE user_id = ? ORDER BY starts_at`,
    [userId],
  );
}

export async function listNotifications(userId: string) {
  const db = await getDb();
  return db.all<NotificationRecord>(
    `SELECT id, title, body, "read", created_at FROM notifications
     WHERE user_id = ? ORDER BY created_at DESC`,
    [userId],
  );
}

export async function listMaterials(userId: string) {
  const db = await getDb();
  return db.all<LearningMaterial>(
    `SELECT id, title, extracted_text, source_name, created_at
     FROM learning_materials WHERE user_id = ? ORDER BY created_at DESC`,
    [userId],
  );
}

export async function listAttendanceSessions(userId: string, classId?: string) {
  const db = await getDb();
  if (classId) {
    return db.all<AttendanceSession>(
      `SELECT attendance_sessions.id, attendance_sessions.class_id, classes.name AS class_name,
              attendance_sessions.session_date
       FROM attendance_sessions
       JOIN classes ON classes.id = attendance_sessions.class_id
       WHERE attendance_sessions.user_id = ? AND attendance_sessions.class_id = ?
       ORDER BY attendance_sessions.session_date DESC`,
      [userId, classId],
    );
  }
  return db.all<AttendanceSession>(
    `SELECT attendance_sessions.id, attendance_sessions.class_id, classes.name AS class_name,
            attendance_sessions.session_date
     FROM attendance_sessions
     JOIN classes ON classes.id = attendance_sessions.class_id
     WHERE attendance_sessions.user_id = ?
     ORDER BY attendance_sessions.session_date DESC`,
    [userId],
  );
}

export async function getAttendanceSession(
  userId: string,
  classId: string,
  sessionDate: string,
) {
  const db = await getDb();
  return db.get<{ id: string }>(
    `SELECT id FROM attendance_sessions
     WHERE user_id = ? AND class_id = ? AND session_date = ?`,
    [userId, classId, sessionDate],
  );
}

export async function listAttendanceRecords(userId: string, sessionId: string) {
  const db = await getDb();
  return db.all<{ student_id: string; status: string }>(
    `SELECT student_id, status FROM attendance_records
     WHERE user_id = ? AND session_id = ?`,
    [userId, sessionId],
  );
}

export async function attendanceSummary(userId: string) {
  const db = await getDb();
  const rows = await db.all<{
    class_name: string;
    total: number | string;
    present_like: number | string;
  }>(
    `SELECT classes.name AS class_name,
            COUNT(attendance_records.id) AS total,
            SUM(CASE WHEN attendance_records.status IN ('present', 'late') THEN 1 ELSE 0 END) AS present_like
     FROM attendance_records
     JOIN attendance_sessions ON attendance_sessions.id = attendance_records.session_id
     JOIN classes ON classes.id = attendance_sessions.class_id
     WHERE attendance_records.user_id = ?
     GROUP BY classes.id, classes.name
     ORDER BY classes.name`,
    [userId],
  );
  return rows.map((row) => ({
    class_name: row.class_name,
    total: asCount(row.total),
    present_like: asCount(row.present_like),
  }));
}

export async function localDataCounts(userId: string) {
  const db = await getDb();
  const count = async (table: string) => {
    const row = await db.get<{ count: number | string }>(
      `SELECT COUNT(*) AS count FROM ${table} WHERE user_id = ?`,
      [userId],
    );
    return asCount(row?.count);
  };

  return {
    subjects: await count("subjects"),
    classes: await count("classes"),
    students: await count("students"),
    attendance: await count("attendance_sessions"),
    assessments: await count("assessments"),
    documents: await count("documents"),
    lessons: await count("lesson_plans"),
    events: await count("calendar_events"),
  };
}
