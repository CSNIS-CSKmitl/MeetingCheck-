import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError, logInfo } from "$lib/logger";

export const GET: RequestHandler = async ({ url }) => {
  try {
    const db = getDb();
    const dateFilter = url.searchParams.get("date");
    const hidePin = url.searchParams.get("public") === "1";

    const totalMembersRow = db
      .prepare("SELECT COUNT(*) as cnt FROM members WHERE active = 1")
      .get();
    const totalMembers = Number(totalMembersRow?.cnt ?? 0);

    let sql = `
      SELECT
        m.*,
        COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0) AS present_count,
        COALESCE(SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END), 0) AS late_count,
        COALESCE(SUM(CASE WHEN a.status = 'leave' THEN 1 ELSE 0 END), 0) AS leave_count,
        COALESCE(SUM(CASE WHEN a.status IN ('present', 'late', 'leave') THEN 1 ELSE 0 END), 0) AS total_checked
      FROM meetings m
      LEFT JOIN attendances a ON a.meeting_id = m.id
    `;
    const params: unknown[] = [];

    if (dateFilter) {
      sql += ` WHERE m.meeting_date = ? `;
      params.push(dateFilter);
    }

    sql += ` GROUP BY m.id ORDER BY m.meeting_date DESC, m.start_time DESC `;
    const rows = db.prepare(sql).all(...params);

    const meetings = rows.map((r) => {
      const hasPin = Boolean(String(r.pin_code ?? "").trim());
      return {
        ...r,
        id: Number(r.id),
        late_after_minutes: Number(r.late_after_minutes),
        is_checkin_open: Number(r.is_checkin_open),
        present_count: Number(r.present_count),
        late_count: Number(r.late_count),
        leave_count: Number(r.leave_count),
        total_checked: Number(r.total_checked),
        total_members: totalMembers,
        action_items: String(r.action_items ?? ""),
        recorder_name: String(r.recorder_name ?? ""),
        minutes_updated_at: String(r.minutes_updated_at ?? ""),
        requires_pin: false,
        pin_code: "",
        otp_code: hidePin ? "" : String(r.otp_code ?? ""),
      };
    });

    return json({ meetings, total_members: totalMembers });
  } catch (error) {
    logError("API:GET /api/meetings", "Failed to fetch meetings", error);
    return json({ error: "ไม่สามารถดึงข้อมูลการประชุมได้" }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const db = getDb();
    const body = await request.json();

    const title = String(body.title ?? "").trim();
    const meetingDate = String(body.meeting_date ?? "").trim();
    const startTime = String(body.start_time ?? "17:00").trim();
    const endTime = String(body.end_time ?? "18:30").trim();
    const lateAfterMinutes = Number(body.late_after_minutes ?? 15);
    const location = String(body.location ?? "").trim();
    const agenda = String(body.agenda ?? "").trim();
    const summary = String(body.summary ?? "").trim();
    const actionItems = String(body.action_items ?? "").trim();
    const recorderName = String(body.recorder_name ?? "").trim();
    const pinCode = String(body.pin_code ?? "").trim();
    const isCheckinOpen = body.is_checkin_open ? 1 : 0;

    if (!title || !meetingDate) {
      return json({ error: "กรุณาระบุหัวข้อการประชุมและวันที่ประชุม" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const minutesUpdatedAt = summary || actionItems ? now : "";

    const result = db
      .prepare(
        `INSERT INTO meetings (
          title, meeting_date, start_time, end_time, late_after_minutes,
          location, agenda, summary, action_items, recorder_name, minutes_updated_at,
          pin_code, is_checkin_open, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        meetingDate,
        startTime,
        endTime,
        isNaN(lateAfterMinutes) ? 15 : lateAfterMinutes,
        location,
        agenda,
        summary,
        actionItems,
        recorderName,
        minutesUpdatedAt,
        pinCode,
        isCheckinOpen,
        now
      );

    const newId = Number(result.lastInsertRowid);
    logInfo("API:POST /api/meetings", `Created meeting #${newId}`, { title, meetingDate });

    return json({ message: "สร้างนัดประชุมเรียบร้อยแล้ว", id: newId });
  } catch (error) {
    logError("API:POST /api/meetings", "Failed to create meeting", error);
    return json({ error: "ไม่สามารถสร้างการประชุมได้" }, { status: 500 });
  }
};
