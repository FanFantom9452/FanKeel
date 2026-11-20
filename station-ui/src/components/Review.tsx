// station-ui/src/components/Review.tsx — 回顧頁（spec §5，review-final.html）：子分頁 總覽／儀表板／探索／花費共用期間與版本段，
// 週報、文件健康也在這頁。篩選放在 hash 的 query（p、from、to、v），換子分頁時跟著走；資料經 fetchReview 讀 GET /station/review.json，不進 3 秒輪詢。
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, Bot, Calendar, Check, ChevronDown, CircleDashed, Coins, CornerDownLeft, Cpu, Database, HeartPulse, Hourglass, Inbox, LayoutDashboard, LayoutGrid, Maximize2, Minus, Newspaper, PackageCheck, RefreshCw, SquareTerminal, Tag, Telescope, Timer, TrendingDown, TrendingUp, TriangleAlert, Undo2 } from 'lucide-react';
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
  { key: 'dashboard', label: '儀表板', icon: LayoutGrid, shared: true },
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

/** 子分頁的網址：只帶共用的篩選鍵，加上這次要的（focus、drill、ins）。 */
export function reviewHref(tab: TabKey, q: URLSearchParams, extra: Record<string, string> = {}): string {
  const out = new URLSearchParams();
  for (const k of SHARED) { const v = q.get(k); if (v) out.set(k, v); }
  for (const [k, v] of Object.entries(extra)) out.set(k, v);
  const s = out.toString();
  return hrefOf('review', undefined, tab) + (s ? '?' + s : '');
}

type Load = { st: 'loading' } | { st: 'error'; why: string } | { st: 'ok'; data: ReviewData };
function useReview() {
  const [s, setS] = useState<Load>({ st: 'loading' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    void fetchReview().then((g) => {
      if (!live) return;
      if (g.ok && Array.isArray(g.data?.tasks)) setS({ st: 'ok', data: g.data });
      else setS({ st: 'error', why: g.ok ? '回應裡沒有 tasks' : g.status ? 'station 回了 ' + g.status + '（' + g.why + '）' : '連不上 station serve' });
    });
    return () => { live = false; };
  }, [tick]);
  return [s, () => setTick((n) => n + 1)] as const;
}

const COV = '依 agent 類型的花費只在 transcript 還在時拆得出來；其餘任務只剩每站的合計。';

// 量最後一個分頁的右緣，不用 scrollWidth：窄螢幕的 › 本身是 32px 的 flex 項，分頁剛好放得下時它也會讓列捲動，› 就在什麼都沒藏時出現。
const hasMore = (el: HTMLElement) => { const t = el.lastElementChild; return !!t && t.getBoundingClientRect().right > el.getBoundingClientRect().left + el.clientLeft + el.clientWidth + 1; };

