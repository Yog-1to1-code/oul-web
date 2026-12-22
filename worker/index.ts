import {
  hasValidSession,
  type GateEnv,
} from "../functions/_lib";
import { onRequestGet, onRequestPost } from "../functions/gate";

/**
 * Standalone Cloudflare Worker backend for the site.
 *
 * The Pages deployment uses `functions/` (Pages Functions run on the
 * same Workers runtime); this entry point is the identical gate wired
 * as a regular Worker that serves the Vite build from the ASSETS
 * binding (see `wrangler.toml`: `run_worker_first = true`).
 *
 *   npm run build && npx wrangler deploy
 *
 * Env: GATE_EMAIL / GATE_PASSWORD (optional, overrides the fallback
 * hashes in functions/_lib.ts).
 */
interface WorkerEnv extends GateEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

function redirect(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const ctx = {
      request,
      env,
      next: () => env.ASSETS.fetch(request),
    };

    if (url.pathname === "/gate") {
      return request.method === "POST"
        ? onRequestPost(ctx)
        : onRequestGet(ctx);
    }

    if (!(await hasValidSession(request, env))) {
      return redirect("/gate");
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(response.body, {
      status: response.status,
      headers,
    });
  },
};
