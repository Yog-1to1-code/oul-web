/**
 * Shared gate helpers for Cloudflare Pages Functions.
 *
 * Credentials come from environment variables when set
 * (Pages → Settings → Environment variables):
 *   GATE_EMAIL, GATE_PASSWORD
 * If they are not set, the SHA-256 hashes below are used instead
 * (plaintext credentials never live in this repository). Setting the
 * env vars overrides the fallback completely.
 */

export interface GateEnv {
  GATE_EMAIL?: string;
  GATE_PASSWORD?: string;
}

export interface PageContext {
  request: Request;
  env: GateEnv;
  next: () => Promise<Response>;
}

export const COOKIE_NAME = "oul_gate";

// SHA-256 hashes of the gate credentials (fallback only, see above).
const FALLBACK_EMAIL_HASH =
  "70ea38a5a19fc145031a52715685628bae3a0b47e8a5c7b4f5b0aaf594d3d7f4";
const FALLBACK_PASSWORD_HASH =
  "a9ff9470b808a063e04210c1b75aba355231ae2563061ea71d7cc474335497f2";
// SHA-256 of "<email>:<password>:oul-gate-v1" for the fallback credentials.
const FALLBACK_TOKEN =
  "2371880df5266378fb36befc72ca95cedb2aec85da925a07624fdc41a8d1dcc9";

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function same(a: string, b: string): boolean {
  // Compare fixed-length digests so length/timing leak nothing useful.
  return a.length === b.length && a === b;
}

export async function credentialsOk(
  email: string,
  password: string,
  env: GateEnv,
): Promise<boolean> {
  const candidateEmail = email.trim().toLowerCase();
  if (env.GATE_EMAIL && env.GATE_PASSWORD) {
    const emailMatch = same(
      await sha256(candidateEmail),
      await sha256(env.GATE_EMAIL.trim().toLowerCase()),
    );
    const passwordMatch = same(
      await sha256(password),
      await sha256(env.GATE_PASSWORD),
    );
    return emailMatch && passwordMatch;
  }
  const emailMatch = same(await sha256(candidateEmail), FALLBACK_EMAIL_HASH);
  const passwordMatch = same(
    await sha256(password),
    FALLBACK_PASSWORD_HASH,
  );
  return emailMatch && passwordMatch;
}

export async function sessionToken(env: GateEnv): Promise<string> {
  if (env.GATE_EMAIL && env.GATE_PASSWORD) {
    return sha256(
      `${env.GATE_EMAIL.trim().toLowerCase()}:${env.GATE_PASSWORD}:oul-gate-v1`,
    );
  }
  return FALLBACK_TOKEN;
}

export function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export async function hasValidSession(
  request: Request,
  env: GateEnv,
): Promise<boolean> {
  const token = getCookie(request, COOKIE_NAME);
  if (!token) return false;
  return same(token, await sessionToken(env));
}
