import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import crypto from "node:crypto";
import { getDb } from "$lib/server/db";
import { logError, logInfo, logWarn } from "$lib/logger";

const COOKIE_NAME = "mc_president_auth";

function computeToken(passcode: string): string {
  return crypto
    .createHash("sha256")
    .update(`meeting-check-president:${passcode}`)
    .digest("hex");
}

function getStoredPasscode(): string {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = 'president_passcode'")
    .get();
  return String(row?.value ?? "123456");
}

export const GET: RequestHandler = async ({ locals }) => {
  try {
    // Always check live role from PocketBase (via hooks.server.ts), never trust old cookies
    return json({ authenticated: Boolean(locals.user?.isPresident) });
  } catch (error) {
    logError("API:GET /api/auth/president", "Failed to verify president auth", error);
    return json({ authenticated: false, error: "ไม่สามารถตรวจสอบสิทธิ์ได้" }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const action = String(body.action ?? "login");
    const currentStored = getStoredPasscode();

    if (action === "change_passcode") {
      const token = cookies.get(COOKIE_NAME);
      if (!token || token !== computeToken(currentStored)) {
        logWarn("API:POST /api/auth/president", "Unauthorized passcode change attempt");
        return json({ error: "ไม่มีสิทธิ์ดำเนินการ" }, { status: 401 });
      }

      const newPasscode = String(body.new_passcode ?? "").trim();
      if (newPasscode.length < 4) {
        return json({ error: "รหัสผ่านประธานต้องมีอย่างน้อย 4 ตัวอักษร" }, { status: 400 });
      }

      const db = getDb();
      db.prepare(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('president_passcode', ?)"
      ).run(newPasscode);

      cookies.set(COOKIE_NAME, computeToken(newPasscode), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      logInfo("API:POST /api/auth/president", "President passcode updated");
      return json({ message: "เปลี่ยนรหัสผ่านประธานเรียบร้อยแล้ว" });
    }

    const passcode = String(body.passcode ?? "").trim();
    if (passcode !== currentStored) {
      logWarn("API:POST /api/auth/president", "Invalid president passcode attempt");
      return json({ error: "รหัสผ่านสำหรับประธานไม่ถูกต้อง" }, { status: 401 });
    }

    cookies.set(COOKIE_NAME, computeToken(currentStored), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    logInfo("API:POST /api/auth/president", "President logged in");
    return json({ authenticated: true, message: "เข้าสู่หน้าต่างประธานสำเร็จ" });
  } catch (error) {
    logError("API:POST /api/auth/president", "President auth error", error);
    return json({ error: "เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์" }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ cookies }) => {
  cookies.delete(COOKIE_NAME, { path: "/" });
  cookies.delete("pb_auth", { path: "/" });
  cookies.delete("mc_role_session", { path: "/" });
  logInfo("API:DELETE /api/auth/president", "President logged out");
  return json({ authenticated: false, message: "ออกจากหน้าต่างประธานแล้ว" });
};
