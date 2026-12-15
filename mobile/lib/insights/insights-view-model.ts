/**
 * COR-80 Insights view model: adherence summary, month heatmap and day detail.
 *
 * Pure functions (no React Native, Expo or storage imports). All counting goes
 * through `lib/schedule`, so the calendar, percentages and streak agree.
 */
import type { DoseLogMap, Medication, TimeOfDayBlock } from '../domain/medication-data';
import {
  addDaysToKey,
  computeAdherenceAnalytics,
  createCountedDoseReader,
  daysInMonth,
  diffDaysBetweenKeys,
  getDayOfWeek,
  isValidDateKey,
  parseDateKey,
  type CountedDose,
} from '../schedule';
import { TIME_OF_DAY_BLOCKS } from '../today/today-view-model';

/**
 * `complete`: every dose taken. `partial`: some taken. `missed`: none taken and
 * at least one missed or skipped. `pending`: nothing logged yet (today).
 * `none`: nothing scheduled, or a future day.
 */
export type DayStatus = 'complete' | 'partial' | 'missed' | 'pending' | 'none';

/** A percentage is `null` when there is nothing to measure (never a fake 100%). */
export interface Rate {
  pct: number | null;
  taken: number;
  total: number;
}

export interface InsightsSummary {
  sevenDay: Rate;
  thirtyDay: Rate;
  currentStreakDays: number;
  bestStreakDays: number;
  byTimeOfDay: (Rate & { block: TimeOfDayBlock })[];
}

export interface CalendarDay {
  dateKey: string;
  dayOfMonth: number;
  status: DayStatus;
  taken: number;
  total: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface CalendarMonth {
  /** `YYYY-MM`. */
  monthKey: string;
  /** Rows of seven, Sunday first; `null` pads outside the month. */
  weeks: (CalendarDay | null)[][];
  previousMonthKey: string | null;
  nextMonthKey: string | null;
}

export interface DayDetailDose {
  key: string;
  time: string;
  label: TimeOfDayBlock;
  name: string;
  strength: string;
  status: CountedDose['status'];
  loggedAt: string | null;
  note: string | null;
  /** `false` for a log analytics ignores (paused medication, or no longer scheduled that day). */
  counted: boolean;
}

export interface InsightsInput {
  medications: Medication[];
  logs: DoseLogMap;
  todayKey: string;
}

export const REMOVED_MEDICATION_NAME = 'Removed medication';

export function buildInsightsSummary({ medications, logs, todayKey }: InsightsInput): InsightsSummary {
  const analytics = computeAdherenceAnalytics(medications, logs, todayKey);
  const { dosesForDate } = createCountedDoseReader(medications, logs, todayKey);
  let taken7 = 0;
  let total7 = 0;
  for (let offset = -6; offset <= 0; offset += 1) {
    for (const dose of dosesForDate(addDaysToKey(todayKey, offset))) {
      // Same window rule as analytics: today's unlogged doses do not count yet.
      if (offset === 0 && dose.status === 'pending') continue;
      total7 += 1;
      if (dose.status === 'taken') taken7 += 1;
    }
  }
  return {
    sevenDay: { pct: total7 > 0 ? analytics.sevenDayAdherencePct : null, taken: taken7, total: total7 },
    thirtyDay: {
      pct: analytics.totalScheduled30d > 0 ? analytics.thirtyDayAdherencePct : null,
      taken: analytics.totalTaken30d,
      total: analytics.totalScheduled30d,
    },
    currentStreakDays: analytics.currentStreakDays,
    bestStreakDays: analytics.bestStreakDays,
    byTimeOfDay: TIME_OF_DAY_BLOCKS.map((block) => {
      const { taken, total, pct } = analytics.byTimeOfDay[block];
      return { block, taken, total, pct: total > 0 ? pct : null };
    }),
  };
}

export function getDayStatus(doses: Pick<CountedDose, 'status'>[]): DayStatus {
  if (doses.length === 0) return 'none';
  const taken = doses.filter((d) => d.status === 'taken').length;
  if (taken === doses.length) return 'complete';
  if (taken > 0) return 'partial';
  return doses.some((d) => d.status !== 'pending') ? 'missed' : 'pending';
}

export function monthKeyOf(dateKey: string): string {
  return dateKey.slice(0, 7);
}

function shiftMonth(monthKey: string, delta: 1 | -1): string {
  const edge = delta === 1 ? addDaysToKey(`${monthKey}-28`, 4) : addDaysToKey(`${monthKey}-01`, -1);
  return monthKeyOf(edge);
}

/** Oldest month with anything to show: the earliest start date or log, else this month. */
function earliestMonthKey({ medications, logs, todayKey }: InsightsInput): string {
  let earliest = todayKey;
  const keys = [...medications.map((m) => m.startDate), ...Object.values(logs).map((l) => l.dateKey)];
  for (const key of keys) {
    if (isValidDateKey(key) && diffDaysBetweenKeys(earliest, key) < 0) earliest = key;
  }
  return monthKeyOf(earliest);
}

/** The heatmap for `monthKey`, clamped to the months that can hold history. */
export function buildCalendarMonth(input: InsightsInput, monthKey: string): CalendarMonth {
  const { medications, logs, todayKey } = input;
  const first = earliestMonthKey(input);
  const last = monthKeyOf(todayKey);
  const shown = monthKey < first ? first : monthKey > last ? last : monthKey;
  const { dosesForDate } = createCountedDoseReader(medications, logs, todayKey);
  const firstDay = parseDateKey(`${shown}-01`);
  const count = daysInMonth(firstDay.getFullYear(), firstDay.getMonth() + 1);

  const cells: (CalendarDay | null)[] = Array.from({ length: getDayOfWeek(`${shown}-01`) }, () => null);
  for (let day = 1; day <= count; day += 1) {
    const dateKey = `${shown}-${String(day).padStart(2, '0')}`;
    const isFuture = diffDaysBetweenKeys(todayKey, dateKey) > 0;
    const doses = isFuture ? [] : dosesForDate(dateKey);
    cells.push({
      dateKey,
      dayOfMonth: day,
      status: getDayStatus(doses),
      taken: doses.filter((d) => d.status === 'taken').length,
      total: doses.length,
      isToday: dateKey === todayKey,
      isFuture,
    });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  return {
    monthKey: shown,
    weeks: Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7)),
    previousMonthKey: shown > first ? shiftMonth(shown, -1) : null,
    nextMonthKey: shown < last ? shiftMonth(shown, 1) : null,
  };
}

