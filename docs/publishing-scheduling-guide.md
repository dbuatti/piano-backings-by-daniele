# Publishing & Scheduling — how a release goes out

Concise guide to the publishing/scheduling tooling in this repo: the scheduling
maths, the release pipeline, the admin UI, and the workers that actually post.
No code changes; reference only.

## 1. Where it lives

| Layer | Key files |
|---|---|
| Scheduling maths (client) | `src/utils/nextWeeklySlot.ts` — `nextPublishingSlot`, `allocatePublishingSlots` |
| Scheduling maths (server, must mirror client) | `supabase/functions/_shared/schedule.ts` — `nextPublishingSlot`/`allocatePublishingSlots`/`slotSettingsFrom` |
| Release pipeline helpers | `src/utils/publishingPipeline.ts` — `groupPublications`, `songStage`, `trackBookable`, `needsAttention`, `trackReadiness`, `PushMode`/`PushOutcome` |
| Release recording | `src/utils/releaseTrack.ts` — `queueTrackForRelease`, `rerecordTeasers`, `listTrackInShop`, `saveRequestKey` |
| Admin UI | `src/components/admin/sections/PublishingSection.tsx` (hub), `ReleaseWizard.tsx` (4-step flow), `ReleaseBoard.tsx`, `TrackDetail.tsx`, `PublishingBands.tsx` |
| Workers | `supabase/functions/run-publish-queue/index.ts` (YouTube), `supabase/functions/run-social-queue/index.ts` (TikTok/IG) |
| Cron | `supabase/migrations/0036_publishing_cron.sql`, `0043_social_auto_queue.sql` (every 15 min via pg_cron/pg_net) |
| Types | `src/types/publishing.ts` (`PublishingSettings`, `PublicationWithAsset`, `Publication`) |
| Entry | `src/components/admin/AdminShell.tsx` → section `publishing`; URL `?section=publishing&sub=songs&song=<requestId>` |

## 2. The cadence model

Settings live in `publishing_settings` (single row, `id = 1`), shape `PublishingSettings`:

- `schedule_mode`: `'weekly'` (one day/week) or `'interval'` (every N days)
- `weekly_dow` (0–6, default 2 = Tuesday), `weekly_time` (e.g. `'09:00'`), `timezone` (default `Australia/Sydney`)
- `interval_days` (1–90, default 5)
- `auto_schedule`, `auto_book`, `social_auto_post`, `social_offset_minutes`, `social_tiktok_privacy`, `social_tiktok_poster`

**Weekly mode**: `nextPublishingSlot` finds the soonest matching weekday/time strictly after `from` (scans up to 8 days).

**Interval mode**: `nextPublishingSlot` returns the soonest daily occurrence of `weekly_time` after `from`; `allocatePublishingSlots` anchors on the latest already-scheduled slot + `interval_days` so the every-N-days chain continues (or starts at the next daily time when nothing is scheduled).

**`allocatePublishingSlots(settings, count, existing, from)`** books `count` consecutive free slots, sliding past anything in `existing` so two bookings never collide. `existing` should be the list of already-booked YouTube slots (server reads `publications` where `platform='youtube'` and `scheduled_for IS NOT NULL`).

Important: the client util (`src/utils/nextWeeklySlot.ts`) and the server util (`supabase/functions/_shared/schedule.ts`) are a deliberate port of each other — keep them in sync if you change either.

## 3. Data model

- `content_assets`: recorded files (storage path, preview, mime, aspect, duration, title, song_title, show, key, request_id, …).
- `publications`: one row per platform per song — `asset_id`, `platform` (`youtube`/`tiktok`/`instagram`), `status`, `scheduled_for`, `platform_post_id`, `url`, `metadata` (title/description/tags/caption/…), `attempts`, `error`, `published_at`, `approved_at`.
- `products`: shop listings (must be `is_active` before anything goes to socials — enforced by `assertInShop`).

A song collapses into a `TrackGroup` (by `content_assets.request_id`, else `asset_id`) with `yt`/`tt`/`ig` rows side by side.

Status flow: `draft` → `pending_approval` → `approved` → `publishing` → `scheduled` → `published` (or `failed`/`skipped`).

## 4. End-to-end: scheduling a release

### A. Record (ReleaseWizard steps 1–2)
1. Open Admin → Publishing → Songs → pick a delivered track (or `?song=<requestId>`).
2. Wizard step "Check details": set song title, show/artist, key (from sheet music), card banner, client name toggle. Auto-saves.
3. "Make videos": records three cuts (YouTube 16:9 full, TikTok 9:16 full, Instagram 9:16 30s Reel), uploads to `content` bucket, registers `content_assets`, creates `publications` rows (status `draft`), drafts captions via `draft-publication-metadata`.
   - Implemented by `queueTrackForRelease` in `src/utils/releaseTrack.ts`.

