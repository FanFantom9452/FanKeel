// station-ui/src/lib/sessions.ts — F3 Sessions 頁（mockup-F3.html）的純函式：期間格、篩選、排序、分頁與比較表。
// 從 assets/station/sessions-page.js 的 view／itemsOf／compareHtml 搬來；tokensOf 改成把 days[].tokens 的計數物件
// 逐欄加總：舊頁把物件當數字加，token 一直是「—」（.fankeel/build/task-20261116T163417/mockups.md）。
import { dayOf } from '@/lib/model.js';

export type Day = { day: string | null; usd: number | null; tokens?: number | Record<string, number | null> | null };
export type Sess = {
  id: string; task?: string | null; project?: string; pkey?: string; state?: string; stage?: string | null;
  route?: string[] | null; started?: string | number | null; updated?: string | number | null; gateAt?: number | null;
  usd?: number; agentUsd?: number; agents?: number; requests?: number; clock?: number | null; waited?: number | null;
  backtracks?: number | null; hasDetail?: boolean; account?: string | null; unpriced?: string[];
  stages?: { stage: string; usd: number | null }[]; days?: Day[] | null;
};
export type Account = { key: string; pp7?: number | null; pp5?: number | null };
export type Period = '1' | '7' | '30' | '';
export type SortKey = 'last' | 'usd' | 'ck';
export type Query = { d: Period; p: string; g: string; c: string; sort: SortKey; dir: 1 | -1; pg: number };
export type PeriodSum = { d: Period; n: number; landed: number; mid: number; usd: number | null; unpriced: boolean };
export type Item = { v: string; label: string; n: number };
export type Cell = { text: string | null; top: boolean; more: string | null };
export type Line =
  | { label: string; key: boolean; kind: 'none' }
  | { label: string; key: boolean; kind: 'same'; text: string | null; n: number }
  | { label: string; key: boolean; kind: 'each'; cells: Cell[] };
export type StageRow = { stage: string; cells: ({ usd: string; pct: number; top: boolean } | null)[] };

export const PER = 10;
export const PERIODS: Period[] = ['1', '7', '30', ''];
export const PLABEL: Record<Period, string> = { '1': '今天', '7': '近 7 天', '30': '近 30 天', '': '全部時間' };
export const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
export const SORTS: Record<SortKey, [string, string, string]> = {
  usd: ['依花費排', '高的在前', '低的在前'], last: ['依最後動靜排', '新的在前', '舊的在前'], ck: ['依用時排', '長的在前', '短的在前'],
};
export const FRESH: Query = { d: '30', p: '', g: '', c: '', sort: 'last', dir: -1, pg: 0 };
export const QUOTA_TITLE = '估算：API 價格 ÷ 這個帳號每 1% 額度的美元';

const toMs = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n: number) => (Number.isFinite(n) ? n : 0);
export const lastOf = (s: Sess) => Math.max(fin(toMs(s.updated)), fin(toMs(s.started)));
export const startOf = (s: Sess) => fin(toMs(s.started));
export const costOf = (s: Sess) => (s.usd || 0) + (s.agentUsd || 0);
// A route with no stage yet is midway, not 'init', as the old page's stageOf had it (assets/station/sessions-page.js:131).
const stageOf = (s: Sess) => (!(s.route || []).length ? 'init' : s.stage || '');
const landed = (s: Sess) => (s.route || []).length > 0 && s.stage === 'land';
const midway = (s: Sess) => (s.route || []).length > 0 && !landed(s);

export function placeOf(s: Sess): { stage: string; at: number; of: number } | null {
  const r = s.route || [];
  const i = s.stage ? r.indexOf(s.stage) : -1;
  return i < 0 || !s.stage ? null : { stage: s.stage, at: i + 1, of: r.length };
}

function dayStart(now: number) { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); }
const inPeriod = (s: Sess, d: Period, now: number) => !d || lastOf(s) >= dayStart(now) - (Number(d) - 1) * 864e5;
function firstDay(now: number, n: number) {
  const d = new Date(now);
  return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (n - 1), 12).getTime());
}
function spendIn(s: Sess, d: Period, now: number): number {
  const from = firstDay(now, Number(d));
  return (s.days || []).reduce((n, x) => n + (x && x.day && x.day >= from && typeof x.usd === 'number' ? x.usd : 0), 0);
}

