import { describe, expect, it } from 'vitest';
import { addDays, isWeekend, todayInHelsinki, weekdayOnOrAfter, weekdaysAfter } from '../src/domain/dates.js';

describe('dates', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('detects weekends', () => {
    expect(isWeekend('2026-12-12')).toBe(true); // Saturday
    expect(isWeekend('2026-12-13')).toBe(true); // Sunday
    expect(isWeekend('2026-12-14')).toBe(false); // Monday
  });

  it('moves a weekend date to the next Monday and keeps weekdays as is', () => {
    expect(weekdayOnOrAfter('2026-12-12')).toBe('2026-12-14');
    expect(weekdayOnOrAfter('2026-12-09')).toBe('2026-12-09');
  });

  it('lists the next weekdays, skipping the weekend', () => {
    // 2026-12-10 is a Thursday
    expect(weekdaysAfter('2026-12-10', 3)).toEqual(['2026-12-11', '2026-12-14', '2026-12-15']);
  });

  it('returns the date in Helsinki even when UTC is still on the previous day', () => {
    // 23:30 UTC = 01:30 in Helsinki (UTC+2) on the next day
    expect(todayInHelsinki(new Date('2026-11-29T23:30:00Z'))).toBe('2026-11-30');
  });
});