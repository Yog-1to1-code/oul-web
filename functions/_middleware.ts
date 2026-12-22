import { hasValidSession, type PageContext } from "./_lib";

/**
 * Everything is behind the gate: without a valid session cookie,
 * every route (pages and assets alike) redirects to /gate.
 * Responses also carry X-Robots-Tag so crawlers stay away
 * even if a page is ever linked publicly.
 */
export const onRequest = async (ctx: PageContext) => {
  const { request, env, next } = ctx;
  const url = new URL(request.url);

  if (url.pathname === "/gate") {
    return next();
  }

  if (!(await hasValidSession(request, env))) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: "/gate",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const response = await next();
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    headers,
  });
};
