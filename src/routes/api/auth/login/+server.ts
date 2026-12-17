import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { logInfo } from "$lib/logger";

export const GET: RequestHandler = async ({ locals }) => {
  return json({ user: locals.user });
};

export const POST: RequestHandler = async () => {
  return json(
    { error: "ระบบรองรับเฉพาะการเข้าสู่ระบบผ่าน KMITL IAM (OIDC) เท่านั้น" },
    { status: 403 }
  );
};

export const DELETE: RequestHandler = async ({ cookies }) => {
  cookies.delete("pb_auth", { path: "/" });
  cookies.delete("mc_role_session", { path: "/" });
  cookies.delete("mc_president_auth", { path: "/" });
  logInfo("API:DELETE /api/auth/login", "User logged out");
  return json({ user: null, message: "ออกจากระบบแล้ว" });
};
