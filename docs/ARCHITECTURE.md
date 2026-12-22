---

# oul — Production Architecture & Engineering Blueprint

## 1. System Overview & Zero-Cost Infrastructure

**oul** is a native Android (Kotlin + Jetpack Compose) anti-algorithm, pure-OLED-black (`#000000`) audio sanctuary for independent artists. The architecture is designed for **$0 upfront cost (no credit card)**, strict user data isolation, zero vendor lock-in, and seamless future upgrades (custom domain CDN, FLAC masters, Google Play Billing, and a custom mood-swing recommendation engine).

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                  oul Android App (Kotlin + Jetpack Compose)                  │
│  Room (Mood Dial) │ Following (River) │ Saved (Playlists + ±3s) │ You (Space)│
└─────────┬──────────────────┬──────────────────┬──────────────────┬───────────┘
          │                  │                  │                  │
          │ 1. Auth & DB     │ 2. User Avatar   │ 3. Public Art    │ 4. Batch Sign
          ▼                  ▼                  ▼                  ▼
┌───────────────────┐ ┌───────────────┐ ┌───────────────┐ ┌────────────────────┐
│  Supabase Cloud   │ │   Supabase    │ │  ImageKit.io  │ │ Cloudflare Workers │
│ • Auth (Google/Pw)│ │   Storage     │ │  (Public CDN) │ │ • Verify JWT (<1ms)│
│ • Postgres + RLS  │ │ • user-avatars│ │ • Posters     │ │ • POST /sign-batch │
│ • Edge Functions  │ │   (Private)   │ │ • Artist Art  │ │ • 2-hr B2 S3 V4 URL│
│   (oul Studio)    │ │               │ │ • Café Photos │ │ • Daily Mood Cron  │
└───────────────────┘ └───────────────┘ └───────────────┘ └─────────┬──────────┘
                                                                    │ 5. Signed URL
                                                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 Backblaze B2 (Private Bucket: oul-audio)                     │
│  • Stores .opus (testing) / .flac (production)                               │
│  • Native HTTP Byte-Range seeking (no HLS/DASH chunking needed)              │
│  • Future: CNAME via Cloudflare Free DNS = Unlimited $0 Bandwidth Alliance   │
└──────────────────────────────────────────────────────────────────────────────┘

```

---

## 2. Three-Bucket Storage & Zero Lock-In Policy

**Critical Rule:** Never store full `https://` URLs in PostgreSQL. Store only relative object keys (`audio/raws/gini/001.opus`, `entries/001/poster.jpg`, `{user_id}/avatar.webp`). Base domains live in app/Worker environment configs so migrating to a custom domain or Cloudflare R2 later requires changing a single config string.

| Bucket / Service | Visibility | Stored Assets | Free Tier & Optimization |
| --- | --- | --- | --- |
| **Backblaze B2** (`oul-audio`) | **Private** | `.opus` (V1) / `.flac` (Prod) raws & releases | 10 GB storage, free API calls, 3× storage egress (unlimited $0 egress once routed via Cloudflare DNS). |
| **ImageKit.io** | **Public CDN** | Track posters, artist avatars/heroes, Quiet Space café photos | 3 GB storage, 20 GB/mo bandwidth. On-the-fly transforms: `?tr=w-168,h-168,c-at_max,f-auto,q-80` (lists), `?tr=w-108,h-108,f-auto` (mini-player), `?tr=w-900,f-auto` (heroes). |
| **Supabase Storage** (`user-avatars`) | **Private (RLS)** | User profile pictures only (`{user_id}/avatar.webp`) | 1 GB storage. Compress on-device to `256×256px` WebP (`< 40 KB`), `upsert: true`, and cache locally via Coil so it never burns egress. |

---

## 3. Database Schema & Row Level Security (Supabase PostgreSQL)

Run this schema in Supabase SQL Editor. It enforces strict user isolation (`auth.uid()`), locks down `thankings` so clients can never forge payment records, and includes future-ready hooks (`pgvector` for the mood-swing algorithm and `lyrics_json` for `±3s` pins).

