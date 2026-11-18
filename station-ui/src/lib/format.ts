// station-ui/src/lib/format.ts — 各頁共用的時長、中位數與額度色調：dur 從 live.ts、median 從 sessions.ts、toneOf 從 Now.tsx 搬來。
const MIN = 60e3;
/** 經過多久：不到 1 分、N 分、N 時 M 分、N 天 M 時；分鐘無條件捨去，負數當 0。 */
export function dur(t: number): string {
  const m = Math.max(0, Math.floor(t / MIN));
  if (m < 1) return '不到 1 分';
  if (m < 60) return m + ' 分';
  if (m < 1440) return Math.floor(m / 60) + ' 時 ' + (m % 60) + ' 分';
  return Math.floor(m / 1440) + ' 天 ' + Math.floor((m % 1440) / 60) + ' 時';
}
/** 中位數；空陣列是 null，不改動傳進來的陣列。 */
export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const v = [...xs].sort((a, b) => a - b), m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
/** 額度剩多少 % 的色調（桌面門檻，使用者選的）：讀不到沒有色調，不到 20 bad，不到 50 warn，其餘 ok。 */
export function toneOf(left: number | null): 'ok' | 'warn' | 'bad' | undefined {
  if (left === null) return undefined;
  return left < 20 ? 'bad' : left < 50 ? 'warn' : 'ok';
}
