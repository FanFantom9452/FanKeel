// station-ui/src/lib/spend.ts — 花費頁（mockup-F5.html，Flows F5）的純函式。每個數字都從同一份 facts 算：每個 session 的
// `days` 列（lib/detail.js daysOf；沒有 detail 的是 lib/station.js keptDays，cost 為 null）與 `spans` 列，加上 STATION.quota.accounts。
import { dayOf } from '@/lib/model.js';
import type { StationData } from '@/lib/route';

export type Kind = 'cacheRead' | 'cacheWrite1h' | 'cacheWrite5m' | 'output' | 'input';
export type Five = Record<Kind, number>;
export type Fact = { day: string; acc: string; model: string; who: string; stage: string; type: string; task: string; project: string; id: string; usd: number; usdBy: Five | null; tok: Five | null };
export type Span = { day: string; acc: string; stage: string; who: string; ms: number };
export type RangeKind = 'week' | 'lastweek' | '30' | 'custom';
export type Range = { kind: RangeKind; days: string[]; prev: string[] };
export type Metric = 'usd' | 'tok' | 'time';
export type Dim = 'acc' | 'model' | 'who' | 'kind' | 'stage' | 'type';
export type Series = { key: string; name: string; slot: number };
export type Bar = { day: string; parts: Record<string, number>; total: number };
export type Stacks = { dim: Dim; series: Series[]; bars: Bar[]; sums: Record<string, number>; total: number };
export type View = { days: string[]; acc: string; metric: Metric; dim: Dim };
export type Account = { key: string; name: string; fallback: string; reset: string; uuids: string[]; unknown: boolean };
export type Kpi = { total: number; prev: number | null; since: string | null; dir: 'up' | 'down' | 'flat' | null; delta: number; pct: number | null; avg: number; maxDay: { day: string; usd: number } | null };
export type QuotaRow = { key: string; name: string; uuids: string[]; pct7: number | null; resets: number | null; out: number | null; pp7: number | null; last5: number | null; state: 'none' | 'out' | 'warn' | 'ok';
  used5: number | null; out5: number | null; resets5: number | null; spark5: number[]; spark7: number[]; tone: 'out' | 'low' | 'ok' | 'none' };
export type Top = { key: string; name: string; project: string; id: string; usd: number; n: number; accs: string[] };
type DayRow = { day: string | null; stage: string | null; model: string | null; who: string; type: string | null; task?: string; tokens: Five | null; cost: Five | null; usd: number | null };
type Sess = { id: string; task?: string | null; project?: string; account?: string | null; days?: DayRow[] | null; spans?: { day: string; stage: string | null; who: string; ms: number }[] | null };
type Step = { from: number; to: number; v: number };
type QAcc = { key: string; wd: number; hm: string; uuids?: string[]; pp7?: number | null; out5?: number | null; steps7?: Step[]; windows?: { start?: number; end: number; steps?: Step[] }[]; forecast?: { pct: number | null; resets: number | null; out: number | null } | null };

