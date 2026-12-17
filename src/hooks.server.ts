import type { Handle } from "@sveltejs/kit";
import { env } from "$env/dynamic/private";
import { logWarn } from "$lib/logger";
import type { AuthUser, PortalRole } from "$types";

function getPbUrl(): string {
  return env.POCKETBASE_URL || process.env.POCKETBASE_URL || "http://127.0.0.1:8090";
}

function parseRoleFromPbRecord(record: Record<string, unknown>): PortalRole {
  const expand = record.expand as Record<string, unknown> | undefined;
  const rawExpand = expand?.user_type;
  const expandedTypes: string[] = Array.isArray(rawExpand)
    ? rawExpand.map((item) => String((item as Record<string, unknown>)?.type ?? "").toLowerCase())
    : rawExpand && typeof rawExpand === "object"
      ? [String((rawExpand as Record<string, unknown>)?.type ?? "").toLowerCase()]
      : [];

  const rawField = record.user_type;
  const fieldIds: string[] = Array.isArray(rawField)
    ? rawField.map((v) => String(v).toLowerCase())
    : [String(rawField ?? record.role ?? "").toLowerCase()];

  const allValues = [...expandedTypes, ...fieldIds];

  if (allValues.some((v) => v === "head_csnis")) {
    return "president";
  }
  return "member";
}

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.user = null;
  event.locals.pbToken = null;

  // 1. Check PocketBase pb_auth cookie if present
  const pbCookie = event.cookies.get("pb_auth");
  if (pbCookie) {
    try {
      const parsed = JSON.parse(pbCookie) as { token?: string; record?: Record<string, unknown> };
      if (parsed.token) {
        event.locals.pbToken = parsed.token;
        const res = await fetch(`${getPbUrl()}/api/collections/users/auth-refresh?expand=user_type`, {
          method: "POST",
          headers: { Authorization: `Bearer ${parsed.token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { token?: string; record?: Record<string, unknown> };
          const rec = data.record ?? parsed.record ?? {};
          const role = parseRoleFromPbRecord(rec);
          event.locals.user = {
            id: String(rec.id ?? ""),
            email: String(rec.email ?? ""),
            name: String(rec.name ?? rec.username ?? ""),
            username: String(rec.username ?? ""),
            role,
            roles: [role],
            isPresident: role === "president",
          };
          return resolve(event);
        }
      }
    } catch (err) {
      logWarn("hooks.server", "PocketBase auth-refresh failed, falling back to local session", err);
    }
  }

  // 2. Fallback: Local role session cookie (mc_role_session)
  const localSession = event.cookies.get("mc_role_session");
  if (localSession) {
    try {
      const parsed = JSON.parse(localSession) as AuthUser;
      if (parsed && parsed.role) {
        event.locals.user = parsed;
      }
    } catch (err) {
      logWarn("hooks.server", "Invalid mc_role_session cookie", err);
    }
  }

  return resolve(event);
};
