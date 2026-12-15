# Changelog

All notable changes to this repository. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

The first version, **1.0.0-alpha.1**, was tagged on 2026-10-16. It is an
alpha pre-release: `mobile/` has **not shipped** to any store and has **not been
verified on a device**.

- `[Unreleased]` lists work on `main` since the last tag.
- Each version's section lists what it contains. The **Pre-release history**
  at the end records, by Linear issue (`COR-nn`), what landed before the first
  tag; all of it is part of 1.0.0-alpha.1. Dates are commit dates.
- When a version is cut, move the `[Unreleased]` entries under a
  `## [x.y.z] - date` heading and add its compare link at the bottom.

Scope tags: **[mobile]** = `mobile/` (the active app); **[web]** = the Next.js
prototype at the repo root.

How to add an entry: put it under `[Unreleased]` in the same PR as the change,
in one of *Added · Changed · Fixed · Removed · Security · Documentation*, with
the issue id and PR number where there are any.

---

## [Unreleased]

### Added
- **[mobile]** Insights tab (COR-80): current and best streak, 7- and 30-day
  adherence, a by-time-of-day breakdown with animated bars, a monthly history
  calendar with a colour-coded dot per day, and a sheet listing the exact doses
  for a tapped day. It reads the Today store and the COR-72 engine, so figures
  match the Today screen. A period with no doses shows "—" instead of 100 %.
  `createCountedDoseReader` is now exported from `lib/schedule` so the calendar
  counts exactly what the percentages count. Not yet verified on a device
  (the 60 fps target is unmeasured). *(COR-80, #37)*
- **CI (COR-87):** GitHub Actions workflow `.github/workflows/ci.yml` for `mobile/`.
  Runs on pull requests and pushes to `main`, on `ubuntu-24.04`, Node 22 from
  `mobile/.nvmrc` (npm cache, read-only permissions, superseded runs cancelled,
  no secrets): `npm ci`, `tsc --noEmit`, `typecheck:storage`, lint, `npm test`
  (100 % coverage gate), `test:tz`, `expo export --platform all`. Actions are
  pinned to commit SHAs. The root web prototype is not included (its `check` /
  `lint` / `test` scripts fail today and it has no npm lockfile). This does not
  replace device QA and it does not produce storage benchmark numbers.
- **[mobile]** `"engines": { "node": ">=22.13" }` and `mobile/.nvmrc` (`22`).
  The storage tests need `node:sqlite`, which ships unflagged from Node 22.13.
- **[mobile]** Calendar refill sync engine: a state-driven planner for a
  dedicated refill calendar (generic event text by default), deletion
  tombstones carried on `medication-deleted`, and a narrow
  `recordCalendarSync` that writes only the two calendar fields and emits no
  change event. *(COR-79)*
- **[mobile]** Google Calendar refill sync sign-in and screens: generic OAuth
  with PKCE (`expo-auth-session`, one `calendar.app.created` scope), refresh
  token and calendar id in `expo-secure-store`, a Calendar v3 client, the
  Calendar sync screen with the names switch, sync now and bulk sync modal,
  and a Cabinet header entry. *(COR-79)*
  See `mobile/docs/calendar-sync.md`.

### Changed
- **[mobile]** `nextFillDate` is refreshed from the shared supply projection at
  supply-edit boundaries (wizard save, refill, pause/resume); edits that do not
  change supply leave the stored date alone, dose logging does not recompute it,
  and a sealed `calendarSyncedFillDate` marker flags linked calendar events for
  the calendar-sync ticket. *(COR-94)*
- **[mobile]** `app.json` now sets `ios.bundleIdentifier` and `android.package`
  to `com.cadencerx.mobile`. Without an Android package the redirect URI is
  unknown, so Google sign-in reported `not-configured` on Android however the
  PKCE exchange was fixed. The Android package must match the Google Cloud
  Console OAuth client (package name + debug SHA-1); change it here if that
  differs. *(COR-79, PR #35)*

### Fixed
- **[mobile]** Google Calendar sign-in now sends the PKCE `code_verifier` in the
  token exchange, and **Connect** shows a configuration message instead of doing
  nothing when the build has no Google client ids. Not yet verified on a device.
  *(COR-79, #34, PR #35)*
- **[mobile]** The COR-75 wizard's **+ Add dose time** no longer inserts a
  hard-coded `20:00`. It now picks the first free time (`08:00`, `20:00`,
  `12:00`, … skipping taken times, then any free minute of the day), so
  adding a third dose time cannot collide with the default second slot and
  block the save with *"This time is already used by another dose."* Found by
  the COR-91 desk review. *(COR-91, COR-75)*
- **[mobile]** A wizard edit no longer resets a medication's COR-76 reminder
  **sound / vibrate** preference. `formToMedication` carries `alert` over from
  the medication being edited, and the repository keeps the stored alert when a
  caller does not carry one, so editing a medication from the wizard can no
  longer silently turn a "no sound" reminder back on. Found by the COR-91 desk
  review. *(COR-91, COR-75)*
- **[mobile]** Permission revoke cancels scheduled `cx.dose.*` reminders (COR-98).
  After grant → schedule → revoke, `ReminderEngine` no longer returns while OS
  entries remain and the status says `scheduledCount: 0`. `cx.snooze.*` is left
  in place. *(COR-98)*
- **[mobile]** Sentinel and window-end reminders no longer default to the
  `dose_reminder` category, so they do not show Take / Snooze / Skip (COR-99).
  `hashReminderContent` includes `categoryIdentifier`, so reminders scheduled
  before this pick up the category change on the next reconcile. *(COR-99)*
- **[mobile]** `refillMedication` uses civil `toDateKey` dates (roadmap gap 17)
  and a lost-update-safe `inventoryBaseline`, so a concurrent `logDose` is no
  longer overwritten. *(COR-78)*
- **[mobile]** The Calendar sync screen now says why a Google sign-in did not
  happen: a build without client ids, the web build (which has no Google
  sign-in by design), or the failure class — authorization, network, server or
  rejected request. A `not-configured` build shows that reason instead of the
  sync actions, and the branches that could never render are gone. *(COR-79,
  #34, PR #35)*
- **[mobile]** The notification boundary specs no longer walk `node_modules`
  while scanning the tree, so the two whole-tree scans no longer time out on a
  cold checkout. *(COR-76, PR #35)*

### Added
- **[mobile]** COR-91 device-QA harness and run sheet for the COR-75 wizard.
  `tests/cor-91-wizard-device-qa.spec.ts` encodes the COR-91 test script as
  assertions — each frequency with two dose times, the edit round trip (change
  / add / remove a slot, `29.5` units on hand, `55` units on a `30`-pack warned
  but saved), the encrypted-store round trip across a simulated relaunch, the
  native picker date conversions, and a console capture that asserts no
  medication detail is logged. `mobile/docs/cor-91-device-run-package.md` is
  the run sheet for the physical iOS / Android run (wheels, keyboard, pill
  preview, device logs), with the exact values to type and the evidence to
  paste. No device numbers yet: the hardware run is still outstanding.
  *(COR-91, COR-75)*
- **[mobile]** COR-78 Cabinet tab: every medication with current units, a
  capacity supply bar, and days of supply remaining from the schedule-walking
  `estimateDaysOfSupplyRemaining`; amber low / red out badges; optimistic
  **+30** and custom refill (validated, civil-dated `lastRefilledAt`,
  lost-update-safe) with rollback on failure; a collapsed Paused section. Low-stock
  push alerts in the `cx.refill.` namespace (09:00 local, one per episode,
  capped at 8, no lock-screen actions) with an episode-marker store, a
  "Low-stock alerts" switch in Reminders, and tap routing to Cabinet.
  `refillMedication` and demo seeding now use civil `toDateKey` dates (roadmap
  gap 17). Not device-tested. *(COR-78)*
- **[mobile]** COR-76 local dose reminders (expo-notifications 57, not
  device-tested; PR #20, `5953af3`): post-commit `MedicationRepository.subscribe()`
  change events drive a single-flight `ReminderEngine` that reconciles a 14-day,
  48-entry `cx.dose.` plan on start, save and foreground. Generic lock-screen
  text by default (names opt-in), grouped by fire instant, four fixed Android
  channels, a generated 880 + 1320 Hz chime, encrypted per-medication sound /
  vibration, and a Reminders settings screen from the Regimen bell. A window-end
  sentinel is always scheduled while any reminder is on; each entry carries
  non-PHI schedule metadata (fire time, content hash, exact flag) so cold starts
  do not reschedule; a local Android `exact-alarm` module (unbuilt until the
  first development build) reports *Alarms & reminders* access, re-arms inexact
  alarms once access is granted, and backs a one-time wizard prompt. See
  [`notifications.md`](mobile/docs/notifications.md). *(COR-76, #20)*
- **[mobile]** COR-77 interactive lock-screen dose actions (not
  device-tested; PR #22, `828b295`): `dose_reminder` category with Take, Snooze
  15m, and Skip; background handler writes via `MedicationRepository.logDose`,
  schedules `cx.snooze.` follow-ups outside the dose budget, syncs the app badge
  to pending doses for today, and keeps the COR-76 reconciler / port boundaries.
  Physical-device checklist is in `mobile/docs/notifications.md`. *(COR-77, #22)*
- **[mobile]** COR-88 device storage benchmark tooling (no device numbers yet):
  `lib/storage/device-benchmark.ts` times cold init, a 10-medication / 500-log
  single-transaction seed, a 365-day range query and a dose → taken update with
  the adherence/streak recompute against PASS / WARN / FAIL gates; checks for
  plaintext in raw rows and benchmark DB file bytes (main + WAL + SHM), wrong-key
  rejection via the canary and atomic rollback;
  reports JSON plus a Markdown table (Cold / Avg Warm over 3 warm runs). Uses an
  isolated database file and keychain service. Dev-only screen
  `app/benchmark.tsx` (from the Theme tab) with copy-to-clipboard. Repository
  gains `getDoseLogsInRange()` and `importSnapshot()`; `expoSqlDriver()` takes
  a database name. Release access via build-time `EXPO_PUBLIC_COR88_BENCHMARK=1`
  (no source edits). New dependencies `expo-device`, `expo-clipboard`, `expo-file-system`. See
  [`device-benchmark.md`](mobile/docs/device-benchmark.md). *(COR-88)*
- **[mobile]** COR-88 storage diagnostics on the benchmark screen: read-only
  engine info, key present, canary OK, schema / `user_version` and row counts
  for the app vault (no decrypted data, never the key), plus a key-loss →
  `deleteVault()` recovery check that runs only on the isolated benchmark vault;
  Copy Diagnostics button. The benchmark Markdown now follows the COR-88 report
  template (sign-off left pending review). *(COR-88)*
- **[mobile]** COR-88 device-run package
  [`cor-88-device-run-package.md`](mobile/docs/cor-88-device-run-package.md):
  build commands (including flagged release builds), per-platform protocol,
  built-in benchmark file scan plus optional app-vault grep, what to paste into
  Linear and which docs to update. Still no device numbers.
  *(COR-88)*

### Changed
- **[mobile]** COR-88 harness v2 (PR #21, `83dcdf1`; no device numbers): benchmark
  report schema `cadencerx.cor88.device-benchmark/v3`.
  `repository.runBenchmark()` now runs 10× per run (40 samples) and the report
  gives cold, avg warm, p50, p95 and max for the single write, read and 5-row
  batch (v1 had read / batch p50 only and p95 over 4 samples); the `< 15 ms`
  verdict is on single-write p95 in **release** runs. Adds `integrity.fileScan`
  (`passed` / `failed` / `unavailable`) over benchmark DB bytes. Report and
  diagnostics carry a **Build** line (`debug` / `release` from `__DEV__`, plus
  flag when enabled), the report a hand-filled battery / power-mode line, and
  diagnostics the device line and the full `getStorageEngineInfo()` JSON. *(COR-88)*

### Fixed
- **[mobile]** COR-77 remediation (not device-tested; PR #23, `7929a42`): dedupe
  action responses across the Android background task, JS listener, and cold
  start; require iOS unlock for actions while keeping the vault key
  `WHEN_UNLOCKED`; dismiss presented notifications after success; apply actions
  to pending doses only and cancel stale `cx.snooze.` entries (including on
  vault wipe); register the background task from a custom app entry before Expo
  Router loads. *(COR-77, #23)*
- **[mobile]** Storage transactions stay on one connection (PR #21 atomicity,
  PR #24 isolation, `7d72238`). `withExclusiveTransactionAsync` uses its own
  connection; statements inside `transaction()` / `runExclusive()` now go through
  the scoped driver passed into the callback, and nested calls join it. Unrelated
  work on the root driver does not enter that scope. Found by the COR-88 emulator
  smoke test (`atomicRollback` 510 → 1020 rows). *(COR-71, COR-88, #21, #24)*
- **[mobile]** Foreground reminders keep a silent or vibrate-only profile silent
  (PR #24): `shouldPlaySound` follows the notification `sound` instead of always
  playing, while the banner and list entry still show. *(#24)*
- **[mobile]** Android build: notification sound renamed `cadencerx_chime.wav`
  (Android resource names cannot contain `-`), and `ExactAlarmModule.kt` no longer
  uses bare `return@Function`, which Kotlin 2 rejects. *(COR-76, #21)*
- **[mobile]** Dose history survives removing a dose time or deleting a
  medication: every dose log stores a `slotSnapshot` (`time`, `label`,
  `doseUnits`) in its encrypted payload, returned by all dose-log readers.
  Adherence and streaks (`lib/schedule/analytics.ts` and the
  `lib/domain/medication-data.ts` copy) count these orphan logs under the
  snapshot label; a deleted medication's logs are left out of `byMedication`.
  Today still lists current slots only, so no phantom doses. Logs dated after
  today for the removed slot / medication are deleted; past ones never are.
  Undo of an orphan without `unitsTaken` refunds the snapshot's dose. No schema
  change; pre-COR-93 logs have no snapshot and are skipped once orphaned.
  *(COR-93, PR #18)*
- **[mobile]** A failed font load no longer crashes the app shell: the error is
  logged, the splash screen still dismisses and text falls back to the system
  monospace. *(COR-90 follow-up, PR #15)*

### Documentation
- **[mobile]** `mobile/docs/android-qa-sweep.md`: one ordered Android device pass
  across COR-88, COR-97, COR-79, COR-91 and COR-80, with how to record results
  and file defects. No device results exist yet. *(#38)*
- **Documentation** — the roadmap is refreshed against `main` at `47e0573`:
  COR-78 and COR-94 are Done in code, COR-79 is In progress, the COR-98 /
  COR-99 residuals are fixed (PR #27), and gaps 15 and 16 are corrected.
  *(COR-79, PR #35)*
- **Documentation** — PR #19 (`73345d7`) synced the roadmap, changelog and mobile
  docs to `main` at `aa496fc` (2026-11-05). This entry's follow-up, against
  `7d72238` (PRs #19–#24) and Linear on 2026-11-06, records COR-76 and COR-77 as
  Done in code, COR-88 In Progress again (harness only; no device numbers),
  COR-97 In Progress (reminder device QA), and COR-98 / COR-99 filed. The
  CadenceRx Mobile v1.0 project is In Progress. CI is the mobile-only GitHub
  Actions workflow in this unreleased section (COR-87), successor to closed
  PR #17. Encryption stays field-level
  AES-256-GCM with the key in `expo-secure-store`; the database file is not
  SQLCipher and the app does not use `PRAGMA key`.

## [1.0.0-alpha.1] - 2026-10-16

First tagged version: an alpha pre-release of the CadenceRx mobile app. Not
shipped and not verified on a device.

### Added
- **[mobile]** **Today screen** (COR-74): 7-day date strip with retroactive
  logging, animated progress ring, current/best streak, doses grouped into
  Morning / Midday / Evening / Bedtime cards for all four states (pending,
  missed, taken, skipped), low-supply pills, and empty states (no medications →
  *Add First Medication*, rest day with next dose, all-done banner). Take / Skip
  / Undo buttons, swipe right to take (`expo-haptics`), swipe left for a
  skip-reason sheet, **Take all** for the active block and a 5 s undo snackbar.
  Changes are optimistic and roll back with a banner if the write fails; taking
  a dose decrements stock in the same transaction. The Today tab badge now
  shows doses still pending today. *(COR-74)*
- **[mobile]** `lib/today` (`today-view-model.ts`, `today-store.ts`) and
  `hooks/useTodaySchedule.ts`; `tests/today-schedule.spec.ts` (37 tests,
  160 → 197; `lib/today` joins the 100 % coverage gate). *(COR-74)*
- **[mobile]** Dependencies `react-native-gesture-handler ~2.32.0` (root
  `GestureHandlerRootView`) and `expo-haptics ~57.0.3`. *(COR-74)*
- **[mobile]** `repository.logDose(…, note?, loggedAt?)` takes an optional
  `HH:mm` time (defaults to now). *(COR-74)*
- **[mobile]** Bottom tabs **Today**, **Regimen**, **Insights**, **Cabinet** (lucide icons,
  `cadenceTokens` colours). Today, Insights and Cabinet are placeholders for
  COR-74, COR-80 and COR-78. The Today tab's `tabBarBadge` is wired to a count
  that has no source yet, so no badge shows until COR-74. *(COR-73)*
- **[mobile]** Shared tab header: the date in the device locale (e.g.
  "Fri, Oct 16"), a static **"Local only"** sync pill (cloud sync,
  COR-84, doesn't exist yet) and a **"+ Add"** action that opens the add
  medication modal. *(COR-73)*
- **[mobile]** `lib/navigation` (tab set, `toTabBadge`, `formatHeaderDate`,
  `themeTabHref`) with `tests/navigation.spec.ts`; 145 → 160 tests. *(COR-73)*
- **[mobile]** `Medication.appearance` — the pill shape and colours chosen in the
  wizard are now **saved**. They live inside the encrypted medication payload, so
  no schema migration is needed; medications saved before this load with no
  appearance, and invalid stored values are dropped on read (`isPillAppearance`).
  Editing a medication now shows its saved look. *(COR-75 follow-up, PR #8)*
- **[mobile]** ESLint: `eslint@^9` and `eslint-config-expo@~57.0.2` as dev
  dependencies plus a flat `eslint.config.js`; `npm run lint` now exits 0 on a
  clean tree and non-zero on errors. *(PR #8; covers COR-92)*
- **[mobile]** Wizard accepts `.5` and comma decimals (`1,5`, `0,25`, `,5`) for
  doses and stock. A comma only counts as a decimal mark with 1–2 digits after
  it, so `1,000` is rejected rather than misread as 1. *(PR #8)*
- **[mobile]** Tests: wizard suite 19 → 24 specs; mapper and repository
  round-trips for appearance, including an assertion that the look never appears
  in a plaintext column. Total: 145 tests, coverage on `lib/wizard` stays 100 %.
  *(PR #8)*

### Changed
- **[mobile]** Tab header follows the agreed COR-73 design: the locale date is
  the main header text with the **"Local only"** pill beside it; **"+ Add"**
  stays on the right. The tab name is no longer shown in the header (it stays
  in the tab bar). *(COR-73 follow-up)*
- **[mobile]** Tab icons: Today `CalendarDays`, Insights `TrendingUp` (Regimen
  `Pill` and Cabinet `Package` unchanged). *(COR-73 follow-up)*
- **[mobile]** The **Theme** screen is a tab again in development builds only
  (`href: themeTabHref(__DEV__)`); production builds still hide it and redirect
  `/two` to Today. *(COR-73 follow-up)*
- **[mobile]** Regimen empty state now reads "No medications yet. Tap + Add to
  create one." *(COR-73 follow-up)*
- **[mobile]** The medication list moved from the **Medications** tab
  (`app/(tabs)/medications.tsx`) to the **Regimen** tab (`app/(tabs)/regimen.tsx`,
  route `/regimen`), unchanged. `/` now redirects to `/today`. *(COR-73)*
- **[mobile]** The scaffold **Theme** screen (`/two`) only renders in
  development builds. *(COR-73)*
- **[mobile]** `PillShape` / `PillAppearance` moved from `lib/wizard` into
  `lib/domain/medication-data.ts` (re-exported from the wizard module, so
  existing imports still work). *(PR #8)*
- **[mobile]** Any unusable dose now shows one message: *"Dose must be a number
  greater than 0, e.g. 1 or 0.5."* *(PR #8)*

### Removed
- **[mobile]** The floating "+ Add medication" button on Regimen; adding is
  done from the header's "+ Add" on every tab. *(COR-73 follow-up)*

### Fixed
- **[mobile]** Editing a medication no longer overwrites stock changed by dose
  logging while the editor was open: the edit screen saves with
  `inventoryBaseline` and the repository applies only the user's stock change
  on top of the latest stored value. *(COR-95, `9e2d6db`)*
- **[mobile]** Undoing a taken dose (or changing it to skipped / pending)
  refunds the units that were actually deducted, stored as `unitsTaken` in the
  encrypted dose-log payload, instead of the slot's current dose. Older logs
  fall back to the slot's current dose, or 1 unit. *(COR-96, `b5aefbd`)*
- **[mobile]** Restored `assets/fonts/SpaceMono-Regular.ttf` (Space Mono, OFL)
  so `useFonts` in `app/_layout.tsx` resolves and native / web exports bundle
  again; Metro registers `.wasm` assets for `expo-sqlite` on web export.
  *(COR-90, PR #14)*
- **[mobile]** `npx tsc --noEmit` failed once Expo had generated typed routes
  (`.expo/types/router.d.ts`): `ExternalLink`'s `href` is now typed as Expo
  Router's `ExternalPathString` instead of `string`. *(COR-73 follow-up)*
- **[mobile]** The wizard's "Pill look" step used to be discarded on save, and
  editing reset it to the default. *(PR #8)*
- **[mobile]** `npm run lint` failed with *Cannot find module 'eslint'*. Also
  fixed the three template-file errors the first real run exposed (two unescaped
  apostrophes; an intentional hydration `setState` in `useClientOnlyValue.web.ts`
  is now annotated). *(PR #8)*

### Documentation
- Added `README.md` (repo overview) and this `CHANGELOG.md`; the original README
  was deleted in the first scaffold commit and nothing replaced it.
- Added `mobile/docs/`: [`README.md`](mobile/docs/README.md) (index),
  `architecture.md`, `development.md`, `roadmap.md` (milestones, Linear status,
  16 known gaps), `schedule-engine.md`, `medication-wizard.md`; extended
  `storage.md` with the migration procedure and a table of verified behaviours;
  marked `cor-71-plan.md` as historical (the as-built layout differs).
- Refreshed `mobile/README.md`, which still described the COR-70 scaffold.
- Added scope notices to `docs/migrations.md` and `docs/notification-runtime.md`
  (they describe the web prototype; `docs/storage.md` already had one).
- Documented, by running the repository code, behaviours that are easy to trip
  over — notably that dose logs outlive their slot and medication (the undo
  drift documented at the time is fixed by COR-96). See
  [`roadmap.md`](mobile/docs/roadmap.md#known-gaps-and-sharp-edges).

---

## Pre-release history

Everything below landed before the first tag and is included in
[1.0.0-alpha.1].

### COR-75 — Add / edit medication wizard · 2026-10-16 · PR #7 (`d3a3f6d`)
- **[mobile] Added** a four-step wizard (basic info → pill look → schedule →
  inventory) for creating and editing medications, with a live SVG pill preview
  (round / capsule / oval, 12-colour palette), native date and time pickers,
  per-step validation, and a **Medications** tab with a list and "Add medication".
  Add / edit are modal routes (`app/medication/new.tsx`, `[id].tsx`).
- **[mobile] Added** `lib/wizard/medication-form.ts`: pure form state,
  validation and form ⇄ `Medication` mapping. IDs are injected UUIDs and never
  derived from the drug name; errors carry field names only (no PHI).
- **[mobile] Changed** the vitest coverage gate (100 %) to include `lib/wizard`.
- **[mobile] Added** dependency `@react-native-community/datetimepicker` (native
  code — needs a development build) and an `npm run lint` script.
- **[mobile] Fixed** (within the PR) inventory validation to allow fractional and
  over-capacity stock, which `logDose` and refills produce, and a numeric weekday
  sort.
- *Known at merge:* the pill look was not persisted; `lint` could not run (both
  fixed in PR #8, above); never run on a device (COR-91).

### COR-72 — Schedule, streak and supply engine · 2026-10-16 · PR #3 (`460660d`)
- **[mobile] Added** `lib/schedule/`: local-calendar date keys (serial civil-day
  arithmetic, exact across 23 h / 25 h DST days and leap days), frequency rules
  (`daily`, `specific_days`, `interval`, exhaustive switch), scheduled-dose
  expansion with effective status, adherence analytics with streaks, and a
  supply estimator.
- **[mobile] Added** Vitest 3 with a **100 % coverage gate** on `lib/schedule`,
  characterization tests pinning the web module's outputs, a parity matrix against
  it, and `npm run test:tz` (UTC, America/Chicago, America/New_York,
  Pacific/Auckland, Asia/Kolkata, Pacific/Honolulu). `npm test` now also runs the
  vitest suite.
- **[mobile] Changed** (deliberately, from the web version): supply is a forward
  simulation of the real schedule instead of a flat average; invalid dates return
  `false` / throw `RangeError` instead of leaking `NaN`; an unknown frequency
  throws. Documented in [`schedule-engine.md`](mobile/docs/schedule-engine.md).
- **[mobile] Fixed** during review: a today with no scheduled doses reset the
  streak to 0 (web behaviour) — it now keeps the running streak; streaks were
  capped at 46 days — the scan now starts at the earliest valid `startDate`
  (bounded at 3660 days); an inverted earliest-start comparison picked the *later*
  date.
- **[mobile] Documented** that a past day with only skipped doses resets the
  streak, matching the web app.

### COR-71 — Encrypted local storage · 2026-10-15 · PR #1 (`2a2dbdf`)
- **[mobile] Added** the storage layer in `lib/storage/`: a repository over
  `expo-sqlite` using a **hybrid column model** — structural fields stay in
  indexed plaintext columns, PHI is sealed with AES-256-GCM into a per-row
  `enc_payload`. The key lives in the OS keystore (`expo-secure-store`).
- **[mobile] Added** hexagonal ports (`SqlDriver`, `CipherPort`, `SecureKeyStore`)
  so the whole core runs under Node in tests; only three files import `expo-*`.
- **[mobile] Security** — a sealed **canary** proves the stored key matches the
  database; if encrypted rows exist but the key is missing or wrong the repository
  throws `VaultKeyMissingError` instead of silently minting a new key
  (`deleteVault()` is the explicit recovery); tampering raises a sanitized
  `VaultIntegrityError`; a single-writer gate serialises read-modify-write
  inventory updates; demo seed data uses anonymous IDs (`seed-med-N`).
- **[mobile] Added** tests for vault key lifecycle, migrations, seed hygiene and
  concurrency, and the storage test runner behind `npm test`.
- **[mobile] Documentation** — `mobile/docs/storage.md` and
  `cor-71-plan.md`.
- *Known at close:* the `< 15 ms` write-latency criterion was measured only under
  Node, not on a device — tracked as COR-88.

### Documentation honesty fixes · 2026-10-15/16
- **Documentation** — `docs/storage.md` re-scoped to the web prototype it
  actually describes (`d09463f`, committed directly to `main` after PR #1).
- **Documentation** — removed the "CI" label from the mobile benchmark: the repo
  has never had CI, so no CI value could exist; figures are now marked as local
  developer-machine runs, not CI or device (`6f68356`, PR #4 / `5c99fb8`).

### COR-70 — Mobile scaffold · 2026-10-14
- **[mobile] Added** the Expo SDK 57 project (`mobile/`): Expo Router,
  NativeWind v4, Lucide icons, and the `cadence.*` design tokens
  (`constants/theme.ts`, `tailwind.config.js`). (A binary test asset added and
  then removed in the same series.)

### Web prototype · 2026-10-13 → 2026-10-14
- **[web] Added** the Next.js + Tailwind + TypeScript scaffold with the main
  medication tracking UI (initial commits, 2026-10-13).
- **[web] Added** Firestore sync for medications and dose logs, security rules
  and a cloud-sync status component (2026-10-13).
- **[web] Added** a browser notification engine (`lib/notifications.ts`) with
  Take Dose / Snooze quick actions, and encrypted browser storage with its own
  migration runner (`lib/storage/`) and docs (2026-10-14).
- **[web] Added** per-slot reminder lead times with a global fallback, nullable
  lead times in the storage schema, a test runner and reset utility (2026-10-14).
- **[web] Changed** slot reminder toggling into its own service with a
  serialization queue to prevent persistence races, and added a global 404 page
  (2026-10-14).
- The web prototype is being replaced by the mobile app; it is no longer
  extended.

[Unreleased]: https://github.com/Brian125bot/medcad/compare/v1.0.0-alpha.1...HEAD
[1.0.0-alpha.1]: https://github.com/Brian125bot/medcad/releases/tag/v1.0.0-alpha.1