export const KINDS: Kind[] = ['cacheRead', 'cacheWrite1h', 'cacheWrite5m', 'output', 'input'];
export const KIND_LABEL: Record<Kind, string> = { cacheRead: 'cache read', cacheWrite1h: 'cache write 1h', cacheWrite5m: 'cache write 5m', output: 'output', input: 'input' };
export const UNKNOWN = 'unknown', OTHER = 'other', UNSPLIT = 'unsplit';
export const TIME_DIMS: Dim[] = ['acc', 'stage', 'who'];
const WD = '日一二三四五六', WHO: Record<string, string> = { main: '主 session', agent: 'agent', workflow: 'workflow', wait: '等 gate' };
const zero = (): Five => ({ cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0, output: 0, input: 0 });
const add5 = (into: Five, x: Five | null) => { if (x) for (const k of KINDS) into[k] += x[k] || 0; };
const sum5 = (x: Five | null) => (x ? KINDS.reduce((n, k) => n + (x[k] || 0), 0) : 0);
const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export function usd(x: number): string { return (x < 0 ? '−$' : '$') + nf2.format(Math.abs(Math.round(x * 100) / 100)); }
export function tokShort(x: number): string { const c = (v: number, u: string) => v.toFixed(1).replace(/\.0$/, '') + u; return x >= 1e9 ? c(x / 1e9, 'B') : x >= 1e6 ? c(x / 1e6, 'M') : x >= 1e3 ? Math.round(x / 1e3) + 'K' : String(Math.round(x)); }
export function pct(x: number): string { return !(x > 0) ? '0%' : x < 0.0001 ? '<0.01%' : (x * 100).toFixed(x < 0.01 ? 2 : 1) + '%'; }
export function val(m: Metric, x: number): string { return m === 'tok' ? nf0.format(Math.round(x)) : m === 'time' ? x.toFixed(1) + ' 時' : usd(x); }
/** 本地日 `day` 往後 k 天；取中午，夏令時間那天不重複也不掉。 */
export function dayAt(day: string, k: number): string { return dayOf(new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + k, 12).getTime()); }
export const weekday = (day: string) => WD[new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)).getDay()];
export function when(ms: number): string { const d = new Date(ms), p = (n: number) => String(n).padStart(2, '0'); return `週${WD[d.getDay()]} ${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; }
/** 今天的時刻只寫 HH:MM，別天加星期：額度卡與要你做的事都用它。 */
export function clock(ms: number, now: number): string {
  const d = new Date(ms), p = (n: number) => String(n).padStart(2, '0'), hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
  return dayOf(ms) === dayOf(now) ? hm : `週${WD[d.getDay()]} ${hm}`;
}

/** 區間與前一段同樣天數（assets/station/spend-range.js rangeOf）；自訂缺一端或倒過來就是近 30 天。 */
export function rangeOf(kind: RangeKind, now: number, from = '', to = ''): Range {
  const today = dayOf(now), run = (first: string, n: number) => Array.from({ length: n }, (_, i) => dayAt(first, i)), ok = /^\d{4}-\d{2}-\d{2}$/;
  let days: string[] = [];
  if (kind === 'week') days = run(dayAt(today, -6), 7);
  else if (kind === 'lastweek') days = run(dayAt(today, -13), 7);
  else if (kind === 'custom' && ok.test(from) && ok.test(to) && from <= to) for (let d = from; d <= to && days.length < 400; d = dayAt(d, 1)) days.push(d);
  else { kind = '30'; days = run(dayAt(today, -29), 30); }
  return { kind, days, prev: run(dayAt(days[0], -days.length), days.length) };
}

/** 機器 profile 的 `station.accounts`：`key=名字;key=名字`（days-page.js accNames、saveName）。 */
export function parseNames(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of String(value ?? '').split(';')) { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }
  return out;
}
export const namesOf = (data: StationData | null) => parseNames((data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values?.['station.accounts']);
/** 一個名字寫進每個 key（reset key 與各 uuid 前 8 碼）；空名字清掉那些 key。 */
export function namesValue(names: Record<string, string>, keys: string[], raw: string): string {
  const m = { ...names }, name = raw.replace(/[=;\r\n]/g, ' ').trim().slice(0, 24);
  for (const k of keys) { if (name) m[k] = name; else delete m[k]; }
  return Object.entries(m).map(([k, v]) => k + '=' + v).join(';');
}
const qAccounts = (data: StationData | null): QAcc[] => (data?.quota as { accounts?: QAcc[] } | undefined)?.accounts ?? [];
const uid8s = (a: QAcc) => [...new Set((a.uuids ?? []).map((u) => String(u).slice(0, 8).toLowerCase()).filter((u) => /^[0-9a-f]{8}$/.test(u)))];
// Limits rows can be mislabelled so one uuid sits under two reset keys (days-page.js ownUid8s): a rename writes
// a uuid8 key only for a uuid no other account lists, or it would rename both.
const ownUid8s = (a: QAcc, all: QAcc[]) => uid8s(a).filter((u) => !all.some((x) => x.key !== a.key && uid8s(x).includes(u)));
/** 沒取名的帳號叫它幾時重置：`週四 12:00 重置的帳號`，與 `reset` 欄位同一個 WD。 */
const unnamedOf = (a: QAcc) => `週${WD[a.wd] ?? a.wd} ${a.hm} 重置的帳號`;
export function accountsOf(data: StationData | null, names = namesOf(data)): Account[] {
  const all = qAccounts(data);
  return [...all.map((a) => ({ key: a.key, name: names[a.key] || unnamedOf(a), fallback: unnamedOf(a), reset: `週${WD[a.wd] ?? a.wd} ${a.hm} 重置`, uuids: ownUid8s(a, all), unknown: false })),
    { key: UNKNOWN, name: '未知帳號', fallback: '未知帳號', reset: '', uuids: [], unknown: true }];
}

export function factsOf(data: StationData | null): { facts: Fact[]; spans: Span[] } {
  const facts: Fact[] = [], spans: Span[] = [];
  for (const s of (data?.sessions ?? []) as unknown as Sess[]) {
    const acc = s.account || UNKNOWN;
    for (const d of s.days ?? []) {
      const amount = d && d.cost ? sum5(d.cost) : d && typeof d.usd === 'number' ? d.usd : 0;
      if (!d || !d.day || (!(amount > 0) && !d.tokens)) continue;
      facts.push({ day: d.day, acc, model: d.model || '不明 model', who: d.who, stage: d.stage || '沒有 stage', type: d.who === 'main' ? '主 session' : d.type || '沒有類型',
        task: d.task || s.task || '未命名的任務', project: s.project || '', id: s.id, usd: amount, usdBy: d.cost ?? null, tok: d.tokens ?? null });
    }
    for (const p of s.spans ?? []) if (p && p.day && p.ms > 0) spans.push({ day: p.day, acc, stage: p.stage || '沒有 stage', who: p.who, ms: p.ms });
  }
  return { facts, spans };
}
export function pick<T extends { day: string; acc: string }>(rows: T[], days: string[], acc: string): T[] { const on = new Set(days); return rows.filter((r) => on.has(r.day) && (acc === 'all' || r.acc === acc)); }
export const total = (facts: Fact[]) => facts.reduce((n, f) => n + f.usd, 0);
const keyOf = (dim: Dim, r: { acc: string; who: string; stage: string; model?: string; type?: string }): string =>
  dim === 'acc' ? r.acc : dim === 'who' ? r.who : dim === 'stage' ? r.stage : dim === 'model' ? r.model ?? '' : r.type ?? '';

/** 分段順序在整份資料上排一次，換區間或帳號時留下的段不換色；超過六段就前五段加「其他」。 */
export function seriesOf(facts: Fact[], spans: Span[], metric: Metric, dim: Dim, accounts: Account[]): Series[] {
  if (dim === 'kind') {
    const s: Series[] = KINDS.map((k, i) => ({ key: k, name: KIND_LABEL[k], slot: i + 1 }));
    return metric === 'usd' && facts.some((f) => !f.usdBy && f.usd > 0) ? [...s, { key: UNSPLIT, name: '沒有分成分', slot: 0 }] : s;
  }
  if (dim === 'acc') return accounts.map((a, i) => ({ key: a.key, name: a.name, slot: a.unknown ? 0 : (i % 6) + 1 }));
  const w = new Map<string, number>(), add = (k: string, x: number) => w.set(k, (w.get(k) ?? 0) + x);
  if (metric === 'time') for (const p of spans) add(keyOf(dim, p), p.ms);
  else for (const f of facts) add(keyOf(dim, f), metric === 'tok' ? sum5(f.tok) : f.usd);
  const keys = [...w.keys()].filter((k) => w.get(k)! > 0).sort((a, b) => w.get(b)! - w.get(a)! || (a < b ? -1 : 1));
  const shown = keys.slice(0, keys.length > 6 ? 5 : 6).map((k, i) => ({ key: k, name: dim === 'who' ? WHO[k] ?? k : k, slot: i + 1 }));
  return keys.length > 6 ? [...shown, { key: OTHER, name: '其他', slot: 0 }] : shown;
}
/** 每天一根堆疊長條。時間只能依帳號、stage、主 session 對 agent 分，其餘改依 stage。 */
export function stacksOf(v: View, facts: Fact[], spans: Span[], accounts: Account[]): Stacks {
  const dim: Dim = v.metric === 'time' && !TIME_DIMS.includes(v.dim) ? 'stage' : v.dim;
  const series = seriesOf(facts, spans, v.metric, dim, accounts), known = new Set(series.map((s) => s.key));
  const at = new Map<string, Record<string, number>>(v.days.map((d) => [d, {}]));
  const put = (day: string, key: string, x: number) => { const p = at.get(day), k = known.has(key) ? key : OTHER; if (p && x) p[k] = (p[k] ?? 0) + x; };
  if (v.metric === 'time') for (const p of pick(spans, v.days, v.acc)) put(p.day, keyOf(dim, p), p.ms / 36e5);
  else for (const f of pick(facts, v.days, v.acc)) {
    const src = v.metric === 'tok' ? f.tok : f.usdBy;
    if (dim !== 'kind') put(f.day, keyOf(dim, f), v.metric === 'tok' ? sum5(f.tok) : f.usd);
    else if (src) for (const k of KINDS) put(f.day, k, src[k] || 0);
    else if (v.metric === 'usd') put(f.day, UNSPLIT, f.usd);
  }
  const sums: Record<string, number> = {};
  const bars = v.days.map((day) => { const parts = at.get(day)!; let t = 0; for (const [k, x] of Object.entries(parts)) { t += x; sums[k] = (sums[k] ?? 0) + x; } return { day, parts, total: t }; });
  if (sums[OTHER] && !known.has(OTHER)) series.push({ key: OTHER, name: '其他', slot: 0 });
  return { dim, series: series.filter((s) => (sums[s.key] ?? 0) > 0 || (dim === 'acc' && s.key !== UNKNOWN)), bars, sums, total: bars.reduce((n, b) => n + b.total, 0) };
}
/** 各份四捨五入到分，剩下的分給 `into`（「其餘」那列）或最大的一份，加起來就是合計的四捨五入。 */
export function cents(parts: number[], whole: number, into?: number): number[] {
  if (!parts.length) return [];
  const r = parts.map((p) => Math.round(p * 100));
  let i = into ?? parts.reduce((b, p, j) => (p > parts[b] ? j : b), 0);
  if (i < 0 || i >= r.length) i = 0;
  r[i] += Math.round(whole * 100) - r.reduce((a, b) => a + b, 0);
  return r.map((c) => c / 100);
}
/** 合計、比前一段（資料要早到前一段的第一天才比）、每天平均、最貴的一天。 */
export function kpiOf(facts: Fact[], r: Range, acc: string): Kpi {
  const mine = pick(facts, r.days, acc), t = total(mine), per = new Map<string, number>();
  const since = facts.reduce<string | null>((m, f) => (m === null || f.day < m ? f.day : m), null);
  const prev = since !== null && since <= r.prev[0] ? total(pick(facts, r.prev, acc)) : null;
  for (const f of mine) per.set(f.day, (per.get(f.day) ?? 0) + f.usd);
  let maxDay: Kpi['maxDay'] = null;
  for (const [day, x] of per) if (x > 0.005 && (!maxDay || x > maxDay.usd)) maxDay = { day, usd: x };
  const delta = prev === null ? 0 : Math.round(t * 100) / 100 - Math.round(prev * 100) / 100;
  return { total: t, prev, since, delta, dir: prev === null ? null : Math.abs(delta) < 0.005 ? 'flat' : delta > 0 ? 'up' : 'down',
    pct: prev ? Math.round((Math.abs(delta) / prev) * 100) : null, avg: r.days.length ? t / r.days.length : 0, maxDay };
}
export function kindsOf(rows: Fact[]) {
  const by = zero(), tok = zero();
  let unsplit = 0, main = 0, agent = 0;
  for (const f of rows) { if (f.usdBy) add5(by, f.usdBy); else unsplit += f.usd; add5(tok, f.tok); if (f.who === 'main') main += f.usd; else agent += f.usd; }
  return { usd: by, tok, unsplit, main, agent, U: sum5(by) + unsplit, T: sum5(tok) };
}
export function typesOf(rows: Fact[]) {
  const by = new Map<string, { type: string; usd: number; kinds: Five }>();
  for (const f of rows) { const e = by.get(f.type) ?? { type: f.type, usd: 0, kinds: zero() }; e.usd += f.usd; add5(e.kinds, f.usdBy); by.set(f.type, e); }
  return [...by.values()].filter((e) => e.usd > 0.005).sort((a, b) => b.usd - a.usd).map((e) => ({ ...e, big: KINDS.reduce((b, k) => (e.kinds[k] > e.kinds[b] ? k : b), KINDS[0]) }));
}
export function topOf(rows: Fact[], by: 'task' | 'session'): Top[] {
  const m = new Map<string, Top & { ids: Set<string> }>();
  for (const f of rows) {
    const key = by === 'task' ? f.task + '\u0000' + f.project : f.id;
    const e: Top & { ids: Set<string> } = m.get(key) ?? { key, name: f.task, project: f.project, id: f.id, usd: 0, n: 0, accs: [], ids: new Set() };
    e.usd += f.usd; e.ids.add(f.id); if (!e.accs.includes(f.acc)) e.accs.push(f.acc); m.set(key, e);
  }
  return [...m.values()].map(({ ids, ...e }) => ({ ...e, n: ids.size })).filter((e) => e.usd > 0.005).sort((a, b) => b.usd - a.usd || (a.key < b.key ? -1 : 1));
}
/** STATION.prices（lib/prices.js 的表，新的排前面）裡最新的 Opus（spend-kinds.js rates）。 */
export function opusRate(prices: unknown): Five | null { const p = (prices ?? {}) as Record<string, Five>, id = Object.keys(p).find((k) => k.startsWith('claude-opus-')); return id ? p[id] : null; }
const RANK = { out: 0, low: 1, ok: 2, none: 3 } as const;
/** 每個帳號 7d 的最新讀數與照 24 小時速度的用完時間（lib/quota.js forecast）；5h 是涵蓋 now 的那個窗口的最後一步，
 *  用完時間是 H2 的 out5（lib/quota.js forecast5h，已過的不算）。tone：out 已用完、low 會在重設前用完；快用完的排前面。 */
export function quotaRows(data: StationData | null, accounts: Account[], now = NaN): QuotaRow[] {
  return qAccounts(data).map((a): QuotaRow => {
    const f = a.forecast ?? null, pct7 = f && typeof f.pct === 'number' ? f.pct : null, w = a.windows ?? [];
    const cur = w.find((x) => (x.start ?? x.end - 5 * 36e5) <= now && now < x.end), st = cur?.steps ?? [];
    const used5 = st.length ? st[st.length - 1].v : null, out5 = typeof a.out5 === 'number' && a.out5 > now ? a.out5 : null;
    const tone = (pct7 !== null && pct7 >= 100) || (used5 !== null && used5 >= 100) ? 'out' : f?.out || out5 ? 'low' : pct7 === null && used5 === null ? 'none' : 'ok';
    return { key: a.key, name: accounts.find((x) => x.key === a.key)?.name ?? a.key, uuids: uid8s(a), pct7, resets: f?.resets ?? null, out: f?.out ?? null,
      pp7: typeof a.pp7 === 'number' ? a.pp7 : null, last5: w.length ? w[w.length - 1].end : null, state: pct7 === null ? 'none' : pct7 >= 100 ? 'out' : f?.out ? 'warn' : 'ok',
      used5, out5, resets5: cur ? cur.end : null, spark5: st.map((s) => s.v), spark7: (a.steps7 ?? []).slice(-14).map((s) => s.v), tone };
  }).sort((x, y) => RANK[x.tone] - RANK[y.tone]);
}
type Live = { state?: string; account?: string | null; updated?: unknown };
/** 使用中的帳號：在跑的 session 裡最近更新那個的帳號（H2 的 sessions[].account）。 */
export function activeOf(data: StationData | null): string | null {
  const t = (v: unknown) => (typeof v === 'number' ? v : Date.parse(String(v ?? '')) || 0);
  let best: Live | null = null;
  for (const s of (data?.sessions ?? []) as unknown as Live[]) if (s.state === 'live' && s.account && (!best || t(s.updated) > t(best.updated))) best = s;
  return best?.account ?? null;
}
/** 要你做的事：已用完與會在重設前用完的帳號，再說能換到哪個帳號，沒得換就等最早的 5h 重設。全都撐得到重設時是 null。 */
export function askOf(rows: QuotaRow[], active: string | null, now: number): string | null {
  const bad = rows.filter((q) => q.tone === 'out' || q.tone === 'low');
  if (!bad.length) return null;
  const say = bad.map((q) => q.tone === 'out'
    ? `${q.name} 已用完（${q.used5 !== null && q.used5 >= 100 ? `5h 用了 ${q.used5}%` : `7d 用了 ${q.pct7}%`}）`
    : `${q.name} 會在重設前用完：${[q.out5 ? `5h 約 ${clock(q.out5, now)}（估）` : '', q.out ? `7d ${clock(q.out, now)}` : ''].filter(Boolean).join('，')}`);
  const spare = rows.find((q) => q.tone === 'ok' && q.key !== active);
  const soon = bad.map((q) => q.resets5).filter((x): x is number => x !== null).sort((a, b) => a - b)[0];
  return say.join('；') + '。' + (spare ? `可以換到「${spare.name}」` : `沒有別的帳號可換，放慢或等${soon ? ` ${clock(soon, now)} ` : ''}重設`) + '。';
}
/** 區間裡每天一個金額（KPI 磚的走勢線與「今天」）。 */
export function dailyOf(facts: Fact[], days: string[], acc: string): number[] {
  const at = new Map(days.map((d) => [d, 0]));
  for (const f of pick(facts, days, acc)) at.set(f.day, (at.get(f.day) ?? 0) + f.usd);
  return days.map((d) => at.get(d) ?? 0);
}
