import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { logError, logInfo } from "$lib/logger";

export const GET: RequestHandler = async ({ locals }) => {
  try {
    return json({ authenticated: Boolean(locals.user?.isPresident) });
  } catch (error) {
    logError("API:GET /api/auth/president", "Failed to verify president auth", error);
    return json({ authenticated: false, error: "ไม่สามารถตรวจสอบสิทธิ์ได้" }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ cookies }) => {
  cookies.delete("mc_president_auth", { path: "/" });
  cookies.delete("pb_auth", { path: "/" });
  cookies.delete("mc_role_session", { path: "/" });
  logInfo("API:DELETE /api/auth/president", "User logged out");
  return json({ authenticated: false, message: "ออกจากระบบแล้ว" });
};
