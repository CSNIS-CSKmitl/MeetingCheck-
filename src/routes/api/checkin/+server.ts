import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError, logInfo, logWarn } from "$lib/logger";

function getBangkokDateTime() {
  const nowUtcMs = Date.now();
  const bangkok = new Date(nowUtcMs + 7 * 60 * 60 * 1000);
  const isoDate = bangkok.toISOString().slice(0, 10);
  const hhmm = bangkok.toISOString().slice(11, 16);
  const isoWithOffset = bangkok.toISOString().slice(0, 19) + "+07:00";
  return { isoDate, hhmm, isoWithOffset };
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  if (isNaN(h) || isNaN(m)) return 0;
  return h * 60 + m;
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const db = getDb();
    const body = await request.json();

    const meetingId = Number(body.meeting_id);
    const memberId = body.member_id ? Number(body.member_id) : null;
    const memberCodeInput = String(body.member_code ?? "").trim().toUpperCase();
    const otpInput = String(body.otp_code ?? body.pin_code ?? "").trim();
    const mode = body.mode === "leave" ? "leave" : "attend";
    const note = String(body.note ?? "").trim();

    if (!meetingId) {
      return json({ error: "กรุณาเลือกรอบการประชุม" }, { status: 400 });
    }

    const meeting = db.prepare("SELECT * FROM meetings WHERE id = ?").get(meetingId);
    if (!meeting) {
      return json({ error: "ไม่พบรอบการประชุมนี้" }, { status: 404 });
    }

    if (Number(meeting.is_checkin_open) !== 1) {
      return json(
        { error: "การประชุมนี้ปิดรับเช็คชื่อแล้ว กรุณาติดต่อประธาน" },
        { status: 403 }
      );
    }

    if (mode === "attend") {
      const activeOtp = String(meeting.otp_code ?? "").trim();
      const otpExpiresAt = String(meeting.otp_expires_at ?? "").trim();
      const isOtpExpired = Boolean(otpExpiresAt) && new Date(otpExpiresAt).getTime() <= Date.now();

      if (!activeOtp) {
        return json(
          { error: "ยังไม่ได้สร้างรหัส OTP สำหรับการประชุมนี้ กรุณาแจ้งประธานกดเจน OTP" },
          { status: 401 }
        );
      }

      if (otpInput !== activeOtp || isOtpExpired) {
        logWarn("API:POST /api/checkin", `Wrong/expired OTP attempt for meeting #${meetingId}`);
        return json(
          { error: "รหัส OTP ไม่ถูกต้องหรือหมดอายุ กรุณาสอบถามรหัส OTP จากประธาน" },
          { status: 401 }
        );
      }
    }

    let member: Record<string, unknown> | undefined;
    if (memberId) {
      member = db
        .prepare("SELECT * FROM members WHERE id = ? AND active = 1")
        .get(memberId);
    } else if (memberCodeInput) {
      member = db
        .prepare("SELECT * FROM members WHERE UPPER(member_code) = ? AND active = 1")
        .get(memberCodeInput);
    }

    if (!member) {
      return json(
        { error: "ไม่พบรายชื่อสมาชิกในระบบ กรุณาตรวจสอบชื่อหรือรหัสอีกครั้ง" },
        { status: 404 }
      );
    }

    if (mode === "leave" && !note) {
      return json(
        { error: "กรุณาระบุเหตุผลการลาประชุมสั้นๆ ด้วยนะครับ" },
        { status: 400 }
      );
    }

    const { isoDate, hhmm, isoWithOffset } = getBangkokDateTime();

    let status: "present" | "late" | "leave" = "present";
    if (mode === "leave") {
      status = "leave";
    } else {
      const startMinutes = parseMinutes(String(meeting.start_time ?? "00:00"));
      const lateAfter = Number(meeting.late_after_minutes ?? 15);
      const currentMinutes = parseMinutes(hhmm);
      const meetingDateStr = String(meeting.meeting_date);

      if (
        (meetingDateStr === isoDate && currentMinutes > startMinutes + lateAfter) ||
        meetingDateStr < isoDate
      ) {
        status = "late";
      } else {
        status = "present";
      }
    }

    const resolvedMemberId = Number(member.id);
    const existing = db
      .prepare("SELECT * FROM attendances WHERE meeting_id = ? AND member_id = ?")
      .get(meetingId, resolvedMemberId);

    if (existing) {
      if ((existing.status === "present" || existing.status === "late") && mode === "attend") {
        return json(
          {
            error: `น้อง${member.nickname} (${member.member_code}) เช็คชื่อเข้าร่วมประชุมนี้ไปแล้ว`,
            already_checked: true,
          },
          { status: 409 }
        );
      }

      db.prepare(
        `UPDATE attendances
         SET status = ?, checked_in_at = ?, note = ?, checked_by = 'self'
         WHERE id = ?`
      ).run(status, isoWithOffset, note, Number(existing.id));
    } else {
      db.prepare(
        `INSERT INTO attendances (meeting_id, member_id, status, checked_in_at, note, checked_by)
         VALUES (?, ?, ?, ?, ?, 'self')`
      ).run(meetingId, resolvedMemberId, status, isoWithOffset, note);
    }

    const statusLabel =
      status === "present"
        ? "เช็คชื่อสำเร็จ (มาทันเวลา)"
        : status === "late"
        ? "เช็คชื่อสำเร็จ (มาสาย)"
        : "บันทึกการแจ้งลาเรียบร้อยแล้ว";

    logInfo("API:POST /api/checkin", `Member #${resolvedMemberId} checked in (${status}) for meeting #${meetingId}`);

    return json({
      message: `${statusLabel} — น้อง${member.nickname} (${member.full_name})`,
      status,
      checked_in_at: isoWithOffset,
      time_display: hhmm,
      member: {
        id: resolvedMemberId,
        member_code: member.member_code,
        full_name: member.full_name,
        nickname: member.nickname,
        department: member.department,
      },
    });
  } catch (error) {
    logError("API:POST /api/checkin", "Check-in failed", error);
    return json({ error: "เกิดข้อผิดพลาดในการเช็คชื่อ" }, { status: 500 });
  }
};
