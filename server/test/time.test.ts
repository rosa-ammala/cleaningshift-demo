import { describe, expect, it } from 'vitest';
import { formatHours, rangesOverlap, toMinutes } from '../src/domain/time.js';

describe('time', () => {
  it('converts a time of day to minutes', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('10:30')).toBe(630);
    expect(toMinutes('16:00')).toBe(960);
  });

  it('detects overlapping ranges and treats back-to-back ranges as not overlapping', () => {
    expect(rangesOverlap(600, 720, 690, 780)).toBe(true); // 10:00–12:00 vs 11:30–13:00
    expect(rangesOverlap(600, 720, 630, 660)).toBe(true); // range inside another
    expect(rangesOverlap(600, 720, 720, 780)).toBe(false); // 10:00–12:00 vs 12:00–13:00
    expect(rangesOverlap(720, 780, 600, 720)).toBe(false); // same, reversed
  });

  it('formats minutes as hours with a Finnish decimal comma', () => {
    expect(formatHours(330)).toBe('5,5 h');
    expect(formatHours(420)).toBe('7 h');
  });
});