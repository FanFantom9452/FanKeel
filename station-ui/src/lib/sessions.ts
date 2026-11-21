// station-ui/src/lib/sessions.ts — session 列的小函式：最後動靜、花費、要你做什麼、路線的站與 token 縮寫。
// 原是 F3 Sessions 頁的純函式（assets/station/sessions-page.js 搬來）；那頁拿掉後（todo station-ui-19）只留工作頁、回顧、花費與 session 分頁 import 的。

type Day = { day: string | null; usd: number | null; tokens?: number | Record<string, number | null> | null };
export type Sess = {
  id: string; root?: string; task?: string | null; project?: string; pkey?: string; state?: string; stage?: string | null;
  route?: string[] | null; started?: string | number | null; updated?: string | number | null; gateAt?: number | null;
  usd?: number; agentUsd?: number; agents?: number; requests?: number; clock?: number | null; waited?: number | null;
  backtracks?: number | null; hasDetail?: boolean; account?: string | null; unpriced?: string[];
  stages?: { stage: string; usd: number | null }[]; days?: Day[] | null;
};
type Need = 'run' | 'wait' | 'stop' | 'land' | 'done';

export const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
export const NEED_WORD: Record<Need, string> = { run: '在跑', wait: '等你回答', stop: '停了沒收', land: '走到 land', done: '已結束，沒走完' };

const toMs = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n: number) => (Number.isFinite(n) ? n : 0);
export const lastOf = (s: Sess) => Math.max(fin(toMs(s.updated)), fin(toMs(s.started)));
export const startOf = (s: Sess) => fin(toMs(s.started));
export const costOf = (s: Sess) => (s.usd || 0) + (s.agentUsd || 0);
const landed = (s: Sess) => (s.route || []).length > 0 && s.stage === 'land';
// 停了沒收先看：登記還開著卻沒有 Claude Code，關卡也沒人回得了。
export function needOf(s: Sess): Need {
  if (s.state === 'stale') return 'stop';
  if (s.gateAt && s.state !== 'down') return 'wait';
  if (s.state === 'live') return 'run';
  return landed(s) ? 'land' : 'done';
}

/** token 數縮成 k、M：1.2M、35k、900（session 分頁的 token 格）。 */
export const tok = (n: number): string | null => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n));
