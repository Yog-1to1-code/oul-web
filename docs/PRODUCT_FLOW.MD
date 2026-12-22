---

# oul — Complete Product Working & User Perspective Guide

## 1. First Launch & Onboarding (Entering the Sanctuary)

* **Visual Entry:** The app opens on pure `#000000` OLED black with the lowercase `oul` wordmark and a quiet single-line invitation. No carousel tutorials, no permission popups, no genre pickers.
* **Authentication:** Two clean options—**Continue with Google** or **Email & Password** (via Supabase Auth).
* **Profile Setup (First-Time Only):** Asks only for a display name, handle (`@name`), and an optional profile photo (compressed on-device to `256×256px` WebP and stored privately in `user-avatars`).
* **Landing Destination:** Drops the user straight into the **`Room`** tab.

---

## 2. The 4-Tab Sanctuary & Persistent Mini-Player

### Global Bottom Chrome

* **4-Tab Bar:** `Room`, `Following`, `Saved`, `You`. Active tab illuminates in warm amber (`#E5A972`); inactive tabs sit at `45%` white opacity.
* **Floating Mini-Player Pill:** Slides up smoothly above the tab bar the moment any track plays. Shows:
* **Left:** `36×36pt` poster + `Title — Artist`.
* **Right:** Rupee (`₹`) Gratitude button, **`±3s`** Timed Love heart button, and Play/Pause toggle.


* **Intentional Silence:** Every track-to-track transition preserves **1.5 seconds of pure silence** before the next audio begins—never jarring, never rushed.

---

## 3. Tab-by-Tab User Perspective & Working Logic

### A. `Room` Tab — Self-First Mood Sanctuary

**User Goal:** *"I don't know what I want to search for; I just want music that matches how tonight feels."*

1. **Setting the Night's Mood:**
* On launch, the **S-Curve Mood Dial** is expanded (`How does the night feel?` on the left; `MELANCHOLY · 25%` on the right).
* Dragging the glowing `#E5A972` thumb along `Low · Neutral · Radiant` sets the target valence (`0.0` to `1.0`).
* The track list below swaps **instantly (0 ms)** from the locally cached `daily_mood_buckets`—no loading spinners.
* On finger release, the S-curve springs shut (`300ms`) into a slim horizontal line (`LOW ———●———— RADIANT`), revealing more tracks. Tapping the slim slider re-expands the curve anytime.


2. **Browsing vs. Committing (Right-Rail Tactile Strip):**
* The user rests their right thumb on the vertical micro-dot strip along the right edge.
* **Vertical Glide (Browse Only):** Moving up/down fires `CLOCK_TICK` haptics per dot and a firmer detent per aligned track. The aligned row illuminates with a soft amber wash while sibling rows dim to `55%`. **Crucial:** Browsing *never* interrupts the song currently playing in the mini-player.
* **Edge-Zone Auto-Glide:** Holding the thumb in the top or bottom `15%` of the strip gently coasts through the list without lifting.
* **Committing to Play (Two Deliberate Paths):**
* *Path 1 (Thumb Pull):* While holding an aligned dot, slide the thumb **leftward (`> 32dp`)** off the strip toward the card. A confirmation haptic fires and playback begins immediately.
* *Path 2 (Lift & Tap):* Lift the thumb off the strip (leaving the track highlighted) and tap the card directly.




3. **Auto-Queue & Silent Learning:**
* Once a track finishes, `Room` automatically flows to the next track in that mood bucket (batch-signed in advance).
* Silently logs `fast_skip` (`< 8s`) or `full_play` (`> 80%`) to `mood_events` for the future custom mood-swing engine.



---

### B. `Following` Tab & Artist `Soul Line` Page

**User Goal:** *"Walk alongside the singers I care about and see how their raw ideas become songs."*

1. **Following Feed:**
* **Top Artist Shelf:** Horizontal row of `56pt` circular artist portraits. A warm `#E5A972` glowing ring indicates the singer posted a recent raw moment.
* **Filter:** `Latest` with a `Filter` pill (`All`, `Raws`, `Releases`).
* **Left-Rail Chronological River:** A thin vertical line runs down the left margin, newest at top. **Hollow circles** mark raw voice notes, flute sections, guitar sketches, or hums; **solid `#E5A972` dots** mark official releases. Tapping any row starts playback and queues downward chronologically.


2. **Artist Page (`Soul Line` + `Releases`):**
* Tapping any artist portrait or name opens their dedicated page: full-bleed atmospheric portrait dissolving into `#000000`, short poetic bio + city, and a quiet `Follow` pill (zero public follower counts).
* **Default View (`Soul Line`):** Displays the artist's unified chronological life thread—tabular dates (`18 DEC`, `09 DEC`, `22 NOV`) beside hollow/solid nodes, showing raw sketches and finished releases together so listeners witness the evolution of a song ("Seed → Bloom").
* **Secondary Toggle (`Releases`):** Switches to a clean catalog list of only their finished studio masters.



---

### C. Capturing a `±3s` Moment & Using the `Saved` Tab

