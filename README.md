# oul-web

The public landing, artist invite, and café pages for **oul** — pure static
HTML/CSS/TypeScript (Vite multi-page build), zero trackers, zero analytics,
zero external requests (system font stacks only).

Pages:

- `/` — Home: `#000000` philosophy, four-tab preview, download slot
- `/artists` — the Artist Covenant (letter) + invite request form
- `/spaces` — oul Space overview for independent cafés + enquiry form

## Private gate (Cloudflare Pages Functions)

The whole site sits behind a black sign-in page at `/gate`
(`functions/_middleware.ts` redirects every unauthenticated route —
pages and assets — there; `functions/gate.ts` renders the page, just an
email box, a password box, and an enter button on `#000000`, no logo).
All responses carry `X-Robots-Tag: noindex, nofollow`, every page has a
`noindex` meta tag, and `robots.txt` disallows all crawlers.

Credentials are read from Pages environment variables when set —
`GATE_EMAIL` and `GATE_PASSWORD` (Settings → Environment variables).
If they are unset, SHA-256 hashes committed in `functions/_lib.ts` are
used as a fallback (plaintext credentials never live in this repo);
setting the env vars overrides the fallback completely, which is the
recommended way to rotate the password. A successful sign-in sets a
30-day `HttpOnly` session cookie.

The same gate code also runs as a standalone Cloudflare Worker
(`worker/index.ts` + `wrangler.toml`, static assets served through the
`ASSETS` binding with `run_worker_first = true`): deploy with
`npm run deploy:worker` (or Workers Builds: build `npm run build`,
deploy `npx wrangler deploy`). Pages Functions and the Worker share
`functions/gate.ts`/`functions/_lib.ts`, so behaviour is identical;
pick whichever host you use — `oul.pages.dev` needs no change.

Note: the backend only runs on Cloudflare (or `wrangler dev` /
`wrangler pages dev`), not under `npm run dev` / `vite preview` —
locally the site is ungated.

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build   # type-checks, then emits dist/
npm run preview # serves dist/ locally
```

## Deploy (Cloudflare Pages)

Set these exactly in the Pages project's build settings — if the output
directory is anything other than `dist`, Pages serves the unbuilt source
HTML (raw, unstyled):

- **Build command:** `npm run build`
- **Build output directory:** `dist`

No environment variables required. Node 20.19+ is required by Vite 7;
`.nvmrc` (22) and the `engines` field in `package.json` pin this for
Cloudflare's build image. CSS/JS are bundled by Vite from `src/main.ts`
(`import "./main.css"`) and referenced root-relative (`/assets/…`) thanks
to `base: "/"` in `vite.config.ts`; all three HTML entry points are
declared in `build.rollupOptions.input`, so `dist/` contains
`index.html`, `artists/index.html`, and `spaces/index.html` (clean URLs,
plus `public/_redirects` for legacy `.html` URLs).

## Before launch — two slots to fill

1. **Download slot** (`index.html`, `#download`): replace the Google Play
   button's `href="#"` with the live listing URL, and either drop the APK at
   `public/oul.apk` (served as `/oul.apk`) or point that button at its hosted
   URL.
2. **Forms** (`artists/index.html`, `spaces/index.html`): set each form's
   `data-endpoint` attribute to an endpoint accepting a JSON POST (e.g. a
   Cloudflare Pages Function / Worker that forwards the submission). Until
   then, forms validate and confirm on-page only — nothing is sent anywhere.