function SubNav({ tab, q, data, go }: { tab: TabKey; q: URLSearchParams; data: ReviewData | null; go(h: string): void }) {
  const [open, setOpen] = useState<'ver' | 'cal' | null>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); document.getElementById(open === 'ver' ? 'rv-ver-btn' : 'rv-cal-btn')?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  // 412 寬分頁列橫捲：週報、文件健康在畫面外，進到那頁時把它捲進來。
  useEffect(() => { document.querySelector('.rv-tab[aria-current="page"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, [tab]);
  // 右緣的 › 只在還有分頁捲在畫面外時出現（Review.css 窄螢幕段）。
  const [more, setMore] = useState(false);
  const tabsRef = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    setMore(hasMore(el));
    if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(() => setMore(hasMore(el)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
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
      <nav ref={tabsRef} className="rv-tabs" aria-label="回顧的子分頁" data-more={more ? '' : undefined} onScroll={(e) => setMore(hasMore(e.currentTarget))}>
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
    <div className="rv-state" data-state="error" role="alert"><TriangleAlert aria-hidden="true" /><span>讀不到回顧紀錄：{s.why}。確認 station serve 在跑，再讀一次。</span><button type="button" className="rv-chip" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新讀取紀錄</button></div>
  );
}

/** 圖照自己在畫面上的寬度畫（viewBox 寬 = 像素寬）：固定寬的 viewBox 在 412 寬會縮到一半以下，11px 的軸字只剩 5px。量不到（還沒排版、jsdom）時用 fallback。 */
function useBoxWidth(fallback: number) {
  const [w, setW] = useState(0);
  // callback ref：單一面板的圖會在換期間後才出現（先是空狀態），一次性的 effect 量不到它。
  const ref = useCallback((el: SVGSVGElement | null) => {
    if (!el) return;
    const m = () => setW(Math.round(el.getBoundingClientRect().width));
    m();
    if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(m);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, w || fallback] as const;
}

const H = 300, L = 56, R = 12, TP = 30, B = 28;
function Hero({ m, a, tasks, versions, range }: { m: Metric; a: Agg; tasks: ReviewTask[]; versions: ReviewData['versions']; range: Range }) {
  const [ref, W] = useBoxWidth(960);
  const span = range.to - range.from || 1;
  const x = (t: number) => L + ((W - L - R) * (Math.min(Math.max(t, range.from), range.to) - range.from)) / span;
  const pts = tasks.filter((t) => valueOf(m, t) != null), val = (t: ReviewTask) => valueOf(m, t)!;
  const vals = pts.map(val).sort((p, q) => p - q);
  const top = m.rate ? 1 : Math.max((vals[Math.floor(vals.length * 0.95)] ?? 1) * 1.1, 1e-9);
  const y = (v: number) => H - B - ((H - B - TP) * Math.min(v, top)) / top;
  const bands = bandsOf(versions, range);
  // 同儀表板：日期字約 30px 寬，隔 7、14… 天標一次，相鄰兩個至少 40px。
  const days = Math.round(span / DAY), every = 7 * Math.max(1, Math.ceil((40 * days) / (7 * (W - L - R))));
  return (
    <svg ref={ref} className="rv-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={m.label + '，每個點一個落地任務，橫線是每條版本線的' + AGG_WORD[a] + '，豎線是發版'}>
      {bands.map((b, i) => <rect key={'b' + b.band} className="rv-band" data-alt={i % 2 ? '' : undefined} x={x(b.start)} y={TP} width={x(b.end) - x(b.start)} height={H - B - TP} />)}
      {[0, 1, 2, 3, 4].map((i) => { const v = (top * i) / 4; return <g key={'g' + i}><line className="rv-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />{(m.rate || vals.some((z) => z > 0)) && <text className="rv-ax" x={L - 8} y={y(v) + 4} textAnchor="end">{fmt(m, v)}</text>}</g>; })}
      {Array.from({ length: Math.ceil(days / every) }, (_, k) => range.from + k * every * DAY).map((t) => <text key={'x' + t} className="rv-ax" x={x(t + DAY / 2)} y={H - 8} textAnchor="middle">{md(t)}</text>)}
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
                  <a className="rv-ev" data-action="open-insight" title="看依據" aria-label={'看依據：' + x.text} href={reviewHref(x.to.tab, q, { ...(x.to.focus ? { focus: x.to.focus } : {}), ...(x.to.drill ? { drill: x.to.drill } : {}), ins: x.key })}><ArrowUpRight aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : <p className="rv-state" data-state="empty"><Inbox aria-hidden="true" />這段期間沒有落地的任務。把期間拉長，或把版本切回全部。</p>}
    </div>
  );
}

// ---- 儀表板（review-R1.html）：統計磚、面板一格一題、共用準星、豎線是發版；一個面板可放滿寬依版本線拆 ----
export const MAX_DAYS = 120;
export function daysOf(tasks: ReviewTask[], r: Range): Array<{ t: number; ts: ReviewTask[] }> {
  // 一格一天最多 120 格：期間更長時只畫最後 120 天，更早落地的不進圖（統計磚照算整段）。
  const all = Math.max(0, Math.floor((r.to - r.from) / DAY) + 1), n = Math.min(all, MAX_DAYS), s = r.from + (all - n) * DAY;
  const out = Array.from({ length: n }, (_, i) => ({ t: s + i * DAY, ts: [] as ReviewTask[] }));
  // inRange 看 started，期間後才落地的任務放進最後一天。
  for (const k of tasks) { const i = Math.floor((k.ended! - s) / DAY); if (i >= 0 && n) out[Math.min(n - 1, i)].ts.push(k); }
  return out;
}
const q90 = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.9))] : null; };
const MAIN = '主 session';
/** 每種 agent 類型（含主 session）在這些任務花了多少：次數是用到它的任務數，p50／p90 是每個任務的花費。沒量到花費（priced: false）的任務不算，同總覽。 */
export function byType(ts: ReviewTask[]) {
  const m = new Map<string, Array<{ usd: number; task: string }>>();
  for (const t of ts.filter((x) => x.priced)) {
    const per = new Map<string, number>();
    for (const s of t.stages) { per.set(MAIN, (per.get(MAIN) ?? 0) + s.mainUsd); for (const [k, u] of Object.entries(s.types)) per.set(k, (per.get(k) ?? 0) + u); }
    for (const [k, u] of per) if (u > 0) { if (!m.has(k)) m.set(k, []); m.get(k)!.push({ usd: u, task: t.task }); }
  }
  return [...m].map(([type, xs]) => ({ type, n: xs.length, tot: xs.reduce((s, x) => s + x.usd, 0), p50: median(xs.map((x) => x.usd))!, p90: q90(xs.map((x) => x.usd))!, max: xs.reduce((a, b) => (b.usd > a.usd ? b : a)) })).sort((a, b) => b.tot - a.tot);
}

type Series = Array<number | null>;
type Layer = { kind: 'line' | 'ghost' | 'bars'; v: Series } | { kind: 'band'; lo: Series; hi: Series } | { kind: 'stack'; layers: number[][] };
const niceMax = (v: number) => { if (v <= 0) return 1; const e = 10 ** Math.floor(Math.log10(v)); for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * e >= v) return k * e; return 10 * e; };
const md = (t: number) => { const d = new Date(t); return d.getMonth() + 1 + '/' + d.getDate(); };
const CL = 44, CR = 10, CT = 18, CB = 26;
// 色票逐個寫全名：拼字串的 rv- 前綴會讓 css-dead 把所有 rv-* class 當成有人用。
const STACK = ['rv-br rv-s1', 'rv-br rv-s2', 'rv-br rv-s3', 'rv-br rv-s4', 'rv-br rv-s5'];
const SWATCH = ['rv-sw rv-s1', 'rv-sw rv-s2', 'rv-sw rv-s3', 'rv-sw rv-s4', 'rv-sw rv-s5'];

const KEYS_ID = 'rv-dc-keys';
function DayChart({ days, layers, fy, at, pin, hover, live, marks, label, fw, h }: { days: number[]; layers: Layer[]; fy(v: number): string; at: number; pin(i: number): void; hover(i: number | null): void; live(on: boolean): void; marks: Array<{ i: number; label: string | null }>; label: string; fw: number; h: number }) {
  const [ref, w] = useBoxWidth(fw);
  const n = days.length, bw = (w - CL - CR) / n, x = (i: number) => CL + (i + 0.5) * bw;
  const clamp = (i: number) => Math.max(0, Math.min(n - 1, i));
  const dayAt = (e: { currentTarget: Element; clientX: number }) => { const r = e.currentTarget.getBoundingClientRect(); return r.width ? clamp(Math.floor((((e.clientX - r.left) / r.width) * w - CL) / bw)) : null; };
  // 日期字約 30px 寬：天數多、圖窄時隔 14、21… 天標一次，字才不疊在一起。
  const step = 7 * Math.max(1, Math.ceil(40 / (7 * bw)));
  const vals = layers.flatMap((l) => (l.kind === 'stack' ? days.map((_, i) => l.layers.reduce((s, v) => s + v[i], 0)) : l.kind === 'band' ? l.hi : l.v)).filter((v): v is number => v != null);
  const peak = Math.max(0, ...vals), top = niceMax(peak), base = h - CB;
  // 版本字約 30px 寬：發版擠在一起時從最新的往回，離上一個標字不到 40px 的只畫豎線。
  const named = new Set<number>();
  for (let k = marks.length - 1, last = Infinity; k >= 0; k--) if (marks[k].label && last - x(marks[k].i) >= 40) { named.add(k); last = x(marks[k].i); }
  const y = (v: number) => CT + (base - CT) * (1 - Math.min(v, top) / top);
  const path = (v: Series) => v.map((z, i) => (z == null ? '' : (i && v[i - 1] != null ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(z).toFixed(1))).join('');
  const bar = (i: number, a: number, b: number, cls: string, k: string) => <rect key={k} className={cls} x={x(i) - bw * 0.31} y={y(b)} width={Math.max(2, bw * 0.62)} height={Math.max(0.5, y(a) - y(b))} rx={1.5} />;
  return (
    <svg ref={ref} className="rv-svg rv-dc" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} tabIndex={0} aria-describedby={KEYS_ID} aria-keyshortcuts="ArrowLeft ArrowRight Home End Escape"
      onFocus={() => live(true)} onBlur={() => live(false)}
      onPointerMove={(e) => hover(dayAt(e))} onPointerLeave={() => hover(null)}
      onClick={(e) => { const i = dayAt(e); if (i != null) { hover(null); pin(i); } }}
      onKeyDown={(e) => { const i = ({ ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: n - 1, Escape: n - 1 } as Record<string, number | undefined>)[e.key]; if (typeof i === 'number') { e.preventDefault(); hover(null); pin(clamp(i)); } }}>
      {[0, 1, 2, 3, 4].map((k) => <g key={'g' + k}><line className="rv-grid" x1={CL} x2={w - CR} y1={y((top * k) / 4)} y2={y((top * k) / 4)} />{peak > 0 && <text className="rv-ax" x={CL - 6} y={y((top * k) / 4) + 4} textAnchor="end">{fy((top * k) / 4)}</text>}</g>)}
      {days.map((t, i) => (i % step ? null : <text key={'x' + i} className="rv-ax" x={x(i)} y={h - 6} textAnchor="middle">{md(t)}</text>))}
      {marks.map((m, k) => <g key={'r' + k}><line className={m.label ? 'rv-rel' : 'rv-tick'} x1={x(m.i)} x2={x(m.i)} y1={m.label ? CT - 4 : base - 6} y2={base} />{m.label && named.has(k) && <text className="rv-ax" x={x(m.i)} y={CT - 7} textAnchor="middle">{m.label}</text>}</g>)}
      {layers.map((l, k) => {
        if (l.kind === 'stack') return <g key={k}>{days.map((_, i) => { let s = 0; return l.layers.map((v, j) => { const a = s; s += v[i]; return v[i] > 0 ? bar(i, a, s, STACK[j % 5], i + '-' + j) : null; }); })}</g>;
        if (l.kind === 'band') return <g key={k}>{l.lo.map((v, i) => (v == null || l.hi[i] == null ? null : bar(i, v, l.hi[i]!, 'rv-bd', 'd' + i)))}</g>;
        if (l.kind === 'ghost') return <path key={k} className="rv-gh" d={path(l.v)} />;
        if (l.kind === 'line') return <g key={k}><path className="rv-ln" d={path(l.v)} />{l.v.map((v, i) => (v == null ? null : <circle key={i} className="rv-pt" cx={x(i)} cy={y(v)} r={2.5} />))}</g>;
        return <g key={k}>{l.v.map((v, i) => (v ? bar(i, 0, v, 'rv-br', 'b' + i) : null))}</g>;
      })}
      <line className="rv-xh" x1={x(at)} x2={x(at)} y1={CT} y2={base} />
    </svg>
  );
}

type PanelDef = { id: string; title: string; unit: string; icon: typeof Coins; span: 4 | 6 | 8; layers: Layer[]; fy(v: number): string; tip(i: number): string; legend?: string[]; drill?: Metric['key'] };

function Dashboard({ data, range, q }: { data: ReviewData; range: Range; q: URLSearchParams }) {
  const prevR = before(range);
  const cur = landed(data.tasks, range), prev = landed(data.tasks, prevR);
  const D = daysOf(cur, range), P = daysOf(prev, prevR);
  const [pinAt, setPin] = useState(D.length - 1);
  // 換成較短的期間時元件不重掛，準星會停在新期間沒有的那一天。
  const pin = Math.min(pinAt, D.length - 1);
  // 指標滑過是預覽，離開回到釘住的那天（review-R1.html）；讀出只在有焦點的那張圖是 live，方向鍵一按不會念六次。
  const [hover, setHover] = useState<number | null>(null), [live, setLive] = useState<string | null>(null);
  const at = Math.min(hover ?? pin, D.length - 1);
  const focus = q.get('focus'), ins = q.get('ins'), drill = METRICS.find((m) => m.key === q.get('drill') && !m.rate);
  useEffect(() => { if (focus) document.getElementById(focus)?.scrollIntoView?.({ block: 'start' }); }, [focus]);
  // 出處是總覽證據連結帶的 ins；from 是自訂期間的起日，拿來標出處會蓋掉期間。
  const back = ins ? <a className="rv-from" data-action="back-to-insight" href={reviewHref('overview', q, { ins })}><CornerDownLeft aria-hidden="true" />回到總覽這一句</a> : null;
  if (drill) return <Drill data={data} m={drill} tasks={cur} range={range} q={q} back={back} />;

  const M = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<Metric['key'], Metric>;
  const of = (days: typeof D, m: Metric) => days.map((d) => (d.ts.length ? stat(m, d.ts, aggOf(data, m.key)).v : null));
  const types = byType(cur), names = types.slice(0, 5).map((t) => t.type), paid = D.map((d) => d.ts.filter((t) => t.priced));
  const share = (t: ReviewTask, k: string) => t.stages.reduce((s, x) => s + (k === MAIN ? x.mainUsd : x.types[k] ?? 0), 0);
  const stack = [...names.map((k) => paid.map((ts) => ts.reduce((s, t) => s + share(t, k), 0))), paid.map((ts) => ts.reduce((s, t) => s + t.usd - names.reduce((z, k) => z + share(t, k), 0), 0))];
  const marks = data.versions.filter((v) => v.date >= D[0].t && v.date <= range.to).map((v, i, xs) => ({ i: Math.min(D.length - 1, Math.floor((v.date - D[0].t) / DAY)), label: !i || bandOf(xs[i - 1].version) !== bandOf(v.version) ? bandOf(v.version) : null }));
  const day = (i: number) => md(D[i].t) + ' · ' + D[i].ts.length + ' 個';
  const line = (m: Metric): Layer[] => [{ kind: 'ghost', v: of(P, m) }, { kind: m.rate ? 'bars' : 'line', v: of(D, m) }];
  const word = (m: Metric) => AGG_WORD[aggOf(data, m.key)];
  const gate90 = (d: (typeof D)[number]) => q90(d.ts.flatMap((t) => (t.gateWaitMs == null ? [] : [t.gateWaitMs])));
  const panels: PanelDef[] = [
    { id: 'pn-cost-task', title: '每個落地任務的花費', unit: '$ · ' + word(M.usd), icon: Coins, span: 6, layers: line(M.usd), fy: (v) => '$' + Math.round(v), tip: (i) => day(i) + ' · ' + fmt(M.usd, of(D, M.usd)[i]) + ' · 前期 ' + fmt(M.usd, of(P, M.usd)[i]), drill: 'usd' },
    { id: 'pn-duration', title: '每個落地任務的時長', unit: '小時 · ' + word(M.ms), icon: Timer, span: 6, layers: line(M.ms), fy: (v) => Math.round(v / 36e5) + 'h', tip: (i) => day(i) + ' · ' + fmt(M.ms, of(D, M.ms)[i]) + ' · 前期 ' + fmt(M.ms, of(P, M.ms)[i]), drill: 'ms' },
    { id: 'pn-agent-cost', title: '花費 · 依 agent 類型', unit: '$ / 天 · 疊加', icon: Bot, span: 8, layers: [{ kind: 'stack', layers: stack }], fy: (v) => '$' + Math.round(v), legend: [...names, '其他'], tip: (i) => md(D[i].t) + ' · ' + [...names, '其他'].map((k, j) => k + ' $' + stack[j][i].toFixed(2)).join(' · ') },
    { id: 'pn-gate-wait', title: 'gate 等你', unit: '小時 / 任務 · ' + word(M.gateWaitMs) + '–p90', icon: Hourglass, span: 4, layers: [{ kind: 'band', lo: of(D, M.gateWaitMs), hi: D.map(gate90) }, ...line(M.gateWaitMs)], fy: (v) => (v / 36e5).toFixed(1) + 'h', tip: (i) => day(i) + ' · ' + fmt(M.gateWaitMs, of(D, M.gateWaitMs)[i]) + ' · p90 ' + fmt(M.gateWaitMs, gate90(D[i])), drill: 'gateWaitMs' },
    { id: 'pn-back-rate', title: '退回前一站', unit: '% 的任務', icon: Undo2, span: 4, layers: line(M.backs), fy: (v) => Math.round(v * 100) + '%', tip: (i) => day(i) + ' · ' + fmt(M.backs, of(D, M.backs)[i]) },
    { id: 'pn-landed', title: '落地的任務', unit: '個 / 天', icon: PackageCheck, span: 4, layers: [{ kind: 'bars', v: D.map((d) => d.ts.length) }, { kind: 'ghost', v: P.map((d) => d.ts.length) }], fy: (v) => String(Math.round(v)), tip: (i) => day(i) + ' · 前期 ' + (P[i]?.ts.length ?? 0) + ' 個' },
  ];
  const usdOf = (ts: ReviewTask[]) => '$' + Math.round(ts.reduce((s, t) => s + (t.priced ? t.usd : 0), 0)).toLocaleString('en-US');
  const tiles = [
    { id: 'pn-agent-cost', icon: Coins, label: '總花費', v: usdOf(cur), d: '前期 ' + usdOf(prev), tone: 'flat' },
    { id: 'pn-landed', icon: PackageCheck, label: '落地', v: String(cur.length), d: '前期 ' + prev.length, tone: 'flat' },
    ...METRICS.map((m) => { const a = aggOf(data, m.key), c = stat(m, cur, a).v, b = stat(m, prev, a).v, d = delta(m, c, b); return { id: PANEL_OF[m.key], icon: m.icon, label: m.label, v: fmt(m, c), d: (d == null ? '' : deltaText(m, d) + ' · ') + '前期 ' + fmt(m, b), tone: toneOfDelta(d) }; }),
  ];
  const card = (id: string, span: number, head: ReactNode, body: ReactNode) => (
    <section key={id} id={id} className="rv-pn" data-span={span} data-block={id} data-target={focus === id ? '' : undefined} aria-labelledby={id + '-t'}>
      {focus === id && back}{head}{body}
    </section>
  );
  return (
    <div className="rv-dash" data-block="rv-dashboard">
      <div className="rv-stats" data-block="rv-stats">
        {tiles.map((t) => <a key={t.label} className="rv-st" href={reviewHref('dashboard', q, { focus: t.id })}><span className="rv-m-l"><t.icon aria-hidden="true" />{t.label}</span><span className="rv-m-v tabular-nums">{t.v}</span><span className="rv-delta" data-tone={t.tone}>{t.d}</span></a>)}
      </div>
      {D[0].t > range.from && <p className="rv-cut">期間超過 {MAX_DAYS} 天，圖只畫最後 {MAX_DAYS} 天；統計磚算整段。</p>}
      <p id={KEYS_ID} className="sr-only">左右鍵換一天，Home、End 到第一天、最後一天，Esc 回到最後一天；點一下圖釘住那一天。</p>
      {/* rv-grid 已是圖裡格線的 class，面板格用 rv-pgrid；就緒 block 仍叫 rv-grid。 */}
      <div className="rv-pgrid" data-block="rv-grid">
        {panels.map((p) => card(p.id, p.span,
          <header className="rv-pn-h"><p.icon aria-hidden="true" /><h3 id={p.id + '-t'}>{p.title}</h3><span className="rv-pn-u">{p.unit}</span><span className="rv-sp" />
            {p.drill && <a className="rv-ev" data-action="view-panel" href={reviewHref('dashboard', q, { drill: p.drill })} aria-label={p.title + '：放滿寬，依版本線拆'} title="放滿寬，依版本線拆"><Maximize2 aria-hidden="true" /></a>}</header>,
          <>
            {p.legend && <p className="rv-lgs">{p.legend.map((k, j) => <span key={k} className="rv-lg"><span className={SWATCH[j % 5]} aria-hidden="true" />{k}</span>)}</p>}
            <DayChart days={D.map((d) => d.t)} layers={p.layers} fy={p.fy} at={at} pin={setPin} hover={setHover} live={(on) => setLive(on ? p.id : null)} marks={marks} label={'每天' + p.title.replace(/^每個/, '')} fw={p.span * 90} h={196} />
            <p className="rv-tip" aria-live={live === p.id ? 'polite' : 'off'}>{p.tip(at)}</p>
          </>))}
        {card('pn-dispatch', 8, <header className="rv-pn-h"><Bot aria-hidden="true" /><h3 id="pn-dispatch-t">每種 agent 花多少</h3><span className="rv-pn-u">$ · 每個任務的 p50／p90</span></header>,
          <div className="rv-dt-wrap" tabIndex={0} role="region" aria-label="每種 agent 花多少，可橫捲">
            <table className="rv-dt"><thead><tr><th scope="col">類型</th><th scope="col">任務數</th><th scope="col">總計</th><th scope="col">p50</th><th scope="col">p90</th><th scope="col">最貴一筆</th></tr></thead>
              <tbody>{types.slice(0, 9).map((r) => <tr key={r.type}><th scope="row">{r.type}</th><td className="tabular-nums">{r.n}</td><td className="tabular-nums">${r.tot.toFixed(2)}</td><td className="tabular-nums">${r.p50.toFixed(2)}</td><td className="tabular-nums">${r.p90.toFixed(2)}</td><td className="rv-dt-max">${r.max.usd.toFixed(2)} {r.max.task}</td></tr>)}</tbody></table>
          </div>)}
        <div className="rv-gaps" data-span={4}>
          {card('pn-model-cost', 4, <header className="rv-pn-h"><Cpu aria-hidden="true" /><h3 id="pn-model-cost-t">花費 · 依模型</h3><span className="rv-sp" /><span className="rv-tag">未收集</span></header>, <p className="rv-gap-why">回顧資料只有每站主 session 與各 agent 類型的合計，沒有依模型拆。</p>)}
          {data.missing.map((k, i) => card('pn-gap-' + i, 4, <header className="rv-pn-h"><CircleDashed aria-hidden="true" /><h3 id={'pn-gap-' + i + '-t'}>{k}</h3><span className="rv-sp" /><span className="rv-tag">未收集</span></header>, <p className="rv-gap-why">{k} 沒有寫進 session 紀錄，畫不出來。</p>))}
        </div>
      </div>
    </div>
  );
}

function Drill({ data, m, tasks: all, range, q, back }: { data: ReviewData; m: Metric; tasks: ReviewTask[]; range: Range; q: URLSearchParams; back: ReactNode }) {
  const a = aggOf(data, m.key);
  const tasks = all.filter((t) => valueOf(m, t) != null), val = (t: ReviewTask) => valueOf(m, t)!;
  const keyOf = (t: ReviewTask) => (t.version ? bandOf(t.version) : '沒有版本');
  const rows = [...new Set(tasks.map(keyOf))].sort((p, r) => bandCmp(r, p)).map((b) => {
    const ts = tasks.filter((t) => keyOf(t) === b).sort((p, r) => p.ended! - r.ended!), v = ts.map(val);
    return { b, ts, min: Math.min(...v), mid: agg(a, v), max: Math.max(...v), last: v[v.length - 1] };
  });
  const [ref, DW] = useBoxWidth(1200), DH = 380, span = range.to - range.from || 1;
  const top = niceMax(Math.max(0, ...rows.map((r) => r.max)));
  const x = (t: number) => CL + ((DW - CL - CR) * (Math.min(t, range.to) - range.from)) / span, y = (v: number) => CT + (DH - CT - CB) * (1 - v / top);
  const k = (i: number) => (rows.length > 1 ? 1 - i / (rows.length - 1) : 1);
  return (
    <div className="rv-dash" data-block="rv-dashboard" data-view="drill">
      <div className="rv-pn-h"><a className="rv-ev" href={reviewHref('dashboard', q)} aria-label="回到儀表板" title="回到儀表板"><ArrowLeft aria-hidden="true" /></a><h2 className="rv-h2">{m.label}，依版本線拆</h2><span className="rv-pn-u">{AGG_WORD[a]}</span></div>
      <section className="rv-pn" data-target={back ? '' : undefined} aria-label={m.label + '依版本線拆'}>
        {back}
        {rows.length ? <svg ref={ref} className="rv-svg" viewBox={`0 0 ${DW} ${DH}`} role="img" aria-label={'每個落地任務的' + m.label + '，依版本線拆成 ' + rows.length + ' 條'}>
          {[0, 1, 2, 3, 4].map((i) => <g key={'g' + i}><line className="rv-grid" x1={CL} x2={DW - CR} y1={y((top * i) / 4)} y2={y((top * i) / 4)} /><text className="rv-ax" x={CL - 6} y={y((top * i) / 4) + 4} textAnchor="end">{fmt(m, (top * i) / 4)}</text></g>)}
          {rows.map((r, i) => <g key={r.b} className="rv-trg" style={{ '--k': k(i) } as CSSProperties}>
            {r.ts.length > 1 && <path className="rv-tln" d={'M' + r.ts.map((t) => x(t.ended!).toFixed(1) + ' ' + y(val(t)).toFixed(1)).join('L')} />}
            {r.ts.map((t, j) => <circle key={j} className="rv-tdot" cx={x(t.ended!)} cy={y(val(t))} r={3.5}><title>{t.task + ' · ' + (t.version ?? '') + ' · ' + fmt(m, val(t))}</title></circle>)}
          </g>)}
        </svg> : <p className="rv-state" data-state="empty"><Inbox aria-hidden="true" />這段期間沒有落地任務量到「{m.label}」，沒有東西可拆。把期間拉長，或把版本切回全部。</p>}
      </section>
      {rows.length > 0 && <div className="rv-dt-wrap" tabIndex={0} role="region" aria-label={m.label + '依版本線，可橫捲'}>
        <table className="rv-dt">
          <thead><tr><th scope="col">版本線</th><th scope="col">任務</th><th scope="col">min</th><th scope="col">{AGG_WORD[a]}</th><th scope="col">max</th><th scope="col">最後一個</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.b}><th scope="row"><span className="rv-sw rv-trg" style={{ '--k': k(i) } as CSSProperties} aria-hidden="true" />{r.b}</th><td className="tabular-nums">{r.ts.length}</td><td className="tabular-nums">{fmt(m, r.min)}</td><td className="tabular-nums">{fmt(m, r.mid)}</td><td className="tabular-nums">{fmt(m, r.max)}</td><td className="tabular-nums">{fmt(m, r.last)}</td></tr>)}</tbody>
        </table>
      </div>}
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
  if (tab === 'dashboard') return <Dashboard data={s.data} range={range} q={p.route.query} />;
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
