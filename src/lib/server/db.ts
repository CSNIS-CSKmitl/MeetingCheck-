import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { logError, logInfo } from "$lib/logger";

const requireNode = createRequire(import.meta.url);

export interface SqliteStatement {
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

export interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

declare global {
  // eslint-disable-next-line no-var
  var __meetingCheckSvelteDb: SqliteDatabase | undefined;
}

export function getDb(): SqliteDatabase {
  if (globalThis.__meetingCheckSvelteDb) {
    return globalThis.__meetingCheckSvelteDb;
  }

  try {
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const dbPath = path.join(dataDir, "meeting_check.db");
    const { DatabaseSync } = requireNode("node:sqlite") as {
      DatabaseSync: new (filename: string) => SqliteDatabase;
    };

    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");

    initSchema(db);
    ensureMigrations(db);
    seedIfEmpty(db);

    globalThis.__meetingCheckSvelteDb = db;
    logInfo("DB", `Connected to SQLite database at ${dbPath}`);
    return db;
  } catch (error) {
    logError("DB", "Failed to initialize SQLite database", error);
    throw error;
  }
}

function initSchema(db: SqliteDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      nickname TEXT NOT NULL,
      year_level TEXT NOT NULL DEFAULT 'ปี 1',
      department TEXT NOT NULL DEFAULT 'ทั่วไป',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meetings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      meeting_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      late_after_minutes INTEGER NOT NULL DEFAULT 15,
      location TEXT NOT NULL DEFAULT '',
      agenda TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      action_items TEXT NOT NULL DEFAULT '',
      recorder_name TEXT NOT NULL DEFAULT '',
      minutes_updated_at TEXT NOT NULL DEFAULT '',
      pin_code TEXT NOT NULL DEFAULT '',
      is_checkin_open INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      meeting_id INTEGER NOT NULL,
      member_id INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('present', 'late', 'leave', 'absent')),
      checked_in_at TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      checked_by TEXT NOT NULL DEFAULT 'self',
      UNIQUE(meeting_id, member_id),
      FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(meeting_date);
    CREATE INDEX IF NOT EXISTS idx_attendances_meeting ON attendances(meeting_id);
    CREATE INDEX IF NOT EXISTS idx_attendances_member ON attendances(member_id);
  `);
}

function ensureMigrations(db: SqliteDatabase): void {
  const memberCols = db.prepare("PRAGMA table_info(members)").all() as Array<{ name: string }>;
  const memberColNames = new Set(memberCols.map((c) => c.name));
  if (!memberColNames.has("email")) {
    db.exec("ALTER TABLE members ADD COLUMN email TEXT NOT NULL DEFAULT '';");
  }

  const cols = db.prepare("PRAGMA table_info(meetings)").all() as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));

  if (!colNames.has("action_items")) {
    db.exec("ALTER TABLE meetings ADD COLUMN action_items TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has("recorder_name")) {
    db.exec("ALTER TABLE meetings ADD COLUMN recorder_name TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has("minutes_updated_at")) {
    db.exec("ALTER TABLE meetings ADD COLUMN minutes_updated_at TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has("otp_code")) {
    db.exec("ALTER TABLE meetings ADD COLUMN otp_code TEXT NOT NULL DEFAULT '';");
  }
  if (!colNames.has("otp_expires_at")) {
    db.exec("ALTER TABLE meetings ADD COLUMN otp_expires_at TEXT NOT NULL DEFAULT '';");
  }

  const passcodeRow = db
    .prepare("SELECT value FROM app_settings WHERE key = 'president_passcode'")
    .get();
  if (!passcodeRow) {
    db.prepare("INSERT INTO app_settings (key, value) VALUES ('president_passcode', '123456')").run();
  }
}

function seedIfEmpty(db: SqliteDatabase): void {
  const memberCountRow = db.prepare("SELECT COUNT(*) as cnt FROM members").get();
  const meetingCountRow = db.prepare("SELECT COUNT(*) as cnt FROM meetings").get();

  if (Number(memberCountRow?.cnt ?? 0) > 0 || Number(meetingCountRow?.cnt ?? 0) > 0) {
    return;
  }

  const now = new Date().toISOString();
  const sampleMembers = [
    ["N001", "กิตติภพ วัฒนากุล", "ภูมิ", "ปี 1", "ฝ่ายกิจกรรม"],
    ["N002", "ชนิกานต์ ศรีสุวรรณ", "มินนี่", "ปี 1", "ฝ่ายประชาสัมพันธ์"],
    ["N003", "ธนภัทร อัศวเมธี", "เจมส์", "ปี 2", "ฝ่ายสถานที่"],
    ["N004", "ณัฐณิชา พงศ์ไพศาล", "แพรว", "ปี 1", "ฝ่ายสวัสดิการ"],
    ["N005", "ปุณณวิชญ์ จันทร์เจริญ", "ปั้น", "ปี 2", "ฝ่ายกิจกรรม"],
    ["N006", "พิมพ์มาดา รัตนโชติ", "พิม", "ปี 1", "ฝ่ายวิชาการ"],
    ["N007", "ศุภณัฐ ทองดี", "ต้นกล้า", "ปี 1", "ฝ่ายสถานที่"],
    ["N008", "อชิรญา วงศ์สวัสดิ์", "ออม", "ปี 2", "ฝ่ายประชาสัมพันธ์"],
  ];

  const insertMember = db.prepare(`
    INSERT INTO members (member_code, full_name, nickname, year_level, department, active, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);
  for (const [code, fullName, nickname, year, dept] of sampleMembers) {
    insertMember.run(code, fullName, nickname, year, dept, now);
  }

