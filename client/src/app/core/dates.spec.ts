import { addWeekdays, formatDayShort, todayLocal } from './dates';

describe('dates', () => {
  it('moves forward and backward over weekends', () => {
    expect(addWeekdays('2026-12-04', 1)).toBe('2026-12-07'); // Fri -> Mon
    expect(addWeekdays('2026-12-07', -1)).toBe('2026-12-04'); // Mon -> Fri
    expect(addWeekdays('2026-12-07', 2)).toBe('2026-12-09');
    expect(addWeekdays('2026-12-07', 0)).toBe('2026-12-07');
  });

  it("formats today's date in the local time zone", () => {
    expect(todayLocal(new Date(2026, 10, 30, 12, 0))).toBe('2026-11-30');
  });

  it('formats a short Finnish date', () => {
    expect(formatDayShort('2026-12-07')).toBe('ma 7.12.');
  });
});