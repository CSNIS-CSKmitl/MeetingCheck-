import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { getDb } from "$lib/server/db";
import { logError, logInfo } from "$lib/logger";

export const PATCH: RequestHandler = async ({ params, request }) => {
  try {
    const memberId = Number(params.id);
    const body = await request.json();
    const db = getDb();

    const existing = db.prepare("SELECT * FROM members WHERE id = ?").get(memberId);
    if (!existing) {
      return json({ error: "ไม่พบข้อมูลสมาชิก" }, { status: 404 });
    }

    const memberCode = String(body.member_code ?? existing.member_code).trim().toUpperCase();
    const fullName = String(body.full_name ?? existing.full_name).trim();
    const nickname = String(body.nickname ?? existing.nickname).trim();
    const yearLevel = String(body.year_level ?? existing.year_level).trim();
    const department = String(body.department ?? existing.department).trim();

    if (!memberCode || !fullName || !nickname) {
      return json(
        { error: "กรุณากรอกรหัสสมาชิก ชื่อ-นามสกุล และชื่อเล่นให้ครบถ้วน" },
        { status: 400 }
      );
    }

    const duplicate = db
      .prepare("SELECT id FROM members WHERE UPPER(member_code) = ? AND id != ?")
      .get(memberCode, memberId);
    if (duplicate) {
      return json(
        { error: `รหัสสมาชิก "${memberCode}" ซ้ำกับคนอื่นในระบบ` },
        { status: 409 }
      );
    }

    db.prepare(
      `UPDATE members
       SET member_code = ?, full_name = ?, nickname = ?, year_level = ?, department = ?
       WHERE id = ?`
    ).run(memberCode, fullName, nickname, yearLevel, department, memberId);

    logInfo("API:PATCH /api/members/[id]", `Updated member #${memberId}`);
    return json({ message: "อัปเดตข้อมูลสมาชิกเรียบร้อยแล้ว" });
  } catch (error) {
    logError("API:PATCH /api/members/[id]", `Failed to update member #${params.id}`, error);
    return json({ error: "ไม่สามารถแก้ไขข้อมูลสมาชิกได้" }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ params }) => {
  try {
    const memberId = Number(params.id);
    const db = getDb();
    db.prepare("DELETE FROM members WHERE id = ?").run(memberId);
    logInfo("API:DELETE /api/members/[id]", `Deleted member #${memberId}`);
    return json({ message: "ลบรายชื่อสมาชิกเรียบร้อยแล้ว" });
  } catch (error) {
    logError("API:DELETE /api/members/[id]", `Failed to delete member #${params.id}`, error);
    return json({ error: "ไม่สามารถลบรายชื่อสมาชิกได้" }, { status: 500 });
  }
};
