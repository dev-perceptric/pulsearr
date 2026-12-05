import {
  addMonths,
  closePeriod,
  isMonth,
  lastDay,
  monthsBack,
  nextDay,
} from './period';
import { isLocked } from './locked';

describe('PulseClose period', () => {
  it('reads months', () => {
    expect(isMonth('2026-11')).toBe(true);
    expect(isMonth('2026-13')).toBe(false);
    expect(isMonth('2026-1')).toBe(false);
    expect(isMonth(202611)).toBe(false);
  });

  it('finds the last day of a month, leap years included', () => {
    expect(lastDay('2026-11')).toBe('2026-11-30');
    expect(lastDay('2026-12')).toBe('2026-12-31');
    expect(lastDay('2028-02')).toBe('2028-02-29');
    expect(lastDay('2026-02')).toBe('2026-02-28');
  });

  it('moves months and days across the year', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-05', -17)).toBe('2024-12');
    expect(nextDay('2026-12-31')).toBe('2027-01-01');
    expect(nextDay('2028-02-28')).toBe('2028-02-29');
  });

  it('lists months newest first', () => {
    expect(monthsBack('2026-02', 4)).toEqual([
      '2026-02',
      '2026-01',
      '2025-12',
      '2025-11',
    ]);
  });

  it('starts the close the day after the last lock, when that is before the month', () => {
    expect(closePeriod('2026-11', null)).toEqual({
      start: '2026-11-01',
      end: '2026-11-30',
    });
    expect(closePeriod('2026-11', '2026-10-31')).toEqual({
      start: '2026-11-01',
      end: '2026-11-30',
    });
    expect(closePeriod('2026-11', '2026-08-31')).toEqual({
      start: '2026-09-01',
      end: '2026-11-30',
    });
    expect(closePeriod('2026-11', '2026-11-15').start).toBe('2026-11-01');
  });

  it('tells which days are locked', () => {
    expect(isLocked('2026-10-31', '2026-10-31')).toBe(true);
    expect(isLocked('2026-11-01', '2026-10-31')).toBe(false);
    expect(isLocked(new Date('2026-10-01T00:00:00Z'), '2026-10-31')).toBe(true);
    expect(isLocked('2026-10-01', null)).toBe(false);
    expect(isLocked(null, '2026-10-31')).toBe(false);
  });
});