```sql
-- Extensions
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";   -- Fast $0 fuzzy search
create extension if not exists "vector";    -- Future custom mood-swing engine

-- 1. PUBLIC CATALOG (Read-only for authenticated users; writes via service_role / oul Studio)
create table public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  bio text,
  city text,
  avatar_key text,         -- ImageKit relative path
  hero_key text,           -- ImageKit relative path
  has_recent_raw boolean default false,
  created_at timestamptz default now()
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  entry_type text not null check (entry_type in ('raw', 'release')),
  title text not null,
  context_note text not null,
  city text,
  recorded_at timestamptz not null default now(),
  duration_sec int not null check (duration_sec > 0),
  audio_format text not null default 'OPUS' check (audio_format in ('OPUS', 'FLAC')),
  audio_key text not null, -- Backblaze B2 relative key
  poster_key text,         -- ImageKit relative path
  mood_valence real not null check (mood_valence >= 0.0 and mood_valence <= 1.0),
  lyrics_json jsonb,       -- [{"sec": 42, "line": "and the rain forgot to stop..."}]
  linked_release_id uuid references public.entries(id),
  audio_embedding vector(128), -- Reserved (NULL in V1) for future content-first engine
  is_published boolean default true,
  created_at timestamptz default now()
);

-- Pre-calculated daily mood buckets (10 buckets: 0 = 0-10%, 1 = 11-20%, ..., 9 = 91-100%)
create table public.daily_mood_buckets (
  bucket_index int primary key check (bucket_index >= 0 and bucket_index <= 9),
  entry_ids uuid[] not null,
  updated_at timestamptz default now()
);

-- Quiet Spaces (B2B Café Ecosystem + Deterministic Live Radio)
create table public.quiet_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  area text not null,
  tagline text not null,
  hero_key text,
  lat double precision,
  lng double precision,
  is_active boolean default true
);

create table public.space_schedules (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.quiet_spaces(id) on delete cascade,
  schedule_date date not null,
  starts_at_utc timestamptz not null,
  -- [{"entry_id": "uuid", "duration_sec": 228}, ...]
  track_queue jsonb not null,
  unique (space_id, schedule_date)
);

-- 2. STRICTLY PRIVATE USER TABLES (Isolated per auth.uid())
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  handle text unique,
  display_name text,
  avatar_path text,        -- Private Supabase Storage: {user_id}/avatar.webp
  created_at timestamptz default now()
);

create table public.follows (
  user_id uuid not null references auth.users(id) on delete cascade,
  artist_id uuid not null references public.artists(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, artist_id)
);

create table public.loved_moments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  tapped_sec real not null,
  window_start_sec real not null, -- max(0, tapped_sec - 3)
  window_end_sec real not null,   -- min(duration, tapped_sec + 3)
  felt_lyric text not null,       -- Captured from lyrics_json or fallback to context_note
  created_at timestamptz default now()
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  cover_key text,
  created_at timestamptz default now()
);

create table public.playlist_items (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  position int not null default 0,
  added_at timestamptz default now(),
  primary key (playlist_id, entry_id)
);

-- Minimal mood-swing telemetry for future custom algorithm
create table public.mood_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  mood_dial_value real,
  action_type text not null check (action_type in ('fast_skip', 'full_play', 'loved_pin', 'replay')),
  hour_of_day int check (hour_of_day >= 0 and hour_of_day <= 23),
  created_at timestamptz default now()
);

-- 3. PROTECTED FINANCIAL LEDGER (Read-only for users; written ONLY by verified backend)
create table public.thankings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  artist_id uuid not null references public.artists(id),
  entry_id uuid references public.entries(id),
  amount_minor int not null check (amount_minor > 0), -- e.g., 5000 = ₹50.00
  currency text not null default 'INR',
  private_note text,
  provider text not null,          -- 'mock' | 'google_play' | 'apple_iap' | 'razorpay'
  external_tx_id text unique not null,
  status text not null default 'verified' check (status in ('pending', 'verified', 'refunded')),
  artist_acknowledged_at timestamptz,
  created_at timestamptz default now()
);

-- ENABLE RLS ON EVERY TABLE
alter table public.artists enable row level security;
alter table public.entries enable row level security;
alter table public.daily_mood_buckets enable row level security;
alter table public.quiet_spaces enable row level security;
alter table public.space_schedules enable row level security;
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.loved_moments enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.mood_events enable row level security;
alter table public.thankings enable row level security;

-- CATALOG READ POLICIES (Authenticated users only)
create policy "Read artists" on public.artists for select to authenticated using (true);
create policy "Read published entries" on public.entries for select to authenticated using (is_published = true);
create policy "Read mood buckets" on public.daily_mood_buckets for select to authenticated using (true);
create policy "Read quiet spaces" on public.quiet_spaces for select to authenticated using (is_active = true);
create policy "Read space schedules" on public.space_schedules for select to authenticated using (true);

-- STRICT USER ISOLATION POLICIES
create policy "Own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own follows" on public.follows for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own loved moments" on public.loved_moments for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own playlists" on public.playlists for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own playlist items" on public.playlist_items for all to authenticated
  using (exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = (select auth.uid())));

create policy "Own mood events" on public.mood_events for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- THANKINGS: SELECT ONLY (Zero client insert/update/delete)
create policy "Read own thankings" on public.thankings for select to authenticated
  using ((select auth.uid()) = user_id);

```

---

## 4. Edge API & Audio Signer (Cloudflare Worker)

Deploy one lightweight TypeScript Cloudflare Worker (`oul-edge`) using `aws4fetch` (for S3 V4 signing) and `jose` (for local JWT verification).

### Endpoints