### B. Captions (step 3)
Read/edit title, description, tags (YouTube) and captions (TikTok/IG); approve.

### C. Send (step 4) — the scheduling decision
- **Shop first**: ensures a live `products` row (`listTrackInShop`, active=true, $6.99 default). Nothing posts until buyable.
- Two buttons:
  - **Send now** (`PushMode='now'`, `publishTrackNow`): YouTube uploads immediately as public (scheduled_for=now), teasers post on the spot. Bypasses cadence.
  - **Schedule for the next slot** (`PushMode='schedule'`, `scheduleTrack`): approves the YouTube row, sets `scheduled_for = nextSlot()` (via `allocatePublishingSlots` against existing YouTube slots), runs both workers. Teasers ride the video's slot (if `social_auto_post` is on) else wait.
- `nextSlot()` in `PublishingSection` calls `allocatePublishingSlots(settings, 1, existingDates)`.

### D. Workers (every 15 min via pg_cron)
- `run-publish-queue`: auto-book (if `auto_book`) → upload approved YouTube rows with `publishAt` → confirm published after slot passes → retention cleanup.
- `run-social-queue`: reconcile TikTok status → arm teasers onto the video's slot → post due teasers (gated by `social_auto_post`).

Manual triggers: "Run everything due now" button, or `supabase.functions.invoke('run-publish-queue'/'run-social-queue')`.

### E. Settings (Publishing → Settings tab)
Configure cadence, auto-schedule/auto-book, social auto-post + offset, TikTok privacy/poster. "Re-space N queued videos" re-books approved/scheduled rows onto fresh cadence slots.

## 5. Key functions / entry points

- Scheduling: `nextPublishingSlot(settings, from)`, `allocatePublishingSlots(settings, count, existing, from)` in `src/utils/nextWeeklySlot.ts`.
- Release: `queueTrackForRelease({...})`, `rerecordTeasers({...})`, `listTrackInShop(track, {active})`, `saveRequestKey(track, value)` in `src/utils/releaseTrack.ts`.
- Pipeline grouping: `groupPublications(queue)` → `TrackGroup[]`; `songStage({hidden, shop, pubs})` → `'fix'|'shop'|'make'|'send'|'scheduled'|'live'|'hidden'`.
- Push: `publishTrack(group, mode)` in `PublishingSection` → `scheduleTrack`/`publishTrackNow` → returns `PushOutcome {mode, ok, slot?, summary}`.
- Auto-post gate: `willAutoPost(group, autoOn)` / `youtubeWillAutoPost(yt, autoOn)`.

## 6. Example flow (schedule one song)

1. Admin opens `/admin?section=publishing` → Songs tab.
2. Clicks a delivered song → wizard opens (`?song=<requestId>`).
3. Step 1 Check details: title "Defying Gravity", show "Wicked", key "Bb major", banner "Audition Cut". Save.
4. Step 2 Make videos: waits ~real-time recording; rows created.
5. Step 3 Captions: review/edit; "Captions look good".
6. Step 4 Send: shop listing auto-created live at $6.99; click "Schedule for the next slot".
   - `scheduleTrack` approves YouTube row, `scheduled_for = nextSlot()` (e.g. Tue 09:00 AEST), resets failed teasers, runs both workers.
   - If `social_auto_post` on, teasers armed onto same slot (+offset); otherwise they wait.
7. Queue runway shows the new slot; song stage becomes `scheduled`.
8. Within 15 min, `run-publish-queue` uploads the YouTube video with `publishAt`; at slot time YouTube promotes to public; next run marks `published` and emails.
9. Teasers post per `run-social-queue` (on slot, respecting offset).

## 7. Ambiguities / gotchas

- Two copies of the slot maths (client + server) must stay identical.
- "Send now" bypasses cadence and shop-first is still enforced (`assertInShop`).
- `auto_book` books reviewed-but-unscheduled videos automatically; `auto_schedule`/`social_auto_post` gate teaser automation.
- Teaser rows only get armed if the YouTube slot is in the future (`run-social-queue`).
- Browser-posted TikTok (`social_tiktok_poster='browser'`) is left `scheduled` for the external poster instead of API-posted.
- Re-spacing only re-books YouTube rows; teasers may be reset to `pending_approval` to be re-armed.
- No tests; verify via "Run YouTube/TikTok/Instagram" troubleshooting buttons and `testResult` JSON.