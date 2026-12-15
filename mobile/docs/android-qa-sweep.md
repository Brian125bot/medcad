# Android QA sweep (COR-88, COR-97, COR-79, COR-91, COR-80)

One install, one pass over a physical Android phone. This page is the order of
work. The detail lives in the run sheets it links to; it does not repeat them.
iOS needs an Apple Developer account and is **not covered**, so every issue
below stays open for iOS even if Android passes.

Emulators do not count for COR-88 or COR-97.

## 0. Before you build

1. **Google OAuth Android client** (COR-79). In Google Cloud Console create an
   Android client for package `com.cadencerx.mobile` with the SHA-1 of the key
   that signs your build. For `expo run:android` that is the debug keystore:

   ```bash
   keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android | grep SHA1
   ```

   Add your Google account as a test user (consent screen in Testing mode).
   Full setup: [calendar-sync.md](calendar-sync.md#owner-setup-google-cloud).
2. Phone: USB debugging on, `adb devices` shows `device`, Battery Saver off,
   plugged in. Use a phone with nothing you care about on it.
3. From `mobile/`: `npm ci`.

## 1. Two builds

The `< 15 ms` write claim is only quotable from a **release** build, so the
sweep needs two installs. Do everything except the quotable benchmark on the
debug build.

```bash
# Build A: debug. Used for sections 2 to 6.
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=<your client id> npx expo run:android --device

# Build B: release with the benchmark flag. Used for section 7 only.
EXPO_PUBLIC_COR88_BENCHMARK=1 EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=<your client id> \
  npx expo run:android --device --variant release
```

Installing B over A keeps the app vault. If you want a clean start for any
step, uninstall first. Do not commit either variable.

## 2. Spot check: Today and the wizard (COR-91, COR-75)

Do this first; it seeds the medications the later sections need.

- Run steps 1 to 5 of [cor-91-device-run-package.md](cor-91-device-run-package.md#2-the-script)
  with its fake `ZZQX*` medications (add, edit, force-quit and relaunch, wheels
  and keyboard, log grep).
- On **Today**: take, skip and undo a dose; swipe left for the skip sheet;
  the progress ring and streak update; the tab badge matches the pending count.

## 3. COR-97 reminder engine

Run the Android lines of the [device checklist](notifications.md#device-acceptance-checklist),
plus the four extras listed on COR-97:

- Permission revoke cancels already-scheduled `cx.dose.*`.
- Foreground silent and vibrate-only profiles still show a banner.
- Sentinel and window-end reminders show no Take / Snooze / Skip.
- COR-77 actions: backgrounded, and force-stopped (`adb shell am force-stop com.cadencerx.mobile`).

Android-only items that need a command:

```bash
# Doze: schedule a reminder two minutes out, then
adb shell dumpsys deviceidle force-idle
# Record the delay with Alarms & reminders granted and again with it denied (Android 14+).
adb shell cmd appops get com.cadencerx.mobile SCHEDULE_EXACT_ALARM
```

Skip the lines marked iPhone or iOS.

## 4. COR-79 and COR-101: Google sign-in and sync

Checklist: [calendar-sync.md](calendar-sync.md#device-verification-checklist-owner).
Check these first, because they are what the recent fixes changed:

- **Connect** opens the Google consent sheet and returns to the app with
  *connected*. A failure here is a regression of the PKCE fix (#35).
- On a build without the client id, **Connect** shows a message instead of
  doing nothing (#35, #36).
- Reconnect after **Disconnect**, and after revoking access in your Google
  account, both work (the open question from GitHub #34).

Then the remaining list: calendar created, 09:00 events, edit, pause and delete
(including in airplane mode), names switch, bulk sync progress with five or more
medications, disconnect with Remove and Keep, time-zone change.

## 5. COR-80 Insights (new, never run on a device)

- With a few days of logged, skipped and missed doses, the streak, 7- and
  30-day percentages and time-of-day bars match what Today implies.
- The calendar dots are green, amber, red and hollow as described in
  [insights-screen.md](insights-screen.md). Tap a day: the sheet lists the right doses.
- Previous and next month arrows stop at the first and last month with data.
- A dose logged on Today shows up in Insights without a restart.
- Animation: bars should grow smoothly. For the 60 fps criterion use
  *Developer options → Profile HWUI rendering → On screen as bars*, switch to
  Insights and scroll. Bars below the green line are dropped frames. Note the
  phone model, since this is not meaningful on a very old device.

## 6. COR-88 diagnostics and file scan (debug build)

Run **Run Storage Diagnostics** and the key-loss recovery block, and the
optional `adb run-as` grep for `ZZQXFAKEMED`. See
[cor-88-device-run-package.md](cor-88-device-run-package.md#3-built-in-file-level-scan-benchmark-database).

## 7. COR-88 benchmark (release build B)

Follow [cor-88-device-run-package.md](cor-88-device-run-package.md#2-protocol-per-platform-per-build-mode):
three cold launches, copy the benchmark and diagnostics reports each time, and
confirm the header says `Physical device: yes` and
`release (quotable; enabled by EXPO_PUBLIC_COR88_BENCHMARK)`. The verdict on
`< 15 ms` is the single-write p95 of the worst release run.

## Recording results and defects

- One Linear comment per issue (COR-88, COR-97, COR-79 / COR-101, COR-91,
  COR-80) with phone model, Android version, build (debug or release) and
  commit SHA. Use the template in
  [cor-91-device-run-package.md](cor-91-device-run-package.md#4-linear).
  Attach screenshots or a short screen recording.
- Each defect is its own Linear issue in the CadenceRx Mobile v1.0 project:
  - Title: what is wrong, in one line.
  - Body: steps, expected, actual, phone and Android version, build, SHA, and
    the checklist line it failed.
  - Link it to the issue it was found under (for example COR-97).
- Leave the original issue **In Progress** until iOS is also run. Do not close
  any of them on Android evidence alone.
- A failed `< 15 ms` target or a file-scan `failed` is a COR-71 defect, not a
  note on COR-88.
