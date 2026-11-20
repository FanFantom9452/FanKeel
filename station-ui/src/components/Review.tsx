// station-ui/src/components/Review.tsx — 回顧頁（spec §5，review-final.html）：子分頁 總覽／儀表板／探索／花費共用期間與版本段，
// 週報、文件健康也在這頁。篩選放在 hash 的 query（p、from、to、v），換子分頁時跟著走；資料經 fetchReview 讀 GET /station/review.json，不進 3 秒輪詢。
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowUpRight, Calendar, Check, ChevronDown, CircleDashed, Coins, Database, HeartPulse, Hourglass, Inbox, LayoutDashboard, Minus, Newspaper, RefreshCw, SquareTerminal, Tag, Telescope, Timer, TrendingDown, TrendingUp, TriangleAlert, Undo2 } from 'lucide-react';
import { Docs } from '@/components/Docs';
import { Explore } from '@/components/Explore';
import { SpendTab } from '@/components/Spend';
import { WeeklyPane, useWeekly } from '@/components/Weekly';
import { median } from '@/lib/format';
import { fetchReview, inRange } from '@/lib/review';
import type { Range, ReviewData, ReviewTask } from '@/lib/review';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './Review.css';

export type TabKey = 'overview' | 'dashboard' | 'explore' | 'spend' | 'weekly' | 'health';
type Tab = { key: TabKey; label: string; icon: typeof Coins; shared: boolean };

const DAY = 864e5;
export const PERIODS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 };
const SHARED = ['p', 'from', 'to', 'v'];
// shared：用共用的期間與版本段。週報、文件健康不吃篩選，列在最後。
export const TABS: Tab[] = [
  { key: 'overview', label: '總覽', icon: LayoutDashboard, shared: true },
  { key: 'explore', label: '探索', icon: Telescope, shared: true },
  { key: 'spend', label: '花費', icon: Coins, shared: true },
  { key: 'weekly', label: '週報', icon: Newspaper, shared: false },
  { key: 'health', label: '文件健康', icon: HeartPulse, shared: false },
];