1. **`POST /sign-batch`** (Protects the 100k/day Worker quota)
* **Auth:** Verifies `Authorization: Bearer <supabase_jwt>` locally using `SUPABASE_JWT_SECRET` (<1 ms, zero DB hit).
* **Rate Limit:** Max 60 batch requests/hour per `user_id` (using Cloudflare's in-memory/KV sliding window).
* **Input:** `{ "audio_keys": ["audio/raws/gini/001.opus", ...] }` (max 20 keys per call).
* **Output:** `{ "urls": { "audio/raws/gini/001.opus": "https://s3.../oul-audio/...?X-Amz-Expires=7200..." }, "expires_at": 1766421600 }`.


2. **`POST /payments/verify`** (Pluggable Payment Verification)
* Receives `{ provider, purchase_token, artist_id, entry_id, private_note }`.
* In V1 (`provider === 'mock'`), validates test flag and inserts into `thankings` via Supabase `service_role` key.
* In Production (`provider === 'google_play'`), verifies `purchase_token` against Google Play Developer API, writes idempotently using `external_tx_id`, and returns the verified thanking row.


3. **Cron Trigger (`0 22 * * *` UTC / 3:30 AM IST)**
* Queries `entries` (`is_published = true`), groups into 10 `mood_valence` buckets (`0.0–0.1`, …, `0.9–1.0`), Fisher-Yates shuffles each bucket, and upserts `daily_mood_buckets`.



---

## 5. Native Android App Architecture (Kotlin + Jetpack Compose)

### Verified Dependency Stack (Late 2026 Stable)

* **UI:** Jetpack Compose (Material 3 stripped to pure `#000000` OLED theme)
* **Audio:** **AndroidX Media3 `1.11.0`** (`media3-exoplayer`, `media3-session`)
* **Backend:** **Supabase-kt `3.9.0`** (`auth-kt`, `postgrest-kt`, `storage-kt` + Ktor engine)
* **Images:** **Coil `3.7.0`** (`coil-compose`, `coil-network-okhttp`)
* **Local Cache:** **Room** (SQLite) + **Hilt** (DI) + **Kotlinx Serialization**

### Module & Package Structure (Clean Architecture + MVI)

```text
app/src/main/java/app/oul/
├── core/
│   ├── designsystem/       # #000000, #E5A972, SF Pro / Serif Italic / Mono tokens
│   ├── audio/
│   │   ├── OulPlaybackService.kt   # MediaSessionService + Primary ExoPlayer
│   │   ├── PreviewAudioEngine.kt   # Secondary ExoPlayer for ±3s sloped fades
│   │   └── SignedUrlCache.kt       # 1h50m memory cache + 403 auto-recovery
│   ├── network/            # SupabaseClient, WorkerApiClient (/sign-batch)
│   ├── payment/
│   │   ├── PaymentAdapter.kt       # Interface
│   │   └── MockPaymentAdapter.kt   # Swapped for PlayBillingAdapter at launch
│   └── database/           # Room entities & DAOs (offline cache + mood buckets)
├── feature/
│   ├── auth/               # Google One-Tap + Email/Password login
│   ├── room/               # Collapsible S-Curve Mood Dial + Right-Rail Strip
│   ├── following/          # Artist Shelf + Left-Rail Chronological River
│   ├── soulline/           # Artist Hero + Unified Soul Line / Releases toggle
│   ├── saved/              # Playlists shelf + Loved ±3s Lyric Pins + Sloped Strip
│   ├── quietspace/         # City directory + Deterministic Live Radio clock
│   └── you/                # Profile (Private Avatar) + Year Reflect + Thankings
└── MainActivity.kt         # 4-Tab Bar + Floating Mini-Player Pill

```

### Core App-Side Flows (Critical Implementation Details)

1. **Dual-Player `±3s` Sloped Preview (`Saved` Tab):**
* Sliding on the right dotted strip pauses/ducks `OulPlaybackService` (preserving its exact track and millisecond) and triggers `PreviewAudioEngine` at `window_start_sec`.
* A coroutine ramps volume `0f → 1f` over `1200ms`, holds, then ramps `1f → 0f` over `1500ms` ending at `window_end_sec`.
* Pulling left off the strip (or tapping the card) hands the track + current timestamp straight to `OulPlaybackService` for full seamless playback.


2. **403 Expired URL Auto-Recovery:**
* Attach a custom `Player.Listener` on `ExoPlayer`. If `PlaybackException` has HTTP status `403`, capture `currentPosition`, call `SignedUrlCache.forceRefresh(audioKey)`, replace the `MediaItem`, `seekTo(savedPos)`, and resume silently.


3. **Right-Rail Tactile Strip Physics (Compose `Canvas` + `pointerInput`):**
* Fixed-height vertical micro-dot strip along the right thumb edge.
* Vertical drag fires `HapticFeedbackConstants.CLOCK_TICK` per dot and `.medium` detent per aligned row.
* Horizontal leftward drag `> 32.dp` while holding a dot commits playback; vertical drag alone only browses and dims sibling rows to `55%` opacity.


4. **Deterministic Quiet Space Live Radio:**
* Fetch today's `space_schedules` row for the selected café.
* Compute `elapsed = ((System.currentTimeMillis() - startsAtUtc) / 1000) % totalQueueSec` locally. Walk `track_queue` to find the exact active `entry_id` and `seekPositionSec`—zero WebSockets, instant live sync with `space.oul.app`.



---

