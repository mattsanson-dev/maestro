import "server-only";

import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { neon } from "@neondatabase/serverless";
import { ensureWorkspaceAccount } from "@/lib/auth/seed-account";
import { DatabaseUnavailableError } from "@/lib/database/errors";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "maestro.db");

export type SqlValue = string | number | null;

export type AppDatabase = {
  get<T>(sql: string, params?: SqlValue[]): Promise<T | undefined>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  exec(sql: string): Promise<void>;
};

let database: AppDatabase | null = null;
let opening: Promise<AppDatabase> | null = null;

export async function getDb() {
  if (database) {
    return database;
  }
  if (!opening) {
    opening = openDatabase();
  }
  try {
    database = await opening;
    return database;
  } catch (error) {
    opening = null;
    database = null;
    if (error instanceof DatabaseUnavailableError) {
      throw error;
    }
    throw new DatabaseUnavailableError();
  }
}

async function openDatabase() {
  const hostedUrl = process.env.DATABASE_URL?.trim();
  if (hostedUrl) {
    const db = openPostgres(hostedUrl);
    await migratePostgres(db);
    await ensureWorkspaceAccount(db);
    await backfillCodes(db);
    return db;
  }

  if (process.env.VERCEL) {
    throw new DatabaseUnavailableError();
  }

  const db = openSqlite();
  await ensureWorkspaceAccount(db);
  await backfillCodes(db);
  return db;
}

function openSqlite(): AppDatabase {
  mkdirSync(DATA_DIR, { recursive: true });
  mkdirSync(path.join(DATA_DIR, "uploads"), { recursive: true });

  const sqlite = new DatabaseSync(DB_PATH);
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec("PRAGMA journal_mode = WAL;");
  migrateSqlite(sqlite);

  return {
    async get<T>(sql: string, params: SqlValue[] = []) {
      return sqlite.prepare(sql).get(...params) as T | undefined;
    },
    async all<T>(sql: string, params: SqlValue[] = []) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    async run(sql: string, params: SqlValue[] = []) {
      sqlite.prepare(sql).run(...params);
    },
    async exec(sql: string) {
      sqlite.exec(sql);
    },
  };
}

function openPostgres(connectionString: string): AppDatabase {
  const sql = neon(connectionString);

  return {
    async get<T>(query: string, params: SqlValue[] = []) {
      const rows = (await sql.query(toPostgresSql(query), params)) as T[];
      return rows[0];
    },
    async all<T>(query: string, params: SqlValue[] = []) {
      return (await sql.query(toPostgresSql(query), params)) as T[];
    },
    async run(query: string, params: SqlValue[] = []) {
      await sql.query(toPostgresSql(query), params);
    },
    async exec(query: string) {
      const statements = query
        .split(";")
        .map((part) => part.trim())
        .filter(Boolean);
      for (const statement of statements) {
        await sql.query(statement);
      }
    },
  };
}

