// station-ui/src/lib/outcome.ts — station 對 POST /clear、/clear-stale 的回覆 → 畫面上的話（List.tsx 與 Now.tsx 共用）。
import type { Got } from '@/lib/fetch';

/** station 拒絕的原因（scripts/station.js:1249,1253、lib/clear.js 的 reason）→ 畫在那一列下面的話。 */
export function whyWord(reason: string) {
  if (/running|live/.test(reason)) return '沒清掉：它又在跑了。你按下之後，這個 session 的 Claude Code 又回報了一次，station 不清在跑的 session。打開它看看是誰接手。';
  if (/fresh/.test(reason)) return '沒清掉：它 12 小時內還有動作，station 不清。確定那個 Claude Code 已經關了，再按「仍然清掉」。';
  return '沒清掉：' + reason;
}
const json = (t: string): { why?: unknown; refused?: unknown } | null => {
  try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; }
};
type Outcome = { ok: true } | { ok: false; lost: boolean; why: string };
/** POST /clear：200 {"ok":true}；409 {"ok":false,"why":…}；status 0 是沒送到。 */
export function rowOutcome(got: Got<string>, word = whyWord): Outcome {
  if (got.ok) return { ok: true };
  if (got.status === 0) return { ok: false, lost: true, why: '' };
  const v = json(got.why);
  return { ok: false, lost: false, why: word(typeof v?.why === 'string' ? v.why : got.why) };
}
/** POST /clear-stale：被拒的 "<id>: <reason>" → id → reason；讀不懂時 '*' 代表這個 registry 全部；沒送到是 null。 */
export function staleOutcome(got: Got<string>): Map<string, string> | null {
  if (!got.ok && got.status === 0) return null;
  const v = json(got.ok ? got.data : got.why), out = new Map<string, string>();
  if (!v || !Array.isArray(v.refused)) return got.ok ? out : out.set('*', 'station 回了 ' + got.status);
  for (const line of v.refused) {
    const s = String(line), at = s.indexOf(': ');
    if (at > 0) out.set(s.slice(0, at), s.slice(at + 2));
  }
  return out;
}
