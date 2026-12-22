import {
  COOKIE_NAME,
  credentialsOk,
  sessionToken,
  type PageContext,
} from "./_lib";

/** The gate itself: a black page. Two boxes, nothing else. */
function gatePage(denied: boolean): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<meta name="theme-color" content="#000000" />
<title>.</title>
<style>
  * { box-sizing: border-box; }
  html, body { height: 100%; }
  body {
    margin: 0; background: #000000;
    display: grid; place-items: center;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  form { display: grid; gap: 0.8rem; width: min(18rem, calc(100vw - 3rem)); }
  input {
    width: 100%; background: #000000; color: #f4efe9;
    border: 1px solid rgba(244,239,233,0.22); border-radius: 10px;
    padding: 0.85rem 1rem; font: inherit; font-size: 1rem;
  }
  input::placeholder { color: rgba(244,239,233,0.35); }
  input:focus { outline: none; border-color: #e5a972; }
  button {
    background: #000000; color: #e5a972; cursor: pointer;
    border: 1px solid rgba(229,169,114,0.55); border-radius: 999px;
    padding: 0.8rem 1rem; font: inherit; font-size: 0.95rem;
  }
  button:hover { background: rgba(229,169,114,0.12); }
  .denied { color: #e5a972; text-align: center; margin: 0; min-height: 1.2em; font-family: Georgia, serif; font-style: italic; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
</head>
<body>
<form method="post" action="/gate" autocomplete="off">
  <label class="sr-only" for="email">Email</label>
  <input id="email" name="email" type="email" placeholder="email" required autocomplete="username" />
  <label class="sr-only" for="password">Password</label>
  <input id="password" name="password" type="password" placeholder="password" required autocomplete="current-password" />
  <button type="submit">enter</button>
  <p class="denied" role="alert">${denied ? "." : ""}</p>
</form>
</body>
</html>`;
}

function pageResponse(denied: boolean, status = 200): Response {
  return new Response(gatePage(denied), {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export const onRequestGet = async (_ctx: PageContext) => pageResponse(false);

export const onRequestPost = async (ctx: PageContext) => {
  const form = await ctx.request.formData().catch(() => null);
  const email = String(form?.get("email") ?? "");
  const password = String(form?.get("password") ?? "");

  if (!(await credentialsOk(email, password, ctx.env))) {
    return pageResponse(true, 401);
  }

  const token = await sessionToken(ctx.env);
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/",
      "Set-Cookie":
        `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
};