/** '0.246.0' → '0.24x'：十個小版本是一條版本線。 */
export function bandOf(v: string): string {
  const m = /^(\d+)\.(\d+)/.exec(v);
  return m ? m[1] + '.' + Math.floor(+m[2] / 10) + 'x' : v;
}
export function cmpVer(a: string, b: string): number {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
const bandCmp = (a: string, b: string) => cmpVer(a.slice(0, -1), b.slice(0, -1));
const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const parseDay = (s: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; };

/** query 的 p（7d／30d／90d，或 custom 配 from、to）與 v（版本線，逗號分隔）→ 子分頁共用的 range；挑了幾條版本線就取它們頭尾的版本。 */
export function rangeOf(q: URLSearchParams, versions: ReviewData['versions'], now: number): Range {
  const p = q.get('p') ?? '30d';
  let to = dayStart(now) + DAY - 1, from = dayStart(now) - ((PERIODS[p] ?? 30) - 1) * DAY;
  if (p === 'custom') { const f = parseDay(q.get('from')), t = parseDay(q.get('to')); if (f <= t) { from = f; to = t + DAY - 1; } }
  const picked = (q.get('v') ?? '').split(',').filter(Boolean);
  const vs = versions.map((x) => x.version).filter((v) => picked.includes(bandOf(v))).sort(cmpVer);
  return vs.length ? { from, to, versions: [vs[0], vs[vs.length - 1]] } : { from, to };
}
/** I 的 inRange（期間看 started、含版本段）再去掉還沒落地（ended 是 null）的任務。 */
export const landed = (ts: ReviewTask[], r: Range): ReviewTask[] => inRange(ts, r).filter((t) => t.ended != null);
/** 往前推一段等長的期間：「前期」。 */
export const before = (r: Range): Range => ({ ...r, from: r.from - (r.to - r.from + 1), to: r.from - 1 });

export type Agg = 'median' | 'mean' | 'sum';
export const AGG_WORD: Record<Agg, string> = { median: '中位數', mean: '平均', sum: '合計' };
/** 同一指標全頁一種算法：照 review.json 的 metrics，沒列到的用中位數。 */
export const aggOf = (data: ReviewData, key: string): Agg => data.metrics.find((m) => m.key === key)?.agg ?? 'median';
export function agg(a: Agg, xs: number[]): number | null {
  if (!xs.length) return null;
  if (a === 'median') return median(xs);
  const s = xs.reduce((x, y) => x + y, 0);
  return a === 'sum' ? s : s / xs.length;
}
export type Metric = { key: 'usd' | 'ms' | 'gateWaitMs' | 'backs'; label: string; icon: typeof Coins; rate?: boolean; hint: string };
export const METRICS: Metric[] = [
  { key: 'usd', label: '$/任務', icon: Coins, hint: '主 session 加全部 subagent' },
  { key: 'ms', label: '時長', icon: Timer, hint: '開始到 land，含等你的時間' },
  { key: 'gateWaitMs', label: 'gate 等你', icon: Hourglass, hint: 'gate 停著等你回答的時間' },
  { key: 'backs', label: '退回率', icon: Undo2, rate: true, hint: '有退回上一站的任務比例' },
];
export const PANEL_OF: Record<Metric['key'], string> = { usd: 'pn-cost-task', ms: 'pn-duration', gateWaitMs: 'pn-gate-wait', backs: 'pn-back-rate' };
/** 一個任務在這個指標的值：沒量到花費（priced: false）或沒有 gate 等待（null）是 null，不進任何算法。 */
export function valueOf(m: Metric, t: ReviewTask): number | null {
  if (m.key === 'usd') return t.priced ? t.usd : null;
  return t[m.key];
}
export function stat(m: Metric, ts: ReviewTask[], a: Agg): { v: number | null; n: number } {
  if (m.rate) return { v: ts.length ? ts.filter((t) => t.backs > 0).length / ts.length : null, n: ts.length };
  const xs = ts.map((t) => valueOf(m, t)).filter((v): v is number => v != null);
  return { v: agg(a, xs), n: xs.length };
}
export function fmt(m: Metric, v: number | null): string {
  if (v == null) return '—';
  if (m.rate) return Math.round(v * 100) + '%';
  if (m.key === 'usd') return '$' + (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
  return v < 36e5 ? Math.round(v / 6e4) + ' 分' : (v / 36e5).toFixed(1) + ' 時';
}
/** 四個指標都是越低越好：比率是差幾點，其餘是幾 %。 */
export function delta(m: Metric, cur: number | null, prev: number | null): number | null {
  if (cur == null || prev == null) return null;
  return m.rate ? cur - prev : prev ? cur / prev - 1 : null;
}
export const deltaText = (m: Metric, d: number) => (d >= 0 ? '+' : '−') + Math.abs(Math.round(d * 100)) + (m.rate ? ' 點' : '%');
export const toneOfDelta = (d: number | null): 'good' | 'bad' | 'flat' => (d == null || Math.abs(d) < 0.05 ? 'flat' : d < 0 ? 'good' : 'bad');

/** 每條版本線從它第一個版本的 commit 日起，到下一條開始為止，裁在 range 裡。 */
export function bandsOf(versions: ReviewData['versions'], r: Range): Array<{ band: string; start: number; end: number }> {
  const first = new Map<string, number>();
  for (const v of versions) { const b = bandOf(v.version); if (!first.has(b) || v.date < first.get(b)!) first.set(b, v.date); }
  const xs = [...first].sort((p, q) => p[1] - q[1]);
  return xs.map(([band, s], i) => ({ band, start: Math.max(s, r.from), end: Math.min(i + 1 < xs.length ? xs[i + 1][1] : r.to, r.to) })).filter((b) => b.end > b.start);
}

export type Insight = { key: string; tone: 'good' | 'bad' | 'flat'; text: string; n: string; to: { tab: TabKey; focus?: string; drill?: string } };
/** 總覽的重點：每句都從同一份任務算，帶 n（任務數），箭頭連到證明它的那張圖。 */
export function insights(m: Metric, data: ReviewData, r: Range): Insight[] {
  const a = aggOf(data, m.key);
  const cur = landed(data.tasks, r), prev = landed(data.tasks, before(r));
  const out: Insight[] = [];
  const add = (tone: Insight['tone'], text: string, n: string, to: Insight['to']) => out.push({ key: m.key + '-' + out.length, tone, text, n, to });
  const panel = PANEL_OF[m.key];
  const bands = [...new Set(cur.map((t) => (t.version ? bandOf(t.version) : '')).filter(Boolean))].sort(bandCmp).reverse();
  for (const b of bands) {
    const after = cur.filter((t) => t.version && bandCmp(bandOf(t.version), b) >= 0), bef = cur.filter((t) => !after.includes(t));
    const x = stat(m, after, a), y = stat(m, bef, a), d = delta(m, x.v, y.v);
    if (x.n >= 5 && bef.length && d != null) { add(toneOfDelta(d), b + ' 之後 ' + m.label + ' ' + deltaText(m, d), 'n=' + x.n + ' 對 ' + y.n, m.rate ? { tab: 'dashboard', focus: panel } : { tab: 'dashboard', drill: m.key }); break; }
  }
  const x = stat(m, cur, a), y = stat(m, prev, a), d = delta(m, x.v, y.v);
  if (d != null) add(toneOfDelta(d), '本期 ' + m.label + ' ' + fmt(m, x.v) + '，前期 ' + fmt(m, y.v), 'n=' + x.n + ' 對 ' + y.n, { tab: 'dashboard', focus: panel });
  if (m.key === 'usd') {
    const unpriced = cur.filter((t) => !t.priced).length;
    // 證據：探索分頁把任務逐筆列出，沒量到花費的那幾筆值是空的（I 的 valueOf 回 null）。
    if (unpriced) add('flat', unpriced + ' 個任務沒有花費明細，不計入', 'n=' + unpriced + ' / ' + cur.length, { tab: 'explore' });
    const priced = cur.filter((t) => t.priced), total = priced.reduce((s, t) => s + t.usd, 0);
    if (total > 0) {
      const by = new Map<string, number>(), st = new Map<string, number>();
      let main = 0;
      for (const t of priced) for (const s of t.stages) {
        main += s.mainUsd;
        st.set(s.stage, (st.get(s.stage) ?? 0) + s.usd);
        for (const [k, u] of Object.entries(s.types)) by.set(k, (by.get(k) ?? 0) + u);
      }
      const pc = (u: number) => Math.round((100 * u) / total) + '%';
      const n = 'n=' + priced.length + ' 任務 · $' + Math.round(total).toLocaleString('en-US');
      const top = [...by].sort((p, q) => q[1] - p[1])[0], stg = [...st].sort((p, q) => q[1] - p[1])[0];
      if (top) add('flat', '最貴的 subagent 是 ' + top[0] + '，佔 ' + pc(top[1]), n, { tab: 'explore' });
      add('flat', '主 session 自己佔 ' + pc(main), n, { tab: 'explore' });
      if (stg) add('flat', stg[0] + ' 站佔 ' + pc(stg[1]), n, { tab: 'spend' });
    }
  }
  if (m.rate) add('flat', '退回兩次以上的任務 ' + cur.filter((t) => t.backs >= 2).length + ' 個', 'n=' + cur.length, { tab: 'explore' });
  else {
    const vs = cur.filter((t) => valueOf(m, t) != null);
    if (vs.length) { const t = vs.reduce((p, q) => (valueOf(m, q)! > valueOf(m, p)! ? q : p)); add('flat', '最高一筆 ' + fmt(m, valueOf(m, t)) + '：' + t.task + '（' + (t.version ?? '沒有版本') + '）', 'n=' + vs.length, { tab: 'spend' }); }
  }
  return out;
}

/** 子分頁的網址：只帶共用的篩選鍵，加上這次要的（focus、drill、from、ins）。 */
export function reviewHref(tab: TabKey, q: URLSearchParams, extra: Record<string, string> = {}): string {
  const out = new URLSearchParams();
  for (const k of SHARED) { const v = q.get(k); if (v) out.set(k, v); }
  for (const [k, v] of Object.entries(extra)) out.set(k, v);
  const s = out.toString();
  return hrefOf('review', undefined, tab) + (s ? '?' + s : '');
}

type Load = { st: 'loading' } | { st: 'error'; why: string; at: number | null } | { st: 'ok'; data: ReviewData; at: number };
function useReview() {
  const [s, setS] = useState<Load>({ st: 'loading' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    void fetchReview().then((g) => {
      if (!live) return;
      setS((prev) => {
        if (g.ok && Array.isArray(g.data?.tasks)) return { st: 'ok', data: g.data, at: Date.now() };
        const why = g.ok ? '回應裡沒有 tasks' : g.status ? 'station 回了 ' + g.status + '（' + g.why + '）' : '連不上 station serve';
        return { st: 'error', why, at: prev.st === 'loading' ? null : prev.at };
      });
    });
    return () => { live = false; };
  }, [tick]);
  return [s, () => setTick((n) => n + 1)] as const;
}

const stamp = (t: number) => { const d = new Date(t), z = (n: number) => String(n).padStart(2, '0'); return z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); };
const COV = '依 agent 類型的花費只在 transcript 還在時拆得出來；其餘任務只剩每站的合計。';

function SubNav({ tab, q, data, go }: { tab: TabKey; q: URLSearchParams; data: ReviewData | null; go(h: string): void }) {
  const [open, setOpen] = useState<'ver' | 'cal' | null>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); document.getElementById(open === 'ver' ? 'rv-ver-btn' : 'rv-cal-btn')?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const p = q.get('p') ?? '30d';
  const picked = (q.get('v') ?? '').split(',').filter(Boolean);
  const bands = data ? [...new Set(data.versions.map((x) => bandOf(x.version)))].sort(bandCmp).reverse() : [];
  const set = (kv: Record<string, string | null>) => {
    const n = new URLSearchParams(q);
    for (const [k, v] of Object.entries(kv)) if (v == null) n.delete(k); else n.set(k, v);
    go(reviewHref(tab, n));
  };
  const label = !picked.length ? '全部版本' : picked.length === 1 ? picked[0] : [...picked].sort(bandCmp).reverse()[0] + ' 等 ' + picked.length + ' 條';
  const done = data ? data.tasks.filter((t) => t.ended != null) : [];
  const covered = done.filter((t) => t.stages.every((s) => s.agentUsd === 0 || Object.keys(s.types).length > 0)).length;
  const shared = TABS.find((t) => t.key === tab)?.shared;
  return (
    <div className="rv-sub" data-block="rv-subnav">
      <nav className="rv-tabs" aria-label="回顧的子分頁">
        {TABS.map((t) => <a key={t.key} className="rv-tab" data-action="sub-tab" href={reviewHref(t.key, q)} aria-current={t.key === tab ? 'page' : undefined}><t.icon aria-hidden="true" /><span>{t.label}</span></a>)}
      </nav>
      <span className="rv-sp" />
      {shared && (
        <>
          <div className="rv-pop-at">
            <button id="rv-ver-btn" type="button" className="rv-chip" data-action="version-filter" aria-haspopup="listbox" aria-expanded={open === 'ver'} aria-controls="rv-ver" title="版本線，子分頁共用" onClick={() => setOpen(open === 'ver' ? null : 'ver')}><Tag aria-hidden="true" /><span>{label}</span><ChevronDown aria-hidden="true" /></button>
            {open === 'ver' && (
              <div className="rv-pop" id="rv-ver" role="listbox" aria-label="版本線" aria-multiselectable="true">
                <button type="button" role="option" className="rv-opt" aria-selected={!picked.length} data-action="version-all" onClick={() => set({ v: null })}><Check aria-hidden="true" className="rv-ck" />全部版本</button>
                {bands.map((b) => <button key={b} type="button" role="option" className="rv-opt" aria-selected={picked.includes(b)} data-action="version-pick" onClick={() => set({ v: (picked.includes(b) ? picked.filter((x) => x !== b) : [...picked, b]).join(',') || null })}><Check aria-hidden="true" className="rv-ck" /><span className="tabular-nums">{b}</span></button>)}
              </div>
            )}
          </div>
          <div className="rv-pop-at">
            <div className="rv-seg" role="group" aria-label="期間，子分頁共用">
              {Object.keys(PERIODS).map((k) => <button key={k} type="button" data-action="set-period" aria-pressed={p === k} onClick={() => set({ p: k, from: null, to: null })}>{k}</button>)}
              <button id="rv-cal-btn" type="button" data-action="set-period" aria-pressed={p === 'custom'} aria-expanded={open === 'cal'} aria-label="自訂期間" title="自訂期間" onClick={() => setOpen(open === 'cal' ? null : 'cal')}><Calendar aria-hidden="true" /></button>
            </div>
            {open === 'cal' && (
              <form className="rv-pop rv-cal" aria-label="自訂期間" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); set({ p: 'custom', from: String(f.get('from')), to: String(f.get('to')) }); setOpen(null); }}>
                <label>從 <input type="date" name="from" required defaultValue={q.get('from') ?? ''} /></label>
                <label>到 <input type="date" name="to" required defaultValue={q.get('to') ?? ''} /></label>
                <button type="submit" className="rv-chip" data-action="apply-period">套用</button>
              </form>
            )}
          </div>
          {data && <span className="rv-cov" title={COV}><Database aria-hidden="true" /><span>明細涵蓋 <b className="tabular-nums">{covered}/{done.length}</b> 任務</span><span className="sr-only">{COV}</span></span>}
        </>
      )}
    </div>
  );
}

