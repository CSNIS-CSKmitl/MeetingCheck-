import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError } from "$lib/logger";

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const STATUS_THAI: Record<string, string> = {
  present: "มา",
  late: "สาย",
  leave: "ลา",
  absent: "ขาด",
};

function getBangkokDateString(): string {
  const bangkok = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 10);
}

export const GET: RequestHandler = async ({ url }) => {
  try {
    const db = getDb();
    const type = url.searchParams.get("type") ?? "summary";
    const meetingId = url.searchParams.get("meetingId");

    if (type === "meeting" && meetingId) {
      const mId = Number(meetingId);
      const meeting = db.prepare("SELECT * FROM meetings WHERE id = ?").get(mId);
      if (!meeting) {
        return new Response(JSON.stringify({ error: "ไม่พบข้อมูลการประชุม" }), { status: 404 });
      }

      const roster = db
        .prepare(
          `SELECT
            mem.member_code, mem.full_name, mem.nickname, mem.year_level, mem.department,
            att.status, att.checked_in_at, att.note, att.checked_by
          FROM members mem
          LEFT JOIN attendances att ON att.member_id = mem.id AND att.meeting_id = ?
          WHERE mem.active = 1
          ORDER BY mem.member_code ASC`
        )
        .all(mId);

      const lines: string[] = [];
      lines.push(
        [
          "หัวข้อประชุม",
          escapeCsv(meeting.title),
          "วันที่",
          escapeCsv(meeting.meeting_date),
          "เวลา",
          escapeCsv(`${meeting.start_time}-${meeting.end_time}`),
          "สถานที่",
          escapeCsv(meeting.location),
        ].join(",")
      );
      lines.push("");
      lines.push(
        [
          "รหัสสมาชิก",
          "ชื่อ-นามสกุล",
          "ชื่อเล่น",
          "ชั้นปี",
          "ฝ่าย",
          "สถานะ",
          "เวลาเช็คชื่อ",
          "หมายเหตุ/เหตุผลการลา",
          "บันทึกโดย",
        ].join(",")
      );

      for (const r of roster) {
        const st = r.status ? STATUS_THAI[String(r.status)] ?? "ขาด" : "ขาด";
        const timeStr = r.checked_in_at ? String(r.checked_in_at).slice(11, 16) : "-";
        const byStr = r.checked_by === "admin" ? "ประธาน" : r.checked_by === "self" ? "เช็คเอง" : "-";
        lines.push(
          [
            escapeCsv(r.member_code),
            escapeCsv(r.full_name),
            escapeCsv(r.nickname),
            escapeCsv(r.year_level),
            escapeCsv(r.department),
            escapeCsv(st),
            escapeCsv(timeStr),
            escapeCsv(r.note ?? ""),
            escapeCsv(byStr),
          ].join(",")
        );
      }

      const csvContent = "\uFEFF" + lines.join("\r\n");
      const filename = `attendance_${meeting.meeting_date}_meeting_${mId}.csv`;

      return new Response(csvContent, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    const today = getBangkokDateString();
    const members = db
      .prepare(
        `SELECT id, member_code, full_name, nickname, year_level, department
         FROM members WHERE active = 1 ORDER BY member_code ASC`
      )
      .all();

    const meetings = db
      .prepare(
        `SELECT id, title, meeting_date
         FROM meetings
         WHERE meeting_date <= ?
            OR id IN (SELECT DISTINCT meeting_id FROM attendances)
         ORDER BY meeting_date ASC, start_time ASC`
      )
      .all(today);

    const attendances = db
      .prepare(`SELECT meeting_id, member_id, status FROM attendances`)
      .all();

    const attMap = new Map<string, string>();
    for (const a of attendances) {
      attMap.set(`${a.meeting_id}_${a.member_id}`, String(a.status));
    }

    const header = [
      "รหัสสมาชิก",
      "ชื่อ-นามสกุล",
      "ชื่อเล่น",
      "ชั้นปี",
      "ฝ่าย",
      "มา (ครั้ง)",
      "สาย (ครั้ง)",
      "ลา (ครั้ง)",
      "ขาด (ครั้ง)",
      "อัตราเข้าประชุม (%)",
      ...meetings.map((m) => escapeCsv(`${m.meeting_date} (${m.title})`)),
    ];

    const lines: string[] = [header.join(",")];

    for (const mem of members) {
      let present = 0;
      let late = 0;
      let leave = 0;
      let absent = 0;
      const perMeetingCols: string[] = [];

      for (const mt of meetings) {
        const st = attMap.get(`${mt.id}_${mem.id}`) ?? "absent";
        if (st === "present") present++;
        else if (st === "late") late++;
        else if (st === "leave") leave++;
        else absent++;

        perMeetingCols.push(escapeCsv(STATUS_THAI[st] ?? "ขาด"));
      }

      const total = meetings.length;
      const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;

      lines.push(
        [
          escapeCsv(mem.member_code),
          escapeCsv(mem.full_name),
          escapeCsv(mem.nickname),
          escapeCsv(mem.year_level),
          escapeCsv(mem.department),
          present,
          late,
          leave,
          absent,
          `${rate}%`,
          ...perMeetingCols,
        ].join(",")
      );
    }

    const csvContent = "\uFEFF" + lines.join("\r\n");
    return new Response(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="meeting_attendance_summary_${today}.csv"`,
      },
    });
  } catch (error) {
    logError("API:GET /api/export", "Failed to export CSV", error);
    return new Response(JSON.stringify({ error: "ไม่สามารถส่งออกไฟล์ CSV ได้" }), { status: 500 });
  }
};