function match(s: Sess, q: Query, skip: '' | 'p' | 'g' | 'c' | 'd', now: number): boolean {
  if (skip !== 'p' && q.p && s.pkey !== q.p) return false;
  if (skip !== 'g' && q.g) {
    const g = stageOf(s);
    if (q.g === 'mid' ? g === 'land' || g === 'init' : g !== q.g) return false;
  }
  if (skip !== 'd' && !inPeriod(s, q.d, now)) return false;
  if (skip !== 'c' && q.c && costOf(s) < Number(q.c)) return false;
  return true;
}
const KEY: Record<SortKey, (s: Sess) => number> = { last: lastOf, usd: costOf, ck: (s) => s.clock || 0 };

export function view(all: Sess[], q: Query, now: number): { list: Sess[]; periods: PeriodSum[] } {
  const key = KEY[q.sort];
  const list = all.filter((s) => match(s, q, '', now)).sort((a, b) => q.dir * (key(a) - key(b)) || lastOf(b) - lastOf(a));
  const base = all.filter((s) => match(s, q, 'd', now));
  const periods = PERIODS.map((d) => {
    const L = base.filter((s) => inPeriod(s, d, now));
    const usd = d ? Math.round(L.reduce((n, s) => n + spendIn(s, d, now), 0) * 100) / 100 : null;
    // lib/station.js gives a session usd 0 when none of its models is priced, so a 0 beside an unpriced model is not a real $0.
    const unpriced = usd === 0 && L.some((s) => (s.unpriced || []).length > 0);
    return { d, n: L.length, landed: L.filter(landed).length, mid: L.filter(midway).length, usd, unpriced };
  });
  return { list, periods };
}

export function itemsOf(key: 'p' | 'g' | 'c', all: Sess[], q: Query, now: number): Item[] {
  const base = all.filter((s) => match(s, q, key, now));
  if (key === 'p') {
    const by = new Map<string, Item>();
    for (const s of base) {
      const v = s.pkey || '';
      const it = by.get(v) || { v, label: s.project || v, n: 0 };
      it.n++;
      by.set(v, it);
    }
    if (q.p && !by.has(q.p)) by.set(q.p, { v: q.p, label: q.p, n: 0 });
    return [{ v: '', label: '全部專案', n: base.length }, ...[...by.values()].sort((a, b) => b.n - a.n)];
  }
  if (key === 'c') {
    return [{ v: '', label: '不限花費', n: base.length },
      ...[10, 50, 100].map((v) => ({ v: String(v), label: '≥ $' + v, n: base.filter((s) => costOf(s) >= v).length }))];
  }
  const c: Record<string, number> = {};
  for (const s of base) {
    const g = stageOf(s);
    c[g] = (c[g] || 0) + 1;
    if (g !== 'land' && g !== 'init') c.mid = (c.mid || 0) + 1;
  }
  return [{ v: '', label: '任何一站', n: base.length }, { v: 'land', label: '走到 land', n: c.land || 0 },
    { v: 'mid', label: '還沒走完（任何一站）', n: c.mid || 0 },
    ...ROUTE.slice(0, 6).map((g) => ({ v: g, label: g, n: c[g] || 0 })), { v: 'init', label: '初始化中', n: c.init || 0 }]
    .filter((it) => it.n || !it.v || it.v === q.g);
}

export function pageOf<T>(list: T[], pg: number) {
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const at = Math.min(Math.max(0, pg), pages - 1);
  return { rows: list.slice(at * PER, at * PER + PER), pg: at, pages, from: list.length ? at * PER + 1 : 0, to: Math.min(list.length, at * PER + PER) };
}
export function pagesShown(pages: number, pg: number): (number | 'gap')[] {
  const show: number[] = [], out: (number | 'gap')[] = [];
  for (let i = 0; i < pages; i++) if (i === 0 || i === pages - 1 || Math.abs(i - pg) <= 1 || (pg < 3 && i < 4) || (pg > pages - 4 && i > pages - 5)) show.push(i);
  show.forEach((i, j) => { if (j && i - show[j - 1] > 1) out.push('gap'); out.push(i); });
  return out;
}

export function nowCounts(all: Sess[]) {
  return {
    run: all.filter((s) => s.state === 'live' && !s.gateAt).length,
    gate: all.filter((s) => s.gateAt && s.state !== 'down').length,
    stale: all.filter((s) => s.state === 'stale' && !s.gateAt).length,
  };
}