/** Every dose on `dateKey`: what analytics counts, plus any other log stored for that day. */
export function buildDayDetail({ medications, logs, todayKey }: InsightsInput, dateKey: string): DayDetailDose[] {
  const medsById = new Map(medications.map((m) => [m.id, m]));
  const { dosesForDate } = createCountedDoseReader(medications, logs, todayKey);
  const toRow = (dose: CountedDose, counted: boolean): DayDetailDose => {
    const med = dose.medicationId === null ? undefined : medsById.get(dose.medicationId);
    return {
      key: dose.key,
      time: dose.time,
      label: dose.label,
      name: med?.name ?? REMOVED_MEDICATION_NAME,
      strength: med?.strength ?? '',
      status: dose.status,
      loggedAt: dose.log?.loggedAt ?? null,
      note: dose.log?.note ?? null,
      counted,
    };
  };

  const counted = dosesForDate(dateKey);
  const seen = new Set(counted.map((d) => d.key));
  const extras = Object.values(logs)
    .filter((log) => log.dateKey === dateKey && !seen.has(log.key))
    .flatMap((log): CountedDose[] => {
      const med = medsById.get(log.medicationId);
      const slot = log.slotSnapshot ?? med?.timeSlots.find((s) => s.id === log.slotId);
      // A pre-COR-93 log whose slot is gone has no time to show it under.
      if (!slot) return [];
      return [
        {
          key: log.key,
          time: slot.time,
          label: slot.label,
          doseUnits: slot.doseUnits,
          log,
          status: log.status,
          medicationId: med ? med.id : null,
        },
      ];
    });

  return [...counted.map((d) => toRow(d, true)), ...extras.map((d) => toRow(d, false))].sort((a, b) =>
    a.time.localeCompare(b.time),
  );
}