**User Goal:** *"That exact lyric just hit me to the bone—I want to keep that moment forever and revisit it softly."*

1. **Pinning a Moment (From Anywhere):**
* While listening, the user taps the **`±3s`** heart icon on the mini-player at timestamp `t`.
* The app immediately records `window_start_sec = max(0, t - 3)` and `window_end_sec = min(duration, t + 3)`.
* It looks up the matching line in `lyrics_json` at `t` (falling back to the artist's `context_note` for non-lyrical flute/guitar/hum raws), saves the pin privately to `loved_moments`, and fills the heart in `#E5A972`.


2. **Inside the `Saved` Tab ("Moments that stayed"):**
* **Top Shelf (`Playlists`):** Horizontal row of the user's private, self-curated playlists (`Late Train`, `2 AM Raws`, `Monsoon`).
* **Main Section (`Loved`):** Sortable (`Recent`) list of saved lyric pins. Each row leads with the **felt lyric in Serif Italic** (*"and the rain forgot to stop before morning..."*) beside the `56×56pt` poster, with `Track Title · Artist` underneath—no timestamps or scrubbers shown.
* **Sloped Preview & Full-Track Hand-Off (Right-Rail Strip):**
* **Vertical Glide:** Sliding along the right dotted strip pauses/ducks the main mini-player (preserving its exact position) and previews *only* the highlighted pin's `±3s` window via `PreviewAudioEngine` with a gentle **1.2s fade-in** and **1.5s fade-out**.
* **Leftward Pull or Tap:** Pulling left off the strip (or lifting and tapping the card) hands the track directly to `OulPlaybackService`, continuing seamlessly from that exact moment into the full recording.





---

### D. `You` Tab, `Quiet Space` Live Radio & `Thankings`

**User Goal:** *"Reflect on my year, tune into real-world soulful cafés, and see the gratitude I've sent to artists."*

1. **Identity & Settings:**
* Displays the user's private avatar, display name, handle, and join date (`listener since oct 2026`).
* Top-right **Settings gear** holds audio quality/cache preferences, transparent *"Gratitude & Artist Payouts"* fee disclosures (kept out of checkout), and the **Delete Account** flow.


2. **Year Reflect:**
* Editorial banner (`Your 2026 in Quiet Moments`) opening a private annual emotional mirror—compiling total `±3s` pins, the quietest hours of the night the user was most present, and a stitched 60-second audio reel of their pinned moments.


3. **`Quiet Space` (Physical-Digital Café Radio):**
* Tapping `Quiet Space` opens a city-grouped directory (`PUNE`: *Kothrud Corner*, *Koregaon Tea Room*, *Prabhat Porch*; `MUMBAI`: *Bandra Courtyard*, *Pali Hill Loft*) navigable via the same right-rail tactile strip.
* Tapping a café opens its **Café Space** page: hero photo, tagline, a **`Direction`** button (launches Google Maps), a live **`Now Playing`** card (synced deterministically to the café's real-time clock, showing current track, elapsed time, and mood), and **`TONIGHT IN THE SPACE`** showing the evening's upcoming queue.
* Tapping play tunes the listener directly into that café's synchronized live audio stream.


4. **Sending Gratitude (`₹`) & `Thankings` Ledger:**
* **Sending:** Tapping `₹` on the mini-player opens a calm, zero-math bottom sheet: preset tiers (`₹50`, `₹100`, `₹250`), an optional private 1-to-1 note to the artist, and a single **`Send Gratitude`** button.
* **Syncing:** Processed through `PaymentAdapter` → backend `/payments/verify` → written to `thankings`. On app launch, any pending/unacknowledged store purchases are automatically reconciled so the ledger never drifts.
* **Viewing:** On `You`, the two most recent thankings appear with a pure `#000000` fade-out gradient across the lower half of the second item. Tapping `Thankings ›` opens the full chronological ledger.
* **`The Thank` Detail Screen:** Tapping any thanking row opens the full memory card—amount, the user's full private note (*"kept me company on the 1 AM train home..."*), exact date/time, artist acknowledgment status (if acknowledged), and a **`To This Artist ›`** list of all past gratitude sent to that same singer.





---

## 4. Essential Edge Cases & Guardrails (For the AI Agent)

* **Empty States (New User):** Never show robotic "No data found" text. Use calm Serif Italic prompts (e.g., on `Saved`: *"Tap ±3s when a line stays with you"*; on `Following`: *"Follow a voice from the Room to walk beside their timeline"*).
* **Expired 2-Hour Signed URL:** If a user pauses for 3 hours and presses Play, the `403` error must be intercepted silently by `SignedUrlCache`, re-signed via `/sign-batch`, and resumed at the exact millisecond without showing an error toast.
* **Audio Interruptions:** Automatically pause on incoming phone calls or headphone disconnect (`ACTION_AUDIO_BECOMING_NOISY`); duck volume smoothly for navigation prompts.
* **Zero Vanity Guarantee:** Never render public play counts, public like counts, public follower counts, or comment inputs anywhere in the UI.

---

