/** COR-80 Insights view model. */
import { describe, expect, it } from 'vitest';
import type { DoseLogEntry, DoseLogMap, DoseStatus, Medication } from '../lib/domain/medication-data';
import {
  buildCalendarMonth,
  buildDayDetail,
  buildInsightsSummary,
  getDayStatus,
  REMOVED_MEDICATION_NAME,
} from '../lib/insights/insights-view-model';

const med = (over: Partial<Medication> = {}): Medication =>
  ({
    id: 'm1',
    name: 'Alpha',
    strength: '5 mg',
    form: 'Tablet',
    instructions: '',
    active: true,
    startDate: '2026-10-01',
    frequency: 'daily',
    timeSlots: [{ id: 's1', time: '08:00', label: 'Morning', doseUnits: 1 }],
    inventory: { currentUnits: 30 },
    ...over,
  }) as Medication;

const log = (dateKey: string, status: DoseStatus, over: Partial<DoseLogEntry> = {}): DoseLogEntry => {
  const medicationId = over.medicationId ?? 'm1';
  const slotId = over.slotId ?? 's1';
  return { key: `${dateKey}_${medicationId}_${slotId}`, dateKey, medicationId, slotId, status, loggedAt: '08:05', ...over };
};
const logMap = (...entries: DoseLogEntry[]): DoseLogMap => Object.fromEntries(entries.map((e) => [e.key, e]));
const snapshot = { time: '21:00', label: 'Bedtime' as const, doseUnits: 1 };

const todayKey = '2026-10-10';

describe('buildInsightsSummary', () => {
  it('reports rates, streak and time of day, leaving empty buckets null', () => {
    const logs = logMap(log('2026-10-08', 'taken'), log('2026-10-09', 'taken'));
    const summary = buildInsightsSummary({ medications: [med()], logs, todayKey });
    expect(summary.sevenDay).toEqual({ pct: 33, taken: 2, total: 6 });
    expect(summary.thirtyDay).toEqual({ pct: 22, taken: 2, total: 9 });
    expect(summary.currentStreakDays).toBe(2);
    expect(summary.bestStreakDays).toBe(2);
    expect(summary.byTimeOfDay.map((r) => [r.block, r.pct])).toEqual([
      ['Morning', 22],
      ['Midday', null],
      ['Evening', null],
      ['Bedtime', null],
    ]);
  });

  it('counts a dose logged today', () => {
    const logs = logMap(log(todayKey, 'taken'));
    const summary = buildInsightsSummary({ medications: [med({ startDate: todayKey })], logs, todayKey });
    expect(summary.sevenDay).toEqual({ pct: 100, taken: 1, total: 1 });
  });

  it('reports null, not 100%, with no doses', () => {
    const summary = buildInsightsSummary({ medications: [], logs: {}, todayKey });
    expect(summary.sevenDay.pct).toBeNull();
    expect(summary.thirtyDay.pct).toBeNull();
  });
});

describe('getDayStatus', () => {
  it.each([
    [[], 'none'],
    [['taken'], 'complete'],
    [['taken', 'missed'], 'partial'],
    [['skipped', 'pending'], 'missed'],
    [['pending'], 'pending'],
  ] as const)('%j is %s', (statuses, expected) => {
    expect(getDayStatus(statuses.map((status) => ({ status })))).toBe(expected);
  });
});

describe('buildCalendarMonth', () => {
  const input = { medications: [med({ startDate: '2026-09-15' })], logs: logMap(log('2026-10-09', 'taken')), todayKey };

  it('lays out the month Sunday first and marks today and future days', () => {
    const month = buildCalendarMonth(input, '2026-10');
    expect(month.weeks.every((w) => w.length === 7)).toBe(true);
    // 2026-10-01 is a Thursday.
    expect(month.weeks[0].slice(0, 4)).toEqual([null, null, null, null]);
    const days = month.weeks.flat().filter((d) => d !== null);
    expect(days).toHaveLength(31);
    expect(days[8]).toMatchObject({ status: 'complete', taken: 1, total: 1 });
    expect(days[9]).toMatchObject({ isToday: true, status: 'pending' });
    expect(days[10]).toMatchObject({ isFuture: true, status: 'none', total: 0 });
    expect(month.previousMonthKey).toBe('2026-09');
    expect(month.nextMonthKey).toBeNull();
  });

  it('clamps to the months that can hold history', () => {
    expect(buildCalendarMonth(input, '2025-01')).toMatchObject({
      monthKey: '2026-09',
      previousMonthKey: null,
      nextMonthKey: '2026-10',
    });
    expect(buildCalendarMonth(input, '2027-01').monthKey).toBe('2026-10');
  });

  it('ignores invalid dates and crosses a year boundary', () => {
    const month = buildCalendarMonth(
      { medications: [med({ startDate: 'bad' })], logs: logMap(log('2025-12-31', 'taken')), todayKey: '2026-01-02' },
      '2025-12',
    );
    expect(month).toMatchObject({ monthKey: '2025-12', previousMonthKey: null, nextMonthKey: '2026-01' });
  });
});

describe('buildDayDetail', () => {
  const dateKey = '2026-10-09';

  it('lists counted doses, including a removed medication, in time order', () => {
    const logs = logMap(
      log(dateKey, 'skipped', { note: 'Ran out' }),
      log(dateKey, 'taken', { medicationId: 'gone', slotSnapshot: snapshot }),
    );
    const rows = buildDayDetail({ medications: [med()], logs, todayKey }, dateKey);
    expect(rows).toMatchObject([
      { name: 'Alpha', strength: '5 mg', status: 'skipped', note: 'Ran out', counted: true },
      { name: REMOVED_MEDICATION_NAME, strength: '', label: 'Bedtime', status: 'taken', counted: true },
    ]);
  });

  it('shows unlogged past doses as missed', () => {
    expect(buildDayDetail({ medications: [med()], logs: {}, todayKey }, dateKey)).toMatchObject([
      { status: 'missed', loggedAt: null, note: null },
    ]);
  });

  it('still shows logs that analytics does not count', () => {
    const paused = med({ active: false });
    const rows = buildDayDetail(
      {
        medications: [paused],
        logs: logMap(
          log(dateKey, 'taken'),
          log(dateKey, 'taken', { slotId: 'old', slotSnapshot: snapshot }),
          // No snapshot and no slot: nothing to place it under.
          log(dateKey, 'taken', { slotId: 'unknown' }),
          log(dateKey, 'taken', { medicationId: 'gone', slotSnapshot: undefined }),
          log('2026-10-08', 'taken'),
        ),
        todayKey,
      },
      dateKey,
    );
    expect(rows.map((r) => [r.time, r.counted])).toEqual([
      ['08:00', false],
      ['21:00', false],
    ]);
  });

  it('labels an uncounted log of a removed medication', () => {
    const logs = logMap(log('2026-10-11', 'taken', { medicationId: 'gone', slotSnapshot: snapshot }));
    expect(buildDayDetail({ medications: [], logs, todayKey }, '2026-10-11')).toMatchObject([
      { name: REMOVED_MEDICATION_NAME, counted: false },
    ]);
  });
});
