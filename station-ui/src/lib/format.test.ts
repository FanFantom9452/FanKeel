import { describe, expect, it } from 'vitest';
import { dur, median, toneOf } from './format';
describe('format', () => {
  it('dur reads elapsed time in minutes, hours and days, rounding down', () => {
    expect([dur(30e3), dur(42 * 60e3), dur(60 * 60e3), dur(90 * 60e3), dur(26 * 3600e3), dur(-5e3)])
      .toEqual(['不到 1 分', '42 分', '1 時 0 分', '1 時 30 分', '1 天 2 時', '不到 1 分']);
    expect(dur(59.9 * 60e3)).toBe('59 分');
  });
  it('median of an empty list is null; odd takes the middle, even the mean of the two', () => {
    expect([median([]), median([3, 1, 2]), median([4, 1]), median([5])]).toEqual([null, 2, 2.5, 5]);
    const xs = [3, 1, 2];
    median(xs);
    expect(xs).toEqual([3, 1, 2]);
  });
  it('toneOf uses the desktop thresholds: under 20 bad, under 50 warn, unknown has no tone', () => {
    expect([toneOf(null), toneOf(0), toneOf(19.9), toneOf(20), toneOf(49), toneOf(50), toneOf(100)])
      .toEqual([undefined, 'bad', 'bad', 'warn', 'warn', 'ok', 'ok']);
  });
});
