# Insights screen (COR-80)

The Insights tab shows how consistently doses are taken and lets you look back
day by day.

| Layer | File | Role |
| --- | --- | --- |
| View model (pure) | `lib/insights/insights-view-model.ts` | Summary, month heatmap and day detail from medications + logs + `todayKey`. No clock, no React. |
| Screen | `app/(tabs)/insights.tsx` | Loads through the shared Today store (`useTodaySchedule`), so a dose logged on Today appears here at once. |
| Components | `components/insights/` | `SummaryCards`, `MonthHeatmap`, `DayDetailSheet`, `AnimatedBar`. |
| Counting | `lib/schedule/analytics.ts` | `createCountedDoseReader` is the one source of "which doses count on a day". |

## What it shows

- **Streak:** current and best, from `computeAdherenceAnalytics`.
- **7 and 30 days:** taken / scheduled. With nothing scheduled the card shows
  "—", not 100 %.
- **Time of day:** Morning, Midday, Evening, Bedtime over the last 30 days.
- **Calendar:** one dot per day. Green = all taken, amber = some taken, red =
  none taken (missed or skipped), hollow = nothing logged yet (today), none =
  nothing scheduled or a future day. Months run from the earliest start date or
  log to the current month.
- **Day sheet:** tap a day to list each dose with its state, due time, taken
  time and any note.

## Rules worth knowing

- The calendar, percentages and streak share one counting function, so they
  cannot disagree. Skipped doses lower the percentage (see
  [schedule-engine.md](schedule-engine.md)).
- Logs for a deleted medication or removed slot are history and are listed;
  a deleted medication shows as "Removed medication".
- Logs analytics ignores (a paused medication, or a slot no longer scheduled
  that day) are still listed in the sheet, marked "not counted in adherence".
- Bars animate on the UI thread with Reanimated. The 60 fps target in the
  ticket has not been measured on a device.

Tests: `tests/insights-view-model.spec.ts` (100 % coverage gate).