function toPostgresSql(sql: string) {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

const SCHEMA_SQL = `
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS email_tokens (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      purpose TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      display_name TEXT NOT NULL,
      school TEXT,
      position TEXT,
      teaching_subjects TEXT,
      contact TEXT,
      photo_path TEXT,
      teacher_code TEXT,
      specialization TEXT,
      grade_levels TEXT,
      timezone TEXT NOT NULL DEFAULT 'Asia/Manila',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      user_id TEXT PRIMARY KEY,
      plan TEXT NOT NULL,
      status TEXT NOT NULL,
      trial_ends_at TEXT,
      renews_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      subject_id TEXT,
      name TEXT NOT NULL,
      grade_level TEXT,
      school_year TEXT,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      student_code TEXT,
      full_name TEXT NOT NULL,
      gender TEXT,
      birthday TEXT,
      guardian_name TEXT,
      guardian_contact TEXT,
      contact TEXT,
      notes TEXT,
      photo_path TEXT,
      grade_level TEXT,
      section TEXT,
      age INTEGER,
      enrollment_date TEXT,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_enrollments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (student_id, class_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attendance_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      session_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (class_id, session_date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      status TEXT NOT NULL,
      UNIQUE (session_id, student_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (session_id) REFERENCES attendance_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS grading_periods (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      class_id TEXT NOT NULL,
      name TEXT NOT NULL,
      rounding INTEGER NOT NULL DEFAULT 0,
      finalized INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS grade_categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      period_id TEXT NOT NULL,
      name TEXT NOT NULL,
      weight REAL NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (period_id) REFERENCES grading_periods(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      class_id TEXT,
      period_id TEXT,
      category_id TEXT,
      title TEXT NOT NULL,
      max_score REAL NOT NULL DEFAULT 100,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      assessment_id TEXT NOT NULL,
      prompt TEXT NOT NULL,
      question_type TEXT NOT NULL,
      choices TEXT,
      answer_key TEXT,
      points REAL NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS grades (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      assessment_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      score REAL,
      UNIQUE (assessment_id, student_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lesson_plans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      subject_id TEXT,
      class_id TEXT,
      title TEXT NOT NULL,
      lesson_date TEXT,
      objectives TEXT,
      activities TEXT,
      materials TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      template TEXT,
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS calendar_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      event_type TEXT NOT NULL,
      starts_at TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_materials (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      extracted_text TEXT NOT NULL,
      source_name TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS photo_files (
      path TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      content_type TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
`;

function migrateSqlite(db: DatabaseSync) {
  db.exec(SCHEMA_SQL);
  addSqliteColumn(db, "profiles", "teacher_code", "TEXT");
  addSqliteColumn(db, "profiles", "specialization", "TEXT");
  addSqliteColumn(db, "profiles", "grade_levels", "TEXT");
  addSqliteColumn(db, "students", "grade_level", "TEXT");
  addSqliteColumn(db, "students", "section", "TEXT");
  addSqliteColumn(db, "students", "age", "INTEGER");
  addSqliteColumn(db, "students", "enrollment_date", "TEXT");
}

async function migratePostgres(db: AppDatabase) {
  await db.exec(SCHEMA_SQL);
  await addPostgresColumn(db, "profiles", "teacher_code", "TEXT");
  await addPostgresColumn(db, "profiles", "specialization", "TEXT");
  await addPostgresColumn(db, "profiles", "grade_levels", "TEXT");
  await addPostgresColumn(db, "students", "grade_level", "TEXT");
  await addPostgresColumn(db, "students", "section", "TEXT");
  await addPostgresColumn(db, "students", "age", "INTEGER");
  await addPostgresColumn(db, "students", "enrollment_date", "TEXT");
}

function addSqliteColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string,
) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string;
  }>;
  if (!columns.some((item) => item.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function addPostgresColumn(
  db: AppDatabase,
  table: string,
  column: string,
  definition: string,
) {
  const existing = await db.get<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = ? AND column_name = ?`,
    [table, column],
  );
  if (!existing) {
    await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function backfillCodes(db: AppDatabase) {
  const profiles = await db.all<{ user_id: string }>(
    "SELECT user_id FROM profiles WHERE teacher_code IS NULL OR teacher_code = ''",
  );
  for (const profile of profiles) {
    await db.run("UPDATE profiles SET teacher_code = ? WHERE user_id = ?", [
      `TCH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      profile.user_id,
    ]);
  }

  const students = await db.all<{ id: string; user_id: string }>(
    "SELECT id, user_id FROM students WHERE student_code IS NULL OR student_code = ''",
  );
  for (const student of students) {
    const count = await db.get<{ count: number | string }>(
      "SELECT COUNT(*) AS count FROM students WHERE user_id = ?",
      [student.user_id],
    );
    await db.run("UPDATE students SET student_code = ? WHERE id = ?", [
      `STU-${String(Number(count?.count ?? 0)).padStart(4, "0")}`,
      student.id,
    ]);
  }
}

export function nowIso() {
  return new Date().toISOString();
}

export function newId() {
  return crypto.randomUUID();
}