function Status({ s, retry }: { s: Exclude<Load, { st: 'ok' }>; retry(): void }) {
  if (s.st === 'loading') return <div className="rv-state" data-state="loading" aria-busy="true"><span className="rv-skel" /><span className="sr-only">讀取回顧紀錄</span></div>;
  return (
    <div className="rv-state" data-state="error" role="alert"><TriangleAlert aria-hidden="true" /><span>讀不到回顧紀錄：{s.why}。{s.at ? '圖停在 ' + stamp(s.at) + '；' : ''}確認 station serve 在跑，再讀一次。</span><button type="button" className="rv-chip" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新讀取紀錄</button></div>
  );
}

const W = 960, H = 300, L = 56, R = 12, TP = 30, B = 28;
function Hero({ m, a, tasks, versions, range }: { m: Metric; a: Agg; tasks: ReviewTask[]; versions: ReviewData['versions']; range: Range }) {
  const span = range.to - range.from || 1;
  const x = (t: number) => L + ((W - L - R) * (Math.min(Math.max(t, range.from), range.to) - range.from)) / span;
  const pts = tasks.filter((t) => valueOf(m, t) != null), val = (t: ReviewTask) => valueOf(m, t)!;
  const vals = pts.map(val).sort((p, q) => p - q);
  const top = m.rate ? 1 : Math.max((vals[Math.floor(vals.length * 0.95)] ?? 1) * 1.1, 1e-9);
  const y = (v: number) => H - B - ((H - B - TP) * Math.min(v, top)) / top;
  const bands = bandsOf(versions, range);
  return (
    <svg className="rv-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={m.label + '，每個點一個落地任務，橫線是每條版本線的' + AGG_WORD[a] + '，豎線是發版'}>
      {bands.map((b, i) => <rect key={'b' + b.band} className="rv-band" data-alt={i % 2 ? '' : undefined} x={x(b.start)} y={TP} width={x(b.end) - x(b.start)} height={H - B - TP} />)}
      {[0, 1, 2, 3, 4].map((i) => { const v = (top * i) / 4; return <g key={'g' + i}><line className="rv-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="rv-ax" x={L - 8} y={y(v) + 4} textAnchor="end">{fmt(m, v)}</text></g>; })}
      {bands.map((b) => <g key={'r' + b.band}><line className="rv-rel" x1={x(b.start)} x2={x(b.start)} y1={TP - 6} y2={H - B} />{x(b.end) - x(b.start) >= 40 && <text className="rv-ax" x={x(b.start) + 4} y={TP - 10}>{b.band}</text>}</g>)}
      {!m.rate && pts.map((t, i) => <circle key={'d' + i} className="rv-dot" cx={x(t.ended!)} cy={y(val(t))} r={4}><title>{t.task + ' · ' + (t.version ?? '沒有版本') + ' · ' + fmt(m, val(t))}</title></circle>)}
      {bands.map((b) => {
        const st = stat(m, tasks.filter((t) => t.version && bandOf(t.version) === b.band), a);
        return st.v == null || !st.n ? null : <line key={'m' + b.band} className="rv-med" x1={x(b.start) + 2} x2={x(b.end) - 2} y1={y(st.v)} y2={y(st.v)}><title>{b.band + ' · ' + AGG_WORD[a] + ' ' + fmt(m, st.v) + ' · n=' + st.n}</title></line>;
      })}
    </svg>
  );
}

function Overview({ data, range, q }: { data: ReviewData; range: Range; q: URLSearchParams }) {
  const hot = q.get('ins');
  const [mk, setMk] = useState<Metric['key']>(() => METRICS.find((m) => hot?.startsWith(m.key + '-'))?.key ?? 'usd');
  const m = METRICS.find((x) => x.key === mk)!;
  const cur = landed(data.tasks, range), prev = landed(data.tasks, before(range));
  const list = insights(m, data, range);
  useEffect(() => { if (hot) document.querySelector('[data-ins="' + hot + '"]')?.scrollIntoView?.({ block: 'center' }); }, [hot]);
  return (
    <div className="rv-ov" data-block="rv-overview">
      <div className="rv-metrics" role="group" aria-label="指標，按一個換成大圖" data-block="rv-metrics">
        {METRICS.map((x) => {
          const a = aggOf(data, x.key), c = stat(x, cur, a), b = stat(x, prev, a), d = delta(x, c.v, b.v);
          const D = d == null ? Minus : d < 0 ? TrendingDown : TrendingUp;
          return (
            <button key={x.key} type="button" className="rv-m" data-action="pick-metric" aria-pressed={x.key === mk} title={AGG_WORD[a] + '，' + x.hint} onClick={() => setMk(x.key)}>
              <span className="rv-m-l"><x.icon aria-hidden="true" />{x.label}</span>
              <span className="rv-m-v tabular-nums">{fmt(x, c.v)}</span>
              <span className="rv-m-d">{d != null && <span className="rv-delta" data-tone={toneOfDelta(d)}><D aria-hidden="true" />{deltaText(x, d)}</span>}<span className="tabular-nums">n={c.n}/{b.n}</span></span>
            </button>
          );
        })}
        {data.missing.map((k) => (
          <div key={k} className="rv-m" aria-disabled="true" title={k + ' 還沒有記錄，收集後才能畫'}><span className="rv-m-l"><CircleDashed aria-hidden="true" />{k}</span><span className="rv-m-v">—</span><span className="rv-tag">未收集</span></div>
        ))}
      </div>
      {cur.length ? (
        <section className="rv-hero" aria-label="大圖與重點">
          <div className="rv-chart" data-block="rv-chart"><Hero m={m} a={aggOf(data, m.key)} tasks={cur} versions={data.versions} range={range} /></div>
          <div className="rv-ins" data-block="rv-insights">
            <h2 className="rv-h2">重點</h2>
            <ul>
              {list.map((x) => (
                <li key={x.key} data-ins={x.key} data-tone={x.tone} data-hot={x.key === hot ? '' : undefined}>
                  <span className="rv-in-t">{x.text}<span className="rv-in-n tabular-nums">{x.n}</span></span>
                  <a className="rv-ev" data-action="open-insight" title="看依據" aria-label={'看依據：' + x.text} href={reviewHref(x.to.tab, q, { ...(x.to.focus ? { focus: x.to.focus } : {}), ...(x.to.drill ? { drill: x.to.drill } : {}), from: x.key })}><ArrowUpRight aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : <p className="rv-state" data-state="empty"><Inbox aria-hidden="true" />這段期間沒有落地的任務。把期間拉長，或把版本切回全部。</p>}
    </div>
  );
}

function WeeklyTab({ p }: { p: PageProps }) {
  const w = useWeekly(p.route.query.get('until'));
  return <WeeklyPane w={w} nonce={typeof p.data?.nonce === 'string' ? p.data.nonce : ''} />;
}

// 每個子分頁畫好時各有一個就緒 block（rv-<tab>），L 的 render.json 等它出現。
function pane(tab: TabKey, s: Load, retry: () => void, range: Range, p: PageProps): ReactNode {
  if (tab === 'weekly') return <div data-block="rv-weekly"><WeeklyTab p={p} /></div>;
  // 舊 Docs 讀 route.parts 與 query.health；health=1 是文件健康的寬卡。
  if (tab === 'health') return <div data-block="rv-health"><Docs {...p} route={{ ...p.route, parts: [], query: new URLSearchParams('health=1') } as unknown as PageProps['route']} /></div>;
  if (s.st !== 'ok') return <Status s={s} retry={retry} />;
  if (tab === 'explore') return <div data-block="rv-explore"><Explore data={s.data} range={range} /></div>;
  if (tab === 'spend') return <div data-block="rv-spend"><SpendTab data={s.data} range={range} page={p} /></div>;
  if (!s.data.tasks.some((t) => t.ended != null)) {
    return <div className="rv-state" data-state="empty" data-block={tab === 'dashboard' ? 'rv-dashboard' : 'rv-overview'}><CircleDashed aria-hidden="true" /><span>還沒有任務走到 land。完成第一個任務後，這裡會畫出它。</span><a className="rv-chip" href={hrefOf('work')} data-action="open-work"><SquareTerminal aria-hidden="true" />去工作頁開一個任務</a></div>;
  }
  return <Overview data={s.data} range={range} q={p.route.query} />;
}

export function Review(p: PageProps) {
  const tab: TabKey = TABS.find((t) => t.key === p.route.tab)?.key ?? 'overview';
  const [s, retry] = useReview();
  const data = s.st === 'ok' ? s.data : null;
  const qs = p.route.query.toString(), today = dayStart(p.now);
  const range = useMemo(() => rangeOf(new URLSearchParams(qs), data?.versions ?? [], today), [qs, data, today]);
  return (
    <div className="rv-page" data-block="review">
      <SubNav tab={tab} q={p.route.query} data={data} go={p.go} />
      <div className="rv-body">{pane(tab, s, retry, range, p)}</div>
    </div>
  );
}
