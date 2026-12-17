import type { RequestHandler } from "./$types";
import { env } from "$env/dynamic/private";
import { logError, logInfo } from "$lib/logger";

function getPbUrl(): string {
  return env.POCKETBASE_URL || process.env.POCKETBASE_URL || "http://127.0.0.1:8090";
}

async function proxyToPocketBase(
  request: Request,
  path: string,
  url: URL,
  pbToken: string | null
): Promise<Response> {
  const pbUrl = getPbUrl();
  const targetUrl = `${pbUrl}/${path}${url.search}`;
  const headers = new Headers();

  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  const authHeader = request.headers.get("authorization");
  if (authHeader) {
    headers.set("authorization", authHeader);
  } else if (pbToken) {
    headers.set("authorization", `Bearer ${pbToken}`);
  }

  try {
    const hasBody = !["GET", "HEAD"].includes(request.method);
    const res = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
    });

    const responseHeaders = new Headers();
    const resType = res.headers.get("content-type");
    if (resType) responseHeaders.set("content-type", resType);

    logInfo("PB_PROXY", `${request.method} /${path} -> ${res.status}`);
    return new Response(await res.arrayBuffer(), {
      status: res.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const pbUrl = getPbUrl();
    logError("PB_PROXY", `Failed to proxy ${request.method} /${path} to ${pbUrl}`, error);
    return new Response(
      JSON.stringify({
        error: "ไม่สามารถเชื่อมต่อ PocketBase Backend ได้",
        target: pbUrl,
      }),
      { status: 502, headers: { "content-type": "application/json" } }
    );
  }
}

export const GET: RequestHandler = ({ request, params, url, locals }) =>
  proxyToPocketBase(request, params.path, url, locals.pbToken);

export const POST: RequestHandler = ({ request, params, url, locals }) =>
  proxyToPocketBase(request, params.path, url, locals.pbToken);

export const PATCH: RequestHandler = ({ request, params, url, locals }) =>
  proxyToPocketBase(request, params.path, url, locals.pbToken);

export const PUT: RequestHandler = ({ request, params, url, locals }) =>
  proxyToPocketBase(request, params.path, url, locals.pbToken);

export const DELETE: RequestHandler = ({ request, params, url, locals }) =>
  proxyToPocketBase(request, params.path, url, locals.pbToken);
