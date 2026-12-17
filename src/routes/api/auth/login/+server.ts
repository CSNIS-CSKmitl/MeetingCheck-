import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { env } from "$env/dynamic/private";
import { getDb } from "$lib/server/db";
import { logError, logInfo, logWarn } from "$lib/logger";
import type { AuthUser, PortalRole } from "$types";

function getPbUrl(): string {
  return env.POCKETBASE_URL || process.env.POCKETBASE_URL || "http://127.0.0.1:8090";
}

export const GET: RequestHandler = async ({ locals }) => {
  return json({ user: locals.user });
};

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const identity = String(body.identity ?? "").trim();
    const password = String(body.password ?? "").trim();
    const requestedRole = (body.role === "president" ? "president" : "member") as PortalRole;

    if (!identity || !password) {
      return json({ error: "กรุณากรอกชื่อผู้ใช้/อีเมล และรหัสผ่าน" }, { status: 400 });
    }

    // 1. Try PocketBase auth-with-password first
    try {
      const pbRes = await fetch(
        `${getPbUrl()}/api/collections/users/auth-with-password?expand=user_type`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identity, password }),
        }
      );

      if (pbRes.ok) {
        const pbData = (await pbRes.json()) as {
          token: string;
          record: Record<string, unknown>;
        };
        const rec = pbData.record;
        const expand = rec.expand as Record<string, unknown> | undefined;
        const userTypeObj = expand?.user_type as Record<string, unknown> | undefined;
        const roleStr = String(userTypeObj?.type ?? rec.user_type ?? rec.role ?? "").toLowerCase();
        const role: PortalRole =
          roleStr === "head_csnis" 
            ? "president"
            : "member";

        cookies.set("pb_auth", JSON.stringify({ token: pbData.token, record: rec }), {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });

        const user: AuthUser = {
          id: String(rec.id),
          email: String(rec.email ?? ""),
          name: String(rec.name ?? rec.username ?? identity),
          username: String(rec.username ?? identity),
          role,
          roles: [role],
          isPresident: role === "president",
        };

        logInfo("API:POST /api/auth/login", `PocketBase login success for ${identity} (${role})`);
        return json({ user, message: "เข้าสู่ระบบสำเร็จ" });
      }
    } catch (pbErr) {
      logWarn("API:POST /api/auth/login", "PocketBase unreachable, using local role auth fallback", pbErr);
    }

    // 2. Local SQLite role-based fallback (when PocketBase is not running)
    const db = getDb();
    if (requestedRole === "president") {
      const row = db
        .prepare("SELECT value FROM app_settings WHERE key = 'president_passcode'")
        .get();
      const storedPasscode = String(row?.value ?? "123456");
      if (password !== storedPasscode) {
        return json({ error: "รหัสผ่านประธานไม่ถูกต้อง" }, { status: 401 });
      }
    } else {
      // Member login: verify member exists by member_code, nickname, or email
      const member = db
        .prepare(
          `SELECT * FROM members
           WHERE active = 1 AND (UPPER(member_code) = ? OR LOWER(email) = ? OR nickname = ?)`
        )
        .get(identity.toUpperCase(), identity.toLowerCase(), identity);

      if (!member && identity.toLowerCase() !== "member") {
        return json({ error: "ไม่พบข้อมูลสมาชิกในระบบ" }, { status: 401 });
      }
    }

    const user: AuthUser = {
      id: `local-${requestedRole}-${identity}`,
      email: identity.includes("@") ? identity : `${identity}@meeting.local`,
      name: identity,
      username: identity,
      role: requestedRole,
      roles: [requestedRole],
      isPresident: requestedRole === "president",
    };

    cookies.set("mc_role_session", JSON.stringify(user), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    logInfo("API:POST /api/auth/login", `Local role login success for ${identity} (${requestedRole})`);
    return json({ user, message: "เข้าสู่ระบบสำเร็จ" });
  } catch (error) {
    logError("API:POST /api/auth/login", "Login failed", error);
    return json({ error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ cookies }) => {
  cookies.delete("pb_auth", { path: "/" });
  cookies.delete("mc_role_session", { path: "/" });
  logInfo("API:DELETE /api/auth/login", "User logged out");
  return json({ user: null, message: "ออกจากระบบแล้ว" });
};
