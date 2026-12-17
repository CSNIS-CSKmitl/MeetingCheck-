import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError, logInfo } from "$lib/logger";

function getBangkokIso(): string {
  const bangkok = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 19) + "+07:00";
}

export const GET: RequestHandler = async ({ params, url }) => {
  try {
    const meetingId = Number(params.id);
    const hidePin = url.searchParams.get("public") === "1";

    const db = getDb();
    const meeting = db.prepare("SELECT * FROM meetings WHERE id = ?").get(meetingId);

    if (!meeting) {
      return json({ error: "ไม่พบข้อมูลการประชุมนี้" }, { status: 404 });
    }

    const roster = db
      .prepare(
        `SELECT
          mem.id AS member_id,
          mem.member_code,
          mem.full_name,
          mem.nickname,
          mem.year_level,
          mem.department,
          att.id AS attendance_id,
          att.status,
          att.checked_in_at,
          att.note,
          att.checked_by
        FROM members mem
        LEFT JOIN attendances att
          ON att.member_id = mem.id AND att.meeting_id = ?
        WHERE mem.active = 1
        ORDER BY mem.member_code ASC`
      )
      .all(meetingId);

    const hasPin = Boolean(String(meeting.pin_code ?? "").trim());

    return json({
      meeting: {
        ...meeting,
        id: Number(meeting.id),
        late_after_minutes: Number(meeting.late_after_minutes),
        is_checkin_open: Number(meeting.is_checkin_open),
        action_items: String(meeting.action_items ?? ""),
        recorder_name: String(meeting.recorder_name ?? ""),
        minutes_updated_at: String(meeting.minutes_updated_at ?? ""),
        requires_pin: false,
        pin_code: "",
        otp_code: hidePin ? "" : String(meeting.otp_code ?? ""),
      },
      roster: roster.map((r) => ({
        ...r,
        member_id: Number(r.member_id),
        attendance_id: r.attendance_id ? Number(r.attendance_id) : null,
      })),
    });
  } catch (error) {
    logError("API:GET /api/meetings/[id]", `Failed to fetch meeting #${params.id}`, error);
    return json({ error: "ไม่สามารถดึงรายละเอียดการประชุมได้" }, { status: 500 });
  }
};

export const PATCH: RequestHandler = async ({ params, request }) => {
  try {
    const meetingId = Number(params.id);
    const body = await request.json();
    const db = getDb();

    const existing = db.prepare("SELECT * FROM meetings WHERE id = ?").get(meetingId);
    if (!existing) {
      return json({ error: "ไม่พบข้อมูลการประชุมนี้" }, { status: 404 });
    }

    const title = String(body.title ?? existing.title).trim();
    const meetingDate = String(body.meeting_date ?? existing.meeting_date).trim();
    const startTime = String(body.start_time ?? existing.start_time).trim();
    const endTime = String(body.end_time ?? existing.end_time).trim();
    const lateAfterMinutes =
      body.late_after_minutes !== undefined
        ? Number(body.late_after_minutes)
        : Number(existing.late_after_minutes);
    const location =
      body.location !== undefined ? String(body.location).trim() : String(existing.location);
    const agenda =
      body.agenda !== undefined ? String(body.agenda).trim() : String(existing.agenda);
    const summary =
      body.summary !== undefined ? String(body.summary).trim() : String(existing.summary);
    const actionItems =
      body.action_items !== undefined
        ? String(body.action_items).trim()
        : String(existing.action_items ?? "");
    const recorderName =
      body.recorder_name !== undefined
        ? String(body.recorder_name).trim()
        : String(existing.recorder_name ?? "");
    const pinCode =
      body.pin_code !== undefined ? String(body.pin_code).trim() : String(existing.pin_code);
    const isCheckinOpen =
      body.is_checkin_open !== undefined
        ? body.is_checkin_open
          ? 1
          : 0
        : Number(existing.is_checkin_open);

    const minutesChanged =
      body.summary !== undefined ||
      body.action_items !== undefined ||
      body.recorder_name !== undefined;

    const minutesUpdatedAt = minutesChanged
      ? getBangkokIso()
      : String(existing.minutes_updated_at ?? "");

    db.prepare(
      `UPDATE meetings
       SET title = ?, meeting_date = ?, start_time = ?, end_time = ?,
           late_after_minutes = ?, location = ?, agenda = ?, summary = ?,
           action_items = ?, recorder_name = ?, minutes_updated_at = ?,
           pin_code = ?, is_checkin_open = ?
       WHERE id = ?`
    ).run(
      title,
      meetingDate,
      startTime,
      endTime,
      lateAfterMinutes,
      location,
      agenda,
      summary,
      actionItems,
      recorderName,
      minutesUpdatedAt,
      pinCode,
      isCheckinOpen,
      meetingId
    );

    logInfo("API:PATCH /api/meetings/[id]", `Updated meeting #${meetingId}`);
    return json({ message: "บันทึกข้อมูลการประชุมเรียบร้อยแล้ว" });
  } catch (error) {
    logError("API:PATCH /api/meetings/[id]", `Failed to update meeting #${params.id}`, error);
    return json({ error: "ไม่สามารถแก้ไขข้อมูลการประชุมได้" }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ params }) => {
  try {
    const meetingId = Number(params.id);
    const db = getDb();
    db.prepare("DELETE FROM meetings WHERE id = ?").run(meetingId);
    logInfo("API:DELETE /api/meetings/[id]", `Deleted meeting #${meetingId}`);
    return json({ message: "ลบการประชุมเรียบร้อยแล้ว" });
  } catch (error) {
    logError("API:DELETE /api/meetings/[id]", `Failed to delete meeting #${params.id}`, error);
    return json({ error: "ไม่สามารถลบการประชุมได้" }, { status: 500 });
  }
};
