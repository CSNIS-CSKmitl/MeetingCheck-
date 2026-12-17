import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError, logInfo } from "$lib/logger";

function getBangkokIso(): string {
  const bangkok = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 19) + "+07:00";
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const db = getDb();
    const body = await request.json();

    const meetingId = Number(body.meeting_id);
    const memberId = Number(body.member_id);
    const status = String(body.status ?? "");
    const note = body.note !== undefined ? String(body.note).trim() : undefined;

    if (!meetingId || !memberId) {
      return json({ error: "ข้อมูลไม่ครบถ้วน" }, { status: 400 });
    }

    if (status === "clear") {
      db.prepare("DELETE FROM attendances WHERE meeting_id = ? AND member_id = ?").run(
        meetingId,
        memberId
      );
      logInfo("API:POST /api/attendances", `Cleared attendance for member #${memberId} in meeting #${meetingId}`);
      return json({ message: "ล้างสถานะการเช็คชื่อแล้ว" });
    }

    if (!["present", "late", "leave", "absent"].includes(status)) {
      return json({ error: "สถานะการเช็คชื่อไม่ถูกต้อง" }, { status: 400 });
    }

    const existing = db
      .prepare("SELECT * FROM attendances WHERE meeting_id = ? AND member_id = ?")
      .get(meetingId, memberId);

    const nowIso = getBangkokIso();

    if (existing) {
      const nextNote = note !== undefined ? note : String(existing.note ?? "");
      db.prepare(
        `UPDATE attendances
         SET status = ?, note = ?, checked_by = 'admin'
         WHERE id = ?`
      ).run(status, nextNote, Number(existing.id));
    } else {
      db.prepare(
        `INSERT INTO attendances (meeting_id, member_id, status, checked_in_at, note, checked_by)
         VALUES (?, ?, ?, ?, ?, 'admin')`
      ).run(meetingId, memberId, status, nowIso, note ?? "");
    }

    logInfo("API:POST /api/attendances", `Updated attendance (${status}) for member #${memberId} in meeting #${meetingId}`);
    return json({ message: "อัปเดตสถานะเช็คชื่อเรียบร้อยแล้ว" });
  } catch (error) {
    logError("API:POST /api/attendances", "Failed to update attendance", error);
    return json({ error: "ไม่สามารถอัปเดตสถานะได้" }, { status: 500 });
  }
};
