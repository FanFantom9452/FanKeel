// station-ui/src/lib/review.ts — 回顧頁的資料：GET /station/review.json（lib/review.js reviewData）的型別、期間與版本段篩選、指標×拆分彙總。
// 探索、花費（I 組）與總覽、儀表板（H 組）都從這裡算：同一指標全頁一種算法（metrics[].agg），以任務為單位（同任務多個 session 已在 lib/review.js 合成一筆）。
import { getJson } from '@/lib/fetch';
import type { Got } from '@/lib/fetch';
import { ROUTE } from '@/lib/sessions';

export type ReviewStage = { stage: string; ms: number; usd: number; mainUsd: number; agentUsd: number; types: Record<string, number> };
export type ReviewTask = { task: string; project: string; tier: string | null; route: string[]; version: string | null; started: number; ended: number | null;
  usd: number; priced: boolean; ms: number; gateWaitMs: number | null; backs: number; sessions: string[]; stages: ReviewStage[] };
export type ReviewMetric = { key: string; label: string; agg: 'median' | 'mean' | 'sum'; unit: 'usd' | 'ms' | 'n' };
export type ReviewData = { tasks: ReviewTask[]; versions: Array<{ version: string; date: number }>; metrics: ReviewMetric[]; missing: string[] };
export type Range = { from: number; to: number; versions?: [string, string] };
export type Split = 'version' | 'tier' | 'route' | 'project' | 'stage' | 'type';
export type Group = { key: string; value: number | null; n: number; tasks: ReviewTask[] };
export type RouteCost = { stops: boolean[]; each: number; n: number; pct: number };
export type CmpRow = { stage: string; usd: Array<number | null>; ms: Array<number | null> };
export type Part = { key: string; label: string; usd: number; main: number; agent: number };

export const SPLITS: [Split, string][] = [['version', '版本'], ['tier', '類別'], ['route', '路線'], ['project', '專案'], ['stage', '站'], ['type', 'agent 類型']];
export const NONE = '（沒有）';
const MONEY = new Set(['usd', 'mainUsd', 'agentUsd']);
const STAGE_KEY: Record<string, 'usd' | 'ms' | 'mainUsd' | 'agentUsd'> = { usd: 'usd', ms: 'ms', mainUsd: 'mainUsd', agentUsd: 'agentUsd' };
const rank = (s: string) => { const i = ROUTE.indexOf(s); return i < 0 ? ROUTE.length : i; };
const byRoute = (a: string, b: string) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0);
const sumOf = (t: ReviewTask, f: 'mainUsd' | 'agentUsd') => t.stages.reduce((n, s) => n + s[f], 0);
export const taskKey = (t: ReviewTask) => t.project + '\u0000' + t.task + '\u0000' + t.started;

export function fetchReview(fetchImpl?: typeof fetch): Promise<Got<ReviewData>> { return getJson<ReviewData>('/station/review.json', fetchImpl); }