  const bangkokNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const formatDate = (offsetDays: number) => {
    const d = new Date(bangkokNow);
    d.setUTCDate(d.getUTCDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };

  const datePast2 = formatDate(-7);
  const datePast1 = formatDate(-3);
  const dateToday = formatDate(0);
  const dateNext = formatDate(4);

  const insertMeeting = db.prepare(`
    INSERT INTO meetings (
      title, meeting_date, start_time, end_time, late_after_minutes,
      location, agenda, summary, action_items, recorder_name, minutes_updated_at,
      pin_code, is_checkin_open, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertMeeting.run(
    "ปฐมนิเทศน้องใหม่และแบ่งฝ่ายทำงาน",
    datePast2,
    "17:00",
    "19:00",
    15,
    "ห้องประชุม SC-204 อาคารเรียนรวม",
    "1. แนะนำพี่สต๊าฟและโครงสร้างทีม\n2. ชี้แจงหน้าที่ของแต่ละฝ่าย\n3. ให้น้องเลือกฝ่ายที่สนใจและทำความรู้จักกัน",
    "น้องเข้าร่วมครบเกือบทุกคน แบ่งฝ่ายเรียบร้อย 5 ฝ่าย บรรยากาศเป็นกันเอง",
    "- หัวหน้าแต่ละฝ่ายตั้งกลุ่ม LINE ย่อยภายในวันพุธ\n- ส่งรายชื่อสมาชิกในฝ่ายให้ประธานสรุปยอด",
    "ประธานชมรม",
    now,
    "1122",
    0,
    now
  );

  insertMeeting.run(
    "ประชุมติดตามความคืบหน้างานค่ายครั้งที่ 1",
    datePast1,
    "17:30",
    "19:30",
    15,
    "ลานกิจกรรมชั้น 1 / Google Meet",
    "1. ฝ่ายกิจกรรมนำเสนอธีมและตารางกิจกรรม\n2. ฝ่ายสถานที่รายงานการสำรวจพื้นที่",
    "ที่ประชุมมีมติอนุมัติธีมงานค่ายตามที่ฝ่ายกิจกรรมเสนอ",
    "- ฝ่ายสถานที่: ยื่นใบขอใช้ห้องประชุมใหญ่ภายในวันศุกร์\n- ฝ่ายประชาสัมพันธ์: ส่งดราฟต์โปสเตอร์ให้ประธานตรวจ",
    "เลขาฯ ที่ประชุม",
    now,
    "3344",
    0,
    now
  );

  insertMeeting.run(
    "ประชุมซ้อมรันคิวและเช็คความพร้อมก่อนวันงาน",
    dateToday,
    "16:30",
    "18:30",
    15,
    "ห้องประชุมใหญ่ อาคารกิจกรรมนักศึกษา",
    "1. เช็คชื่อและตรวจความพร้อมอุปกรณ์แต่ละฝ่าย\n2. ซ้อมรันคิวช่วงพิธีเปิดและฐานกิจกรรม",
    "",
    "",
    "",
    "",
    "1234",
    1,
    now
  );

  insertMeeting.run(
    "ประชุมสรุปผลหลังจบงาน (After Action Review)",
    dateNext,
    "17:00",
    "18:30",
    15,
    "ห้องชมรม ชั้น 2",
    "1. สรุปภาพรวมการจัดงานและฟีดแบ็กจากผู้เข้าร่วม",
    "",
    "",
    "",
    "",
    "5678",
    0,
    now
  );

  logInfo("DB", "Seeded initial sample data into SQLite");
}