export function tokensOf(s: Sess): number | null {
  let t: number | null = null;
  for (const x of s.days || []) {
    const k = x && x.tokens;
    if (typeof k === 'number') t = (t || 0) + k;
    else if (k && typeof k === 'object') t = (t || 0) + Object.values(k).reduce<number>((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  }
  return t;
}

function pctOf(usd: number, pp: number | null | undefined): number | null {
  if (!(usd > 0) || !(typeof pp === 'number' && pp > 0)) return null;
  const p = usd / pp;
  return p >= 1 ? Math.round(p) : Math.round(p * 10) / 10;
}
export function quotaParts(usd: number, account: string | null | undefined, accounts: Account[]): string[] {
  const a = account ? accounts.find((x) => x.key === account) : undefined;
  if (!a) return [];
  const week = pctOf(usd, a.pp7), five = pctOf(usd, a.pp5);
  return [...(week === null ? [] : ['週 ' + week + '%']), ...(five === null ? [] : ['5H ' + five + '%'])];
}

type Fmt = (v: number) => string | null;
export const money: Fmt = (v) => (!(v > 0) ? null : v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US')
  : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const int: Fmt = (v) => (Number.isFinite(v) ? v.toLocaleString('en-US') : null);
export const tok: Fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n));
export const times: Fmt = (n) => n + ' 次';
export const dur: Fmt = (ms) => {
  if (!Number.isFinite(ms)) return null;
  const m = Math.round(ms / 60000);
  if (m < 1) return '不到 1 分';
  if (m < 60) return m + ' 分';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  return Math.floor(h / 24) + ' 天' + (h % 24 ? ' ' + (h % 24) + ' 時' : '');
};
export function when(t: number): string | null {
  if (!t) return null;
  const d = new Date(t), p = (n: number) => String(n).padStart(2, '0');
  return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
export function midSplit(text: string): [string, string] {
  const seg = Array.from(new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' }).segment(text), (x) => x.segment);
  return seg.length <= 14 ? [text, ''] : [seg.slice(0, -8).join(''), seg.slice(-8).join('')];
}

function line(label: string, vals: (number | null | undefined)[], fmt: Fmt, key = false): Line {
  if (vals.every((v) => v == null || (v === 0 && fmt(0) === null))) return { label, key, kind: 'none' };
  if (vals.every((v) => v === vals[0])) return { label, key, kind: 'same', text: fmt(vals[0] as number), n: vals.length };
  const nums = vals.map((v) => v || 0), max = Math.max(...nums), at = nums.indexOf(max);
  const second = Math.max(...nums.filter((_, i) => i !== at));
  return { label, key, kind: 'each', cells: vals.map((v) => {
    const top = max > 0 && v === max;
    return { text: v == null ? null : fmt(v), top, more: top ? (vals.length === 2 ? '多 ' + (fmt(max - second) ?? '0') : '最多') : null };
  }) };
}
const stageUsd = (s: Sess, g: string) => (s.stages || []).reduce((n, x) => n + (x && x.stage === g && typeof x.usd === 'number' ? x.usd : 0), 0);

export function compareOf(list: Sess[]): { lines: Line[]; stages: StageRow[] } {
  const lines = [
    line('花費', list.map(costOf), money, true),
    line('主 session', list.map((s) => s.usd || 0), money),
    line('派工', list.map((s) => s.agentUsd || 0), money),
    line('派出 agent', list.map((s) => s.agents ?? null), int),
    line('派工 API 請求', list.map((s) => s.requests ?? null), int),
    line('token', list.map(tokensOf), tok),
    line('用時', list.map((s) => s.clock ?? null), dur),
    line('等你回答', list.map((s) => s.waited ?? null), dur),
    line('退回上一站', list.map((s) => s.backtracks ?? null), times),
  ];
  const gs = ROUTE.filter((g) => list.some((s) => stageUsd(s, g) > 0));
  const max = Math.max(0, ...list.flatMap((s) => gs.map((g) => stageUsd(s, g))));
  const stages = gs.map((g) => {
    const vs = list.map((s) => stageUsd(s, g)), top = Math.max(...vs);
    return { stage: g, cells: vs.map((v) => (v > 0 ? { usd: money(v) as string, pct: Math.max(1, Math.round((v / max) * 100)), top: list.length > 1 && v === top } : null)) };
  });
  return { lines, stages };
}
