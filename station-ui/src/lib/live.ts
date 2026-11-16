// station-ui/src/lib/live.ts — 進行中頁（F2，mockup-F2.html）的純函式：分組、時間字、route 站點、
// 未命名折疊、帳號篩選、子 agent 摘要、清除被拒的原因。舊頁 assets/station/live-page.js 的同一套規則。
import { isWaiting } from '@/lib/model.js';
import type { Session } from '@/lib/model.js';
export type Sub = { id: string; agentType: string | null; description: string; model: string | null; ranModel: string | null; effort: string | null; startedAt: number };
export type Inflight = { stage: string; at: number | null; agentId: string | null };
export type WaitFor = { session: string; task: string; why: string; since: string | number };
export type LiveSession = Session & {
  route?: string[]; started?: string | number | null; model?: string | null; effort?: string | null;
  usd?: number; agentUsd?: number; accountId?: string | null; bridge?: boolean; unknown?: boolean;
  inflight?: Inflight | null; subagents?: Sub[]; waitFor?: WaitFor | null; waitedBy?: number;
};
export type Unreg = { id: string; name: string; label: string; via: string; cwd: string; busy: boolean; bridge: boolean; started: number | null; accountId: string | null };
export type Kind = 'wait' | 'run' | 'stop';
export type Place = 'done' | 'cur' | 'gate' | 'todo';
export type Entry<T> = { row: T } | { fold: T[] };
export type Agents = { inflight: Inflight | null; subs: Sub[]; summary: string; oldest: number };
type Data = Record<string, unknown> | null;
const MIN = 60e3;
const two = (n: number) => String(n).padStart(2, '0');
export const ms = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
export const lastOf = (s: LiveSession): number => Math.max(...[ms(s.updated), ms(s.started)].map((t) => (Number.isFinite(t) ? t : 0)));
export function groupsOf(sessions: LiveSession[]): Record<Kind, LiveSession[]> {
  const g: Record<Kind, LiveSession[]> = { wait: [], run: [], stop: [] };
  for (const s of sessions) {
    if (isWaiting(s)) g.wait.push(s);
    else if (s.state === 'live') g.run.push(s);
    else if (s.state === 'stale') g.stop.push(s);
  }
  return g;
}
export function dur(t: number): string {
  const m = Math.max(0, Math.floor(t / MIN));
  if (m < 1) return '不到 1 分';
  if (m < 60) return m + ' 分';
  if (m < 1440) return Math.floor(m / 60) + ' 時 ' + (m % 60) + ' 分';
  return Math.floor(m / 1440) + ' 天 ' + Math.floor((m % 1440) / 60) + ' 時';
}
export const clock = (t: number) => { const d = new Date(t); return two(d.getHours()) + ':' + two(d.getMinutes()); };
const day = (t: number) => { const d = new Date(t); return two(d.getMonth() + 1) + '-' + two(d.getDate()); };
export const stamp = (t: number, now: number) => (now - t < 864e5 ? clock(t) : day(t) + ' ' + clock(t));
export function ago(t: number, now: number): string {
  const m = Math.max(0, Math.floor((now - t) / MIN));
  if (m < 2) return '剛剛';
  if (m < 60) return m + ' 分前';
  if (m < 1440) return Math.floor(m / 60) + ' 時前';
  if (m < 10080) return Math.floor(m / 1440) + ' 天前';
  return day(t);
}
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
export const byLast = (a: LiveSession, b: LiveSession) => lastOf(b) - lastOf(a);
export const byGate = (a: LiveSession, b: LiveSession) => ms(a.gateAt) - ms(b.gateAt);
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
export function acctNames(data: Data): Record<string, string> {
  const p = data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined;
  const out: Record<string, string> = {};
  for (const pair of String(p?.machine?.values?.['station.accounts'] || '').split(';')) {
    const i = pair.indexOf('=');
    const k = i > 0 ? pair.slice(0, i).trim().toLowerCase() : '';
    if (/^[0-9a-f]{8}$/.test(k)) out[k] = pair.slice(i + 1).trim();
  }
  return out;
}
export function accounts(rows: { accountId?: string | null }[]): { id: string; n: number }[] {
  const n = new Map<string, number>();
  for (const r of rows) {
    const id = idOf(r);
    if (id !== 'none') n.set(id, (n.get(id) || 0) + 1);
  }
  return [...n].map(([id, k]) => ({ id, n: k }))
    .sort((a, b) => Number(a.id === 'unknown') - Number(b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1));
}
/** 在跑的列底下：還沒交回的 stage agent，加上其餘在跑的 subagent；什麼都沒有就 null。 */
export function agentsOf(s: LiveSession): Agents | null {
  if (s.state !== 'live' || s.unknown) return null;
  const inflight = s.inflight && s.inflight.stage === s.stage ? s.inflight : null;
  const subs = (s.subagents || []).filter((a) => !inflight || a.id !== inflight.agentId);
  if (!inflight && !subs.length) return null;
  const by = new Map<string, number>();
  for (const a of subs) {
    const k = (a.agentType || 'agent').replace(/^[^:]*:/, '');
    by.set(k, (by.get(k) || 0) + 1);
  }
  const top = [...by].sort((a, b) => b[1] - a[1]);
  const parts: string[] = [];
  if (inflight) parts.push('stage agent 1 個');
  if (subs.length) parts.push('subagent ' + subs.length + ' 個：' + top.slice(0, 3).map(([k, n]) => k + ' ' + n).join('、') + (top.length > 3 ? '…' : ''));
  const starts = subs.map((a) => a.startedAt).concat(inflight && inflight.at !== null ? [inflight.at] : []).filter(Number.isFinite);
  return { inflight, subs, summary: parts.join(' · '), oldest: starts.length ? Math.min(...starts) : NaN };
}
export const PER = 100;
export function pageOf(total: number, page: number) {
  const pages = Math.max(1, Math.ceil(total / PER));
  const p = Math.min(Math.max(1, page), pages);
  return { p, pages, from: (p - 1) * PER, to: Math.min(total, p * PER) };
}
const VIA: Record<string, string> = { 'claude-desktop': 'Desktop', cli: 'CLI' };
export function unregOf(data: Data): Unreg[] {
  const list = data && Array.isArray(data.unregistered) ? (data.unregistered as Record<string, unknown>[]) : [];
  return list.map((u) => {
    const cwd = typeof u.cwd === 'string' ? u.cwd : '';
    const name = typeof u.name === 'string' ? u.name : '';
    const ep = typeof u.entrypoint === 'string' ? u.entrypoint : '';
    return {
      id: String(u.id), name, label: name || cwd.split(/[\\/]/).filter(Boolean).pop() || String(u.id), via: VIA[ep] || ep, cwd,
      busy: u.status === 'busy', bridge: Boolean(u.bridge), started: typeof u.started === 'number' ? u.started : null,
      accountId: typeof u.accountId === 'string' ? u.accountId : null,
    };
  }).sort((a, b) => (b.started ?? 0) - (a.started ?? 0));
}
export function interceptsOf(data: Data): { n: number | null; error: string | null } {
  const g = (data && typeof data.gates === 'object' && data.gates ? data.gates : {}) as { todayIntercepts?: unknown; interceptsError?: unknown };
  if (typeof g.interceptsError === 'string' && g.interceptsError) return { n: null, error: g.interceptsError };
  return { n: typeof g.todayIntercepts === 'number' && Number.isFinite(g.todayIntercepts) ? g.todayIntercepts : null, error: null };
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
