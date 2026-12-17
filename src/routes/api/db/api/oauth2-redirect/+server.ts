import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { env } from "$env/dynamic/private";
import { logError, logInfo, logWarn } from "$lib/logger";

function getPbUrl(): string {
  return env.POCKETBASE_URL || process.env.POCKETBASE_URL || "http://127.0.0.1:8090";
}

export const GET: RequestHandler = async ({ url, cookies, request }) => {
  const code = url.searchParams.get("code");
  const errorParam = url.searchParams.get("error");

  if (errorParam || !code) {
    logError("OIDC:Callback", "IAM returned error or missing code", {
      error: errorParam,
      hasCode: Boolean(code),
    });
    throw redirect(302, "/?error=iam_failed");
  }

  const pbUrl = getPbUrl();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = (
    request.headers.get("x-forwarded-host") || request.headers.get("host")
  )
    ?.split(",")[0]
    ?.trim();
  const inferredOrigin = forwardedHost
    ? `${forwardedProto || (forwardedHost.startsWith("localhost") || forwardedHost.startsWith("127.0.0.1") ? "http" : "https")}://${forwardedHost}`
    : url.origin;
  const publicOrigin = (env.ORIGIN || process.env.ORIGIN || inferredOrigin).replace(/\/+$/, "");
  const redirectUrl = `${publicOrigin}/api/db/api/oauth2-redirect`;
  const codeVerifier = cookies.get("pb_oauth_verifier") ?? "";
  cookies.delete("pb_oauth_verifier", { path: "/" });

  let targetPath = "/member";

  try {
    const res = await fetch(
      `${pbUrl}/api/collections/users/auth-with-oauth2?expand=user_type`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "oidc",
          code,
          codeVerifier,
          redirectUrl,
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      logError("OIDC:Callback", `PocketBase auth-with-oauth2 failed (${res.status})`, {
        redirectUrl,
        hasCodeVerifier: Boolean(codeVerifier),
        errText,
      });
      throw redirect(302, "/?error=pb_oauth_failed");
    }

    const data = (await res.json()) as {
      token: string;
      record: Record<string, unknown>;
    };

    cookies.delete("mc_president_auth", { path: "/" });
    cookies.delete("mc_role_session", { path: "/" });
    cookies.set(
      "pb_auth",
      JSON.stringify({ token: data.token, record: data.record }),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      }
    );

    const expand = data.record.expand as Record<string, unknown> | undefined;
    const rawExpand = expand?.user_type;
    const expandedTypes: string[] = Array.isArray(rawExpand)
      ? rawExpand.map((item) => String((item as Record<string, unknown>)?.type ?? "").toLowerCase())
      : rawExpand && typeof rawExpand === "object"
        ? [String((rawExpand as Record<string, unknown>)?.type ?? "").toLowerCase()]
        : [];

    const rawField = data.record.user_type;
    const fieldIds: string[] = Array.isArray(rawField)
      ? rawField.map((v) => String(v).toLowerCase())
      : [String(rawField ?? data.record.role ?? "").toLowerCase()];

    const allValues = [...expandedTypes, ...fieldIds];

    const isPresident = allValues.some((v) => ["head_csnis", "president", "admin"].includes(v));
    const isMember = allValues.some((v) => v === "csnis_member");

    if (!isPresident && !isMember) {
      cookies.delete("pb_auth", { path: "/" });
      logWarn("OIDC:Callback", "Unauthorized user_type attempted login", {
        userId: data.record.id,
        allValues,
      });
      throw redirect(302, "/?error=unauthorized_role");
    }

    if (isPresident) {
      targetPath = "/president";
    }

    logInfo("OIDC:Callback", `IAM OIDC login success, redirecting to ${targetPath}`, {
      userId: data.record.id,
      allValues,
    });
  } catch (err) {
    // Re-throw SvelteKit redirects
    if (err && typeof err === "object" && "status" in err && "location" in err) {
      throw err;
    }
    logError("OIDC:Callback", "Unexpected error during OIDC callback", err);
    throw redirect(302, "/?error=unexpected");
  }

  throw redirect(302, targetPath);
};
