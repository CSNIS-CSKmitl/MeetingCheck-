import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError, logInfo } from "$lib/logger";

export const POST: RequestHandler = async ({ params }) => {
  try {
    const meetingId = Number(params.id);
    const db = getDb();

    const meeting = db.prepare("SELECT id, title FROM meetings WHERE id = ?").get(meetingId);
    if (!meeting) {
      return json({ error: "ไม่พบข้อมูลการประชุมนี้" }, { status: 404 });
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    db.prepare(
      "UPDATE meetings SET otp_code = ?, otp_expires_at = ? WHERE id = ?"
    ).run(otpCode, expiresAt, meetingId);

    logInfo("API:POST /api/meetings/[id]/otp", `Generated OTP for meeting #${meetingId}`, {
      otpCode,
      expiresAt,
    });

    return json({
      otp_code: otpCode,
      otp_expires_at: expiresAt,
      message: `สร้างรหัส OTP ชั่วคราว ${otpCode} (ใช้ได้ 15 นาที) เรียบร้อยแล้ว`,
    });
  } catch (error) {
    logError("API:POST /api/meetings/[id]/otp", `Failed to generate OTP for #${params.id}`, error);
    return json({ error: "ไม่สามารถสร้างรหัส OTP ได้" }, { status: 500 });
  }
};
