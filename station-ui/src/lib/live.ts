// station-ui/src/lib/live.ts — 進行中頁（F2，mockup-F2.html）的純函式：時間字、route 站點、
// 未命名折疊、帳號篩選、清除被拒的原因。舊頁 assets/station/live-page.js 的同一套規則；時長字在 format.ts。
import type { Session } from '@/lib/model.js';
export type Sub = { id: string; agentType: string | null; description: string; model: string | null; ranModel: string | null; effort: string | null; startedAt: number };
export type Inflight = { stage: string; at: number | null; agentId: string | null };
export type WaitFor = { session: string; task: string; why: string; since: string | number };
export type LiveSession = Session & {
  route?: string[]; started?: string | number | null; model?: string | null; effort?: string | null;
  usd?: number; agentUsd?: number; accountId?: string | null; bridge?: boolean; unknown?: boolean;
  inflight?: Inflight | null; subagents?: Sub[]; waitFor?: WaitFor | null; waitedBy?: number;
};
export type Place = 'done' | 'cur' | 'gate' | 'todo';
export type Entry<T> = { row: T } | { fold: T[] };
// 還在用 live.ts 的 dur 的頁面（Now.tsx）切到 '@/lib/format' 之前，這行讓它照常編譯。
export { dur } from '@/lib/format';
const two = (n: number) => String(n).padStart(2, '0');
export const ms = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
export const lastOf = (s: LiveSession): number => Math.max(...[ms(s.updated), ms(s.started)].map((t) => (Number.isFinite(t) ? t : 0)));
export const clock = (t: number) => { const d = new Date(t); return two(d.getHours()) + ':' + two(d.getMinutes()); };
const day = (t: number) => { const d = new Date(t); return two(d.getMonth() + 1) + '-' + two(d.getDate()); };
export const stamp = (t: number, now: number) => (now - t < 864e5 ? clock(t) : day(t) + ' ' + clock(t));
export const usdText = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 每一站走完、目前（或停在關卡）、還沒到；stage 不在 route 上就 null（畫「初始化中」）。 */
export function places(route: string[] | undefined, stage: string | null | undefined, gate: boolean): Place[] | null {
  const r = route || [];
  const at = stage ? r.indexOf(stage) : -1;
  if (!r.length || at < 0) return null;
  return r.map((_, i) => (i < at ? 'done' : i > at ? 'todo' : gate ? 'gate' : 'cur'));
}
export function costOf(s: LiveSession): { all: number; main: number; agents: number } | null {
  if (typeof s.usd !== 'number') return null;
  const agents = typeof s.agentUsd === 'number' ? s.agentUsd : 0;
  return { all: s.usd + agents, main: s.usd, agents };
}
/** 有名字的照 by 排；沒名字的只有一個就是一列，兩個以上收成一列。 */
export function entries<T extends { task?: string | null }>(list: T[], by: (a: T, b: T) => number): Entry<T>[] {
  const out: Entry<T>[] = list.filter((r) => r.task).sort(by).map((row) => ({ row }));
  const un = list.filter((r) => !r.task).sort(by);
  if (un.length === 1) out.push({ row: un[0] });
  if (un.length > 1) out.push({ fold: un });
  return out;
}
export const idOf = (x: { accountId?: string | null }) =>
  x.accountId === undefined ? 'none' : x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown';
export function accounts(rows: { accountId?: string | null }[]): { id: string; n: number }[] {
  const n = new Map<string, number>();
  for (const r of rows) {
    const id = idOf(r);
    if (id !== 'none') n.set(id, (n.get(id) || 0) + 1);
  }
  return [...n].map(([id, k]) => ({ id, n: k }))
    .sort((a, b) => Number(a.id === 'unknown') - Number(b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1));
}
export const PER = 100;
export function pageOf(total: number, page: number) {
  const pages = Math.max(1, Math.ceil(total / PER));
  const p = Math.min(Math.max(1, page), pages);
  return { p, pages, from: (p - 1) * PER, to: Math.min(total, p * PER) };
}
/** postForm 被拒時的 why 是回應第一行；/clear 回 JSON 時取它的 why。 */
export function whyOf(text: string): string {
  try {
    const v = JSON.parse(text);
    if (v && typeof v.why === 'string') return v.why;
  } catch {
    /* plain text */
  }
  return text;
}