/** 0.246.0 對 0.25.1：逐段比數字；null（沒有版本）排最後。 */
export function cmpVersion(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}
/** 期間看 started（兩端都含）；有版本段時只留版本在兩端之間（含）的，順序不拘。 */
export function inRange(tasks: ReviewTask[], range: Range): ReviewTask[] {
  const [lo, hi] = range.versions ? [...range.versions].sort(cmpVersion) : [null, null];
  return tasks.filter((t) => t.started >= range.from && t.started <= range.to && (lo === null || (t.version !== null && cmpVersion(t.version, lo) >= 0 && cmpVersion(t.version, hi) <= 0)));
}
/** 前一段同樣長度，緊接在 from 之前；版本段不帶過去。 */
export function prevRange(r: Range): Range { const span = r.to - r.from; return { from: r.from - span - 1, to: r.from - 1 }; }
/** 一筆任務的指標值：同名數字欄位；mainUsd／agentUsd 由各站加總；沒量到花費（priced false）的花費類指標與 null 都回 null。 */
export function valueOf(t: ReviewTask, key: string): number | null {
  if (MONEY.has(key) && !t.priced) return null;
  if (key === 'mainUsd' || key === 'agentUsd') return sumOf(t, key);
  const v = (t as unknown as Record<string, unknown>)[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
/** 站只拆得開花費與耗時；agent 類型只拆得開花費。 */
export function splittable(key: string, split: Split | null): boolean {
  if (split === 'stage') return key in STAGE_KEY;
  if (split === 'type') return key === 'usd' || key === 'agentUsd';
  return true;
}
export function aggregate(values: number[], agg: ReviewMetric['agg']): number | null {
  if (!values.length) return null;
  const sum = values.reduce((a, b) => a + b, 0);
  if (agg === 'sum') return sum;
  if (agg === 'mean') return sum / values.length;
  const s = [...values].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const keyOf = (t: ReviewTask, split: Split): string =>
  split === 'version' ? t.version ?? NONE : split === 'tier' ? t.tier ?? NONE : split === 'project' ? t.project || NONE : t.route.join('→') || NONE;
/** 指標×拆分：每組一個值（metric.agg，以任務為單位：同任務在一組裡先加總）、件數與背後的任務。split 為 null 是一組「全部」。
 *  版本新到舊、沒有版本的最後；站照路線順序；其餘值大的在前。 */
export function groupBy(tasks: ReviewTask[], metric: ReviewMetric, split: Split | null): Group[] {
  const by = new Map<string, Map<ReviewTask, number>>();
  const put = (k: string, t: ReviewTask, v: number | null) => { if (v === null) return; const m = by.get(k) ?? new Map<ReviewTask, number>(); m.set(t, (m.get(t) ?? 0) + v); by.set(k, m); };
  for (const t of tasks) {
    if (split === 'stage') { const f = STAGE_KEY[metric.key]; if (f && (t.priced || !MONEY.has(f))) for (const s of t.stages) put(s.stage, t, s[f]); }
    else if (split === 'type') { if (splittable(metric.key, 'type') && t.priced) for (const s of t.stages) for (const [ty, v] of Object.entries(s.types)) put(ty, t, v); }
    else put(split ? keyOf(t, split) : '全部', t, valueOf(t, metric.key));
  }
  const out: Group[] = [...by].map(([key, m]) => ({ key, value: aggregate([...m.values()], metric.agg), n: m.size, tasks: [...m.keys()] }));
  if (split === 'version') return out.sort((a, b) => (a.key === NONE ? 1 : b.key === NONE ? -1 : cmpVersion(b.key, a.key)));
  if (split === 'stage') return out.sort((a, b) => byRoute(a.key, b.key));
  return out.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
}
/** 2–3 件任務逐站並排（舊 Sessions 比較，lib/sessions.ts:240 compareOf 的 stages）：站照路線順序，沒走的站是 null。 */
export function compareTasks(list: ReviewTask[]): CmpRow[] {
  const names = [...new Set(list.flatMap((t) => t.stages.map((s) => s.stage)))].sort(byRoute);
  const at = (t: ReviewTask, stage: string) => t.stages.find((s) => s.stage === stage);
  return names.map((stage) => ({ stage, usd: list.map((t) => at(t, stage)?.usd ?? null), ms: list.map((t) => at(t, stage)?.ms ?? null) }));
}
/** 哪種做法比較貴（lib/sessions.ts:174 routesOf 搬來）：走到 land 而且量到花費而且已結束的任務，按走過哪幾站分組，每件花費取中位，貴的在前。 */
export function routeCost(tasks: ReviewTask[]): RouteCost[] {
  const by = new Map<string, number[]>();
  for (const t of tasks) {
    if (t.ended === null || !t.priced || !t.route.includes('land')) continue;
    const k = ROUTE.map((g) => (t.route.includes(g) ? '1' : '0')).join('');
    by.set(k, [...(by.get(k) ?? []), t.usd]);
  }
  const rows = [...by].map(([k, v]) => ({ stops: [...k].map((c) => c === '1'), each: aggregate(v, 'median') ?? 0, n: v.length, pct: 0 }));
  const top = Math.max(0, ...rows.map((r) => r.each));
  return rows.map((r) => ({ ...r, pct: top > 0 ? Math.max(1, Math.round((r.each / top) * 100)) : 0 })).sort((a, b) => b.each - a.each || b.n - a.n);
}
/** 組成往下點：沒給 task 是有量到花費、超過半分錢的任務（大的在前）；給 task 是它的各站（路線順序）；再給 stage 是主 session 與各 agent 類型。 */
export function partsOf(tasks: ReviewTask[], task?: ReviewTask, stage?: string): Part[] {
  if (!task) return tasks.filter((t) => t.priced && t.usd > 0.005).map((t) => ({ key: taskKey(t), label: t.task, usd: t.usd, main: sumOf(t, 'mainUsd'), agent: sumOf(t, 'agentUsd') })).sort((a, b) => b.usd - a.usd);
  if (stage === undefined) return task.stages.map((s) => ({ key: s.stage, label: s.stage, usd: s.usd, main: s.mainUsd, agent: s.agentUsd })).sort((a, b) => byRoute(a.key, b.key));
  const s = task.stages.find((x) => x.stage === stage);
  if (!s) return [];
  return [{ key: '\u0000main', label: '主 session', usd: s.mainUsd, main: s.mainUsd, agent: 0 },
    ...Object.entries(s.types).map(([k, v]) => ({ key: k, label: k, usd: v, main: 0, agent: v })).sort((a, b) => b.usd - a.usd)];
}
