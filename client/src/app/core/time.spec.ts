import { hourTicks, positionInRange, toMinutes } from './time';

const WORKDAY = { start: 8 * 60, end: 16 * 60 };

describe('time', () => {
  it('converts a time of day to minutes', () => {
    expect(toMinutes('10:30')).toBe(630);
  });

  it('positions a span inside the range as percentages and clamps it to the range', () => {
    expect(positionInRange('08:00', '10:00', WORKDAY)).toEqual({ left: 0, width: 25 });
    expect(positionInRange('12:00', '16:00', WORKDAY)).toEqual({ left: 50, width: 50 });
    expect(positionInRange('07:00', '09:00', WORKDAY)).toEqual({ left: 0, width: 12.5 });
  });

  it('creates a label for every full hour', () => {
    expect(hourTicks({ start: 480, end: 600 })).toEqual([
      { label: '08:00', left: 0 },
      { label: '09:00', left: 50 },
      { label: '10:00', left: 100 },
    ]);
  });
});