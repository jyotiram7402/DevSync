# DevSync — Roadmap, Backlog & Known Issues

Living document. Everything deferred, broken, or planned lives here so it is not
lost between sessions. Ordered by priority within each section.

**Status legend:** 🔴 blocker · 🟠 important · 🟡 nice-to-have · ✅ done

---

## 0. Recently shipped

### ✅ Projects hold every kind of item (branch `feat/project-items`, 2026-12-03)
"Add to project" on a project page saves text, a link, an image, a document or
a file into that project. Project items show in their project only (not Home,
Snippets or the Library), are kept from the start, and have Delete on every
row. Deleting a project moves its items back to the main lists. No migration.
- 🟡 Search still lists project items, without saying which project.
- 🟡 The share target and the extension/mobile apps can't save into a project yet.
- 🟡 Moving an existing item into or out of a project is only possible for
  snippets (the snippet form's Project field).

### ✅ Keep, Delete and Recently synced (branches `feat/keep-items`, `feat/delete-anywhere`, `feat/home-recent`, 2026-12-02)
Keep (the star, stored as `favorite`) on every item stops the 7-day cleanup;
Library rows, the image viewer and item pages have Delete; Home lists every
kind of item under "Recently synced". No migration. Merge in that order: each
branch builds on the one before.
- 🟡 Delete is a soft delete: the file leaves storage when the purge job runs
  (up to 7 days later). Bulk delete on Snippets still doesn't ask first.

### ✅ UI overhaul (branch `ui-overhaul`, 2026-10-28)
New design system and primitives, phone navigation (bottom bar + Add sheet),
one item family with an always-visible Copy/Open/Download, Snippets/Library/
Notes/Spaces/Search/Projects/Settings rebuilt, landing page rebuilt around a
sync demo, loading/error/404 pages, one app icon, install card. Security pass
in the same branch: **run `supabase/migrations/20261028120000_security_hardening.sql`
before merging** (join-code throttling, 10-character codes, invite privacy,
code rotation, retention functions locked). Details: `docs/ui/PROGRESS.md`
(local), QA checklist `docs/ui/QA.md` (local).
**Backend follow-ups the UI is waiting for:**
- 🟠 Account deletion (Terms promise it; Settings asks people to email for now).
- 🟠 Device sign-out from Settings (the list is read-only).
- 🟡 "Get snippet content" action so search results can offer Copy.
- 🟡 Spaces list aggregates (member avatars, last activity, new-item dot).
- 🟡 Real Trash; creating Collections in the web app; per-project snippet counts.
- 🟡 Middleware: keep the query string on the sign-in redirect (shared text from
  the share sheet is lost for signed-out users).
- 🟡 Search service: count every type; align pages with the 100-candidate window
  (the UI caps the pager meanwhile).
- 🟡 Room invites through email sign-up (the confirmation email drops `next`).

### ✅ Spaces — permanent project rooms (cross-user)
**What:** `features/spaces/*`, routes `app/dashboard/spaces` + `[id]`, migrations
`20260826120000_spaces.sql` + `20260924120000_spaces_project_rooms.sql` (run in
that order). One room per project; members join by code, invite link, or email
invite. Items are filed as Error / Code / Doc / File and shown in tabs; sync is
live via `postgres_changes`. Rooms are permanent until the owner deletes them.
RLS + SECURITY DEFINER `create_space` / `join_space_by_code` / `is_space_member`
/ `list_space_members` / `add_space_member_by_email`. Owner can remove members
and delete the room (files removed via the Storage API); item delete also
removes its file.
**Follow-ups (deferred):**
- 🟠 **Storage growth** — rooms are permanent now, so shared files never expire.
  Add a per-room or per-user storage cap before heavy use (Supabase free tier = 1 GB).
- 🟡 Mark an error Open / Solved.
- 🟡 Replies under an item (per-error thread).
- 🟡 Search + pin inside a room.
- 🟡 Share into a room directly from the Android share sheet / extension.
- 🟡 Realtime presence ("2 people here now").
- ✅ Email invite no longer reveals whether an address has an account (same
  answer either way, throttled) — security migration 20261028120000.

---

## 1. Known bugs & risks

### ✅ Monaco editor no longer loads from a CDN
Monaco's files are copied into `public/monaco/vs` on install and build
(`scripts/copy-monaco.mjs`) and loaded from this site; if they still can't load,
the editor falls back to a plain text box. Viewing a snippet never loads Monaco
(CodeBlock), and touch screens edit in a plain text box.

### 🔴 Zero automated tests (307 source files)
Nothing is verified except what has been clicked manually. Highest-risk untested
code:
1. **Retention job** (`supabase/migrations/…011_retention_policy.sql`) — it
   **permanently deletes data and storage files**, and there are no backups on
   the Supabase free tier.
2. Clipboard Sync Engine (offline queue, conflict resolution, self-echo filter).
3. Upload/attachment flow (`createPendingFileSnippet` → upload → finalize).

### 🟠 No storage quota enforcement
`STORAGE_LIMIT_BYTES` in `features/dashboard/services/overview-service.ts` is a
**display-only** number. Nothing stops one user from consuming the project's
entire 1 GB Supabase storage allowance, which would break uploads for everyone.
Needed before any real users. (Mitigated somewhat by the 7-day retention purge.)

### 🟠 Extension and Android app have never been compiled or run
`extension/` and `mobile/` are production-intent code but **unverified** — no
`npm install`, no build, no device test. Also pending for both:
- Generate PNG icons from `icon.svg` (see each `assets/README.md`).
- Extension: set content-script `matches` to the real deployed origin.
- Mobile: register `devsync://auth-callback` in Supabase Auth redirect URLs.
- Both still have `exactOptionalPropertyTypes: true` in their tsconfigs — they
  will hit the same JSX friction the web app did (root has it disabled now).

### 🟠 Clipboard Sync Engine UI is incomplete
From an interrupted sprint. Missing: `sync-queue-viewer`, `conflict-dialog`,
`reconnect-banner`, `offline-banner`, `sync-progress`, the `features/sync/index.ts`
barrel, plus `SyncProvider` wiring and `markLocalWrite` calls in the snippet
form/actions.

### ✅ Live sync without lag or reloads (branch `fix/live-sync`, 2026-11-02)
Home and Snippets use `LiveSnippetFeed`: the event carries the row, so a save
on any device is applied to the list at once (well under a second) and a save
on this device shows from the saved row; the server is asked again 2s later in
the background. Library, Notes and rooms keep `LiveRefresh`-style re-renders
(150ms). Every live list catches up after a reconnect, a tab return or the
network coming back (`useLiveChannel`). Heartbeats run in a self-hosted worker
(`public/realtime-worker.js`); reconnect waits ≤10s. One Supabase client and
one `getUser()` per request; overview scan no longer fetches content. Offline
strip only after a failed request, rechecked every 5s.
**Follow-ups:**
- 🟠 **Vercel region ≠ Supabase region** — set `vercel.json` `regions` to the
  Supabase region's Vercel id, or every server render crosses continents.
- 🟡 Library pages and rooms could apply rows in place too (same pattern).
- 🟡 Supabase recommends "broadcast from database" over `postgres_changes` at
  scale; fine for personal use today.
- 🟡 `features/sync/sync-provider.tsx` and its hooks are unused (never
  mounted); delete once the owner confirms.

### 🟡 Extension does not stamp `metadata.source`
So items saved from the extension show no "from …" tag in library views and
Recent Sync. One-line fix in the extension's save path.

### 🟡 Pre-existing URL snippets are not classified as links
Links saved before the `createTextCapture` fix have no `metadata.kind: "url"`,
so they remain under Snippets instead of Links. Needs a one-time backfill:
`update snippets set metadata = ... where content ~ '^https?://'`.

### 🟡 `pg_cron` availability assumption
Migration 011 runs `create extension if not exists pg_cron`. If the project/plan
blocks it, retention will not schedule. Fallback: a Vercel Cron route calling the
same two SQL functions.

### 🟡 Library counts derive from a bounded scan
`overview-service` and `listLibraryItems` scan the most recent 1000 / 300 items
and filter in memory. Accurate for a personal workspace; needs real per-kind
count queries + pagination beyond that.

### 🟡 Minor cleanups
- Edit page shows a text editor for file/image snippets (pointless — hide or
  redirect for attachment items).
- ✅ Unused `search-bar.tsx` / `command-palette-trigger.tsx` removed.
- `types/database.ts` is hand-authored; must be updated whenever the schema
  changes (or regenerated with `supabase gen types typescript`).

---

## 2. Product roadmap — ranked by differentiation

Context: the sync/clipboard space is crowded (Apple/Windows clipboard,
Pushbullet, KDE Connect, Telegram-to-self, Cacher, Pieces). The genuine wedge is
**"zero install, works in a browser on a locked-down corporate machine"** —
which eliminates almost every competitor. These features lean into that.

### 🟠 1. Stack-trace / error intelligence ← the differentiator
Parse pasted errors instead of storing them as plain text. Detect error type,
file, and line; auto-title the item.
> `TypeError: Cannot read property 'id' of undefined at getUser (/src/auth/session.ts:42:15)`
> → 🔴 **TypeError** · `auth/session.ts:42` · TypeScript

Enables "show all TypeErrors from last week". Nothing in the clipboard space
does this. Pure parsing (no AI), and `snippets.metadata` already supports it.
**This makes the "Copy Once. Debug Anywhere." tagline true.**

### 🟠 2. Pairing-code sign-in for work machines
Typing a personal password into a monitored work laptop is a real risk. Instead:
phone displays a 6-digit code → enter it on the work machine → short-lived,
**read-only** session. Strong, unique fit for the core use case.

### 🟠 3. Image compression before upload
Shrink to ~1600px / ~80% quality client-side. Typically 60–80% smaller, which
multiplies the free tier's 1 GB storage and 5 GB/month egress. Cheapest big win.

### 🟡 4. "Work machine mode"
Read-only session, auto sign-out, nothing cached in the browser. Pairs with the
existing auto-expiry ("nothing lingers on the work laptop").

### 🟡 5. CLI (`devsync push` / `devsync pull`)
Developers live in terminals; Telegram and Pushbullet cannot compete here.

### 🟡 6. VS Code extension
Capture from where developers actually work.

### 🟡 7. End-to-end encryption
"Your clipboard, unreadable by us" — a real reason to choose this over a
big-tech clipboard.

### 🟡 8. Send-to-device + QR handoff
Push an item to a specific device; scan a QR to open it on a phone.

### 🟡 9. Sync notification toasts
"New item from *Pixel 8*" when something arrives from another device.

### 🟡 10. Custom domain
A neutral developer-tool domain is far less likely to be category-blocked by
corporate IT than a known file-sharing service.

---

## 2b. Installable app (PWA) — in progress

✅ Manifest with PNG icon entries, `share_target` (GET), app shortcuts,
standalone display · service worker (`public/sw.js`, network-first so it can
never serve a stale app) · offline fallback page · SW registration ·
`/dashboard/share` receiver for the Android share sheet.

✅ **PNG icons solved in code** — `app/icon-192.png/route.tsx` and
`app/icon-512.png/route.tsx` generate real PNGs at build time via Next.js
`ImageResponse`, rendering `components/pwa/app-icon-mark.tsx`. No binary assets
to commit and no design tool needed. (Replace with hand-designed PNGs in
`public/` later if desired — just delete the two routes.)

**🟡 Deferred — sharing *files* to the app.** The share target currently accepts
**text and links only** (`method: "GET"`). Receiving images/PDFs from the share
sheet needs `method: "POST"` + `multipart/form-data` and a route handler that
reads `formData()`. Files can already be added via Quick add → Attach file.

**✅ "Install app" in-app prompt.** The browser's install offer is captured at
app start; Home shows a dismissible install card and Settings has Install (or
the Share → Add to Home Screen steps on iPhone).

**Not doing yet:** Play Store (TWA/PWABuilder, needs a $25 one-time Google fee).

---

## 2c. Native Android app — decided, in progress

**Decision (2026-07-30):** the user wants a real native app (not a PWA wrapper).
The PWA work stays as the browser experience; native is additive.

**Build pipeline:** `.github/workflows/mobile-build.yml` runs EAS Build in the
cloud (GitHub Actions + Expo servers) so **no local Node/Android toolchain is
needed** — this was the hard blocker given the corporate-machine constraint.
Distribute the resulting APK directly (free); Play Store deferred.

**Pending before the app is usable:**
- 🔴 First build has never run — expect failures like the Vercel loop; fix from
  the Actions logs. (`exactOptionalPropertyTypes` already pre-disabled.)
- 🔴 Fill the real values into `mobile/eas.json` `env` blocks (currently
  `REPLACE-ME`), and add the `EXPO_TOKEN` secret in GitHub.
- 🔴 Generate `mobile/assets/*.png` (icon, adaptive-icon, splash).
- 🟠 **Feature parity gap vs web** — the mobile app is missing: Images/Links/
  Docs/Files library views, attachment/image previews, retention expiry badges,
  and the Recent Sync feed. It has home/search/devices/settings/share/upload.
- 🟠 Register `devsync://auth-callback` in Supabase Auth redirect URLs.
- 🟡 Ongoing cost: two UIs to maintain. Accepted deliberately.

---

## 3. UX & polish backlog

- ✅ **Bottom tab bar on mobile web** — Home · Snippets · Add · Spaces · More,
  safe-area aware, hidden while typing and at md+. The hamburger drawer is gone.
- 🟡 **Horizontal-drift guard** — `overflow-x: clip` on html/body is still in
  place; remove it once every screen passes at 320px (QA checklist).
- ✅ **PWA install prompt** — install card on Home + Settings.
- **Thumbnails on the main Snippets grid** (library rows already have them).
- ✅ **Trim the mobile top bar** — phones show title, search and account; theme
  lives in More and Settings.
- **Infinite scroll / pagination** on library views.
- **Rich previews** for code and link cards (favicon + title for URLs).

---

## 4. Deferred by design (not started)

Multi-workspace / teams (schema already supports it), public snippet sharing,
version history, AI features, analytics UI, billing, notifications.

---

## 5. Positioning note

Market the legitimate framing — *"your own notes and errors, available on every
device you use"* — **not** "bypass your company's restrictions." The latter reads
as a data-exfiltration tool and invites deliberate IT blocking.
