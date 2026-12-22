# oul-web

The public landing, artist invite, and café pages for **oul** — pure static
HTML/CSS/TypeScript (Vite multi-page build), zero trackers, zero analytics,
zero external requests (system font stacks only).

Pages:

- `/` — Home: `#000000` philosophy, four-tab preview, download slot
- `/artists` — the Artist Covenant (letter) + invite request form
- `/spaces` — oul Space overview for independent cafés + enquiry form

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

- Build command: `npm run build`
- Build output directory: `dist`
- No environment variables required.

## Before launch — two slots to fill

1. **Download slot** (`index.html`, `#download`): replace the Google Play
   button's `href="#"` with the live listing URL, and either drop the APK at
   `public/oul.apk` (served as `/oul.apk`) or point that button at its hosted
   URL.
2. **Forms** (`artists/index.html`, `spaces/index.html`): set each form's
   `data-endpoint` attribute to an endpoint accepting a JSON POST (e.g. a
   Cloudflare Pages Function / Worker that forwards the submission). Until
   then, forms validate and confirm on-page only — nothing is sent anywhere.
