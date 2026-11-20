// station-ui/src/components/Explore.tsx — 回顧 › 探索（review-final.html f3）：左邊組查詢（指標、拆開看、篩選、比較），右邊手寫 SVG 圖與結果表；
// 點一組開抽屜看背後的任務，勾 2–3 件逐站並排（舊 Sessions 比較，Sessions.tsx:176）；查詢存成報表（localStorage fk.review.reports）。
// 只由 H 的 lazy/review.tsx 引入，進延後載入的 review.js。
import { useCallback, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ChartColumn, ChartLine, Save, Table2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hrefOf } from '@/lib/route';
import { usd } from '@/lib/spend';
import { NONE, SPLITS, compareTasks, groupBy, inRange, prevRange, splittable, valueOf } from '@/lib/review';
import type { Group, Range, ReviewData, ReviewMetric, ReviewTask, Split } from '@/lib/review';

type Cmp = 'none' | 'prev' | 'ab';
type Chart = 'bar' | 'line' | 'table';
export type Query = { name: string; metric: string; split: Split | null; project: string; tier: string; done: boolean; cmp: Cmp; a: string; b: string; chart: Chart };
export const STORE = 'fk.review.reports';
const BASE = { project: '', tier: '', done: true, cmp: 'none' as Cmp, a: '', b: '', chart: 'bar' as Chart };
export const PRESETS: Query[] = [{ ...BASE, name: '版本對花費', metric: 'usd', split: 'version' }, { ...BASE, name: '哪種 agent 最貴', metric: 'usd', split: 'type' }, { ...BASE, name: '各類別耗時', metric: 'ms', split: 'tier' }];
const AGG = { median: '每件中位數', mean: '每件平均', sum: '合計' } as const;
const CHARTS: [Chart, string, typeof ChartColumn][] = [['bar', '長條', ChartColumn], ['line', '折線', ChartLine], ['table', '只看表', Table2]];
const CMPS: [Cmp, string][] = [['none', '不比'], ['prev', '前一期'], ['ab', 'A 對 B']];
// 44px 不加 pointer-coarse:：render 審查在 412 和 1280 都以 mobile:false 量（lib/probes/a11y.js），coarse 從不中。相鄰的鈕隔 gap-2（8px）。
const SEL = 'rounded-md border bg-background px-2 py-1 text-[13px] min-h-11';
const OPT = 'min-h-11 min-w-11 px-3 text-[13px] aria-pressed:bg-muted aria-pressed:font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-foreground';
const C1 = 'var(--sp-1, #2a78d6)', C0 = 'var(--sp-0, #999)';
// content-center, not inline-flex: a flex box drops truncate's ellipsis.
const NAME = 'min-w-0 flex-1 truncate min-h-11 content-center';

export function fmt(m: ReviewMetric, v: number | null): string {
  if (v === null) return '—';
  if (m.unit === 'usd') return usd(v);
  if (m.unit === 'ms') return v >= 36e5 ? (v / 36e5).toFixed(1) + ' 時' : Math.round(v / 6e4) + ' 分';
  return String(Math.round(v * 10) / 10);
}
function saved(): Query[] { try { const v: unknown = JSON.parse(localStorage.getItem(STORE) ?? '[]'); return Array.isArray(v) ? (v as Query[]) : []; } catch { return []; } }
// 存成跟內建同名的報表蓋掉內建那顆，不然兩顆同名按鈕、同一個 React key。
const withPresets = (mine: Query[]) => [...PRESETS.filter((p) => !mine.some((r) => r.name === p.name)), ...mine];

function Pill<T extends string>({ label, items, value, onPick, off }: { label: string; items: [T, string][]; value: T; onPick(v: T): void; off?(v: T): boolean }) {
  return <div role="group" aria-label={label} className="inline-flex flex-wrap gap-2 rounded-md border p-1">{items.map(([k, t]) => <button key={k} type="button" data-v={k} aria-pressed={k === value} disabled={off?.(k)} className={OPT} onClick={() => onPick(k)}>{t}</button>)}</div>;
}

// 頭尾的組置中標會跑出 viewBox 被裁掉（1280 一百個版本時最後的 0.111 只剩一半）：會出界就改靠邊對齊。
function XLabel({ x, w, y, max, children }: { x: number; w: number; y: number; max: number; children: string }) {
  const [at, anchor] = x + w / 2 > max ? [max, 'end' as const] : x - w / 2 < 0 ? [0, 'start' as const] : [x, 'middle' as const];
  return <text x={at} y={y} textAnchor={anchor} fontSize={12} fill="var(--muted-foreground)">{children}</text>;
}

function Plot({ rows, prev, m, chart, onPick }: { rows: Group[]; prev: Map<string, number | null> | null; m: ReviewMetric; chart: Chart; onPick(k: string): void }) {
  const W = 720, H = 240, L = 64, T = 16, B = 40, ih = H - T - B, band = (W - L) / Math.max(rows.length, 1);
  const max = Math.max(0, ...rows.map((g) => g.value ?? 0), ...[...(prev?.values() ?? [])].map((v) => v ?? 0)) || 1;
  const y = (v: number) => T + ih - (v / max) * ih, cx = (i: number) => L + band * i + band / 2;
  // 一百條版本線在 1280 寬每組只剩 8px，字疊成一團：依畫出來的寬度隔 n 組標一次，相鄰至少 40px、也不短於最長的字，頭尾都標。
  const [px, setPx] = useState(W);
  const ref = useCallback((el: SVGSVGElement | null) => {
    if (!el) return;
    const m = () => setPx(el.getBoundingClientRect().width || W);
    m();
    if (typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(m);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const len = (k: string) => [...k].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 12 : 7), 0), wide = Math.max(0, ...rows.map((g) => len(g.key)));
  const step = Math.ceil(Math.max((40 * W) / px, wide + 8) / band), last = rows.length - 1;
  const shown = (i: number) => i === last || (i % step === 0 && last - i >= step);
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="block w-full" role="group" aria-label={`${m.label}，${AGG[m.agg]}，一組一個；Enter 開背後的任務`}>
      {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W} y1={y(max * f)} y2={y(max * f)} stroke="var(--border)" /><text x={L - 8} y={y(max * f) + 4} textAnchor="end" fontSize={12} fill="var(--muted-foreground)">{fmt(m, max * f)}</text></g>)}
      {chart === 'line' && <polyline fill="none" stroke={C1} strokeWidth={2} points={rows.map((g, i) => `${cx(i)},${y(g.value ?? 0)}`).join(' ')} />}
      {rows.map((g, i) => {
        const v = g.value ?? 0, was = prev?.get(g.key) ?? null, w = band * (was !== null ? 0.3 : 0.5);
        const hit = { 'data-g': g.key, tabIndex: 0, role: 'button', 'aria-label': `${g.key}：${fmt(m, g.value)}，${g.n} 件`, className: 'cursor-pointer focus-visible:outline-2 focus-visible:outline-foreground',
          onClick: () => onPick(g.key), onKeyDown: (e: KeyboardEvent<SVGElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(g.key); } } };
        return (
          <g key={g.key}>
            <rect aria-hidden="true" data-coarse-hit x={L + band * i} y={T} width={band} height={ih} fill="transparent" className="hidden pointer-coarse:inline" onClick={() => onPick(g.key)} />
            {chart === 'bar' && was !== null && <rect x={cx(i) - w} y={y(was)} width={w - 2} height={T + ih - y(was)} fill={C0} pointerEvents="none"><title>前一期 {fmt(m, was)}</title></rect>}
            {chart === 'bar' ? <rect {...hit} x={was !== null ? cx(i) : cx(i) - w / 2} y={y(v)} width={w} height={T + ih - y(v)} fill={C1} /> : <circle {...hit} cx={cx(i)} cy={y(v)} r={6} fill={C1} />}
            {shown(i) && <XLabel x={cx(i)} w={len(g.key)} y={H - 16} max={W}>{g.key}</XLabel>}
          </g>
        );
      })}
    </svg>
  );
}

function Results({ rows, prev, m, onPick }: { rows: Group[]; prev: Map<string, number | null> | null; m: ReviewMetric; onPick(k: string): void }) {
  const td = 'p-2 text-end tabular-nums';
  return (
    <table data-block="q-table" className="w-full text-[13px]"><caption className="sr-only">結果表：每組的值、前一期與件數</caption>
      <thead><tr className="text-muted-foreground"><th scope="col" className="p-2 text-start">組</th><th scope="col" className="p-2 text-end">{m.label}（{AGG[m.agg]}）</th>{prev && <th scope="col" className="p-2 text-end">前一期</th>}<th scope="col" className="p-2 text-end">件</th></tr></thead>
      <tbody>{rows.map((g) => <tr key={g.key} data-g={g.key} className="border-b">
        <th scope="row" className="p-2 text-start font-normal"><button type="button" data-action="open-drill" className="min-h-11 min-w-11 text-start underline underline-offset-4" dir="auto" onClick={() => onPick(g.key)}>{g.key}</button></th>
        <td className={td}>{fmt(m, g.value)}</td>{prev && <td className={td}>{fmt(m, prev.get(g.key) ?? null)}</td>}<td className={td}>{g.n}</td></tr>)}</tbody>
    </table>
  );
}

function Drawer({ g, m, picked, onTick, onClose }: { g: Group; m: ReviewMetric; picked: ReviewTask[]; onTick(t: ReviewTask): void; onClose(): void }) {
  const list = [...g.tasks].sort((a, b) => (valueOf(b, m.key) ?? 0) - (valueOf(a, m.key) ?? 0));
  return (
    // min-w-0：在 412 抽屜跟圖疊成一欄 grid，沒有它 nowrap 任務名的整行字寬會撐寬整欄，w-full 的圖跟著跑出畫面。
    <aside data-block="q-drill" aria-label="背後的任務" className="flex min-w-0 flex-col gap-2 border-s ps-4">
      <div className="flex items-center gap-2"><h3 className="min-w-0 flex-1 break-words text-sm font-semibold" dir="auto">{g.key} · {g.n} 件</h3><Button variant="ghost" size="icon" className="size-11" aria-label="關掉" data-action="close-drill" onClick={onClose}><X aria-hidden="true" /></Button></div>
      <p className="text-xs text-muted-foreground">勾 2–3 件逐站並排</p>
      <ol className="flex flex-col gap-2">{list.map((t) => { const on = picked.includes(t); return (
        <li key={t.task + t.started} className="flex min-h-11 items-center gap-2 border-b text-[13px]">
          <label className="inline-grid size-11 place-items-center"><input type="checkbox" aria-label={`比較「${t.task}」`} checked={on} disabled={!on && picked.length >= 3} onChange={() => onTick(t)} /></label>
          {t.sessions[0] ? <a href={hrefOf('work', t.sessions[0])} dir="auto" title={t.task} className={NAME + ' underline underline-offset-4'}>{t.task}</a> : <span dir="auto" className={NAME}>{t.task}</span>}
          <span className="tabular-nums">{fmt(m, valueOf(t, m.key))}</span></li>); })}</ol>
    </aside>
  );
}

function Compare({ list, onClear }: { list: ReviewTask[]; onClear(): void }) {
  const mins = (v: number | null) => (v === null ? '—' : Math.round(v / 6e4) + ' 分'), td = 'p-2 text-end tabular-nums';
  return (
    <section data-block="q-compare" aria-label="逐站並排" className="flex flex-col gap-2">
      <div className="flex items-center gap-2"><h3 className="text-sm font-semibold">逐站並排 {list.length} 件</h3><Button variant="outline" size="sm" className="h-11" data-action="compare-clear" onClick={onClear}>清掉</Button></div>
      <div className="overflow-x-auto"><table className="w-full text-[13px]"><caption className="sr-only">每一站的花費與耗時，每件一欄</caption>
        <thead><tr><th scope="col" className="p-2 text-start">站</th>{list.map((t) => <th key={t.task + t.started} scope="col" className="p-2 text-end" dir="auto">{t.task}</th>)}</tr></thead>
        <tbody>{compareTasks(list).map((r) => <tr key={r.stage} className="border-b"><th scope="row" className="p-2 text-start font-normal">{r.stage}</th>{r.usd.map((u, i) => <td key={i} className={td}>{u === null ? '—' : `${usd(u)} · ${mins(r.ms[i])}`}</td>)}</tr>)}
          <tr><th scope="row" className="p-2 text-start">合計</th>{list.map((t) => <td key={t.task + t.started} className={td + ' font-semibold'}>{t.priced ? usd(t.usd) : '—'} · {mins(t.ms)}</td>)}</tr></tbody></table></div>
    </section>
  );
}

export function Explore({ data, range }: { data: ReviewData; range: Range }) {
  const [q, setQ] = useState<Query>({ ...BASE, name: '未命名查詢', metric: data.metrics[0]?.key ?? 'usd', split: 'version' });
  const [reports, setReports] = useState<Query[]>(() => withPresets(saved()));
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<ReviewTask[]>([]);
  const m = data.metrics.find((x) => x.key === q.metric) ?? data.metrics[0];
  if (!m) return <p className="text-sm text-muted-foreground">review.json 沒有任何指標。</p>;
  const set = (over: Partial<Query>) => { setQ((p) => ({ ...p, ...over })); setOpen(null); setPicked([]); };
  const keep = (ts: ReviewTask[]) => ts.filter((t) => (!q.project || t.project === q.project) && (!q.tier || (t.tier ?? NONE) === q.tier) && (!q.done || t.ended !== null));
  const all = groupBy(keep(inRange(data.tasks, range)), m, q.split);
  const rows = q.cmp === 'ab' && q.split ? all.filter((g) => g.key === q.a || g.key === q.b) : all;
  const prev = q.cmp === 'prev' ? new Map(groupBy(keep(inRange(data.tasks, prevRange(range))), m, q.split).map((g) => [g.key, g.value])) : null;
  const g = open === null ? null : rows.find((x) => x.key === open) ?? null;
  const projects = [...new Set(data.tasks.map((t) => t.project).filter(Boolean))].sort(), tiers = [...new Set(data.tasks.map((t) => t.tier ?? NONE))].sort();
  const save = () => { const mine = [...saved().filter((r) => r.name !== q.name), q]; localStorage.setItem(STORE, JSON.stringify(mine)); setReports(withPresets(mine)); };
  const tick = (t: ReviewTask) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : p.length < 3 ? [...p, t] : p));
  const load = (r: Query) => { setQ(data.metrics.some((x) => x.key === r.metric) ? r : { ...r, metric: m.key }); setOpen(null); setPicked([]); };
  return (
    <div data-block="explore" className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside data-block="q-builder" aria-label="查詢" className="flex flex-col gap-4 text-[13px]">
        <section><h3 className="mb-2 font-semibold">指標</h3><div className="flex flex-col gap-2">
          {data.metrics.map((x) => <button key={x.key} type="button" data-action="set-metric" data-v={x.key} aria-pressed={x.key === m.key} title={`${x.label}：${AGG[x.agg]}`} className={OPT + ' rounded-md text-start'}
            onClick={() => set({ metric: x.key, split: splittable(x.key, q.split) ? q.split : null })}>{x.label}</button>)}
          {/* 不是 disabled 的 button：它收不到焦點，a11y 量焦點框時算成沒有。 */}
          {data.missing.map((x) => <p key={x} title="session 紀錄沒有這個欄位，等量測補上才能選" className="min-h-11 content-center px-3 text-muted-foreground">{x} <em className="text-xs not-italic">未收集</em></p>)}
        </div></section>
        <section className="flex flex-col gap-2"><h3 className="font-semibold">拆開看</h3>
          <Pill<Split | 'all'> label="拆開看" items={[['all', '不拆'], ...SPLITS]} value={q.split ?? 'all'} off={(k) => k !== 'all' && !splittable(m.key, k)} onPick={(k) => set({ split: k === 'all' ? null : k, cmp: 'none', a: '', b: '' })} />
          <p className="text-xs text-muted-foreground">模型 <em className="not-italic">未收集</em></p></section>
        <section className="flex flex-col gap-2"><h3 className="font-semibold">篩選</h3>
          <label className="flex items-center gap-2">專案<select className={SEL} data-action="set-project" value={q.project} onChange={(e) => set({ project: e.target.value })}><option value="">全部</option>{projects.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="flex items-center gap-2">類別<select className={SEL} data-action="set-tier" value={q.tier} onChange={(e) => set({ tier: e.target.value })}><option value="">全部</option>{tiers.map((t) => <option key={t}>{t}</option>)}</select></label>
          <Pill<'done' | 'all'> label="任務" items={[['done', '走完的'], ['all', '全部']]} value={q.done ? 'done' : 'all'} onPick={(k) => set({ done: k === 'done' })} /></section>
        <section className="flex flex-col gap-2"><h3 className="font-semibold">比較</h3>
          <Pill<Cmp> label="比較" items={CMPS} value={q.cmp} off={(k) => k === 'ab' && (!q.split || all.length < 2)} onPick={(k) => set({ cmp: k, a: all[1]?.key ?? '', b: all[0]?.key ?? '' })} />
          {q.cmp === 'ab' && (['a', 'b'] as const).map((s) => <label key={s} className="flex items-center gap-2">{s.toUpperCase()}<select className={SEL} data-action={'set-' + s} value={q[s]}
            onChange={(e) => set(s === 'a' ? { a: e.target.value } : { b: e.target.value })}>{all.map((x) => <option key={x.key}>{x.key}</option>)}</select></label>)}</section>
      </aside>
      <div className="flex min-w-0 flex-col gap-4">
        <div data-block="q-head" className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="q-name">報表名稱</label>
          <input id="q-name" className={SEL} value={q.name} maxLength={40} onChange={(e) => setQ({ ...q, name: e.target.value })} />
          <Button variant="outline" size="sm" className="h-11" data-action="save-report" disabled={!q.name.trim()} onClick={save}><Save aria-hidden="true" />存成報表</Button>
          <nav aria-label="存好的報表" className="flex flex-wrap gap-2">{reports.map((r) => <button key={r.name} type="button" data-action="load-report" className={OPT + ' rounded-md border'} onClick={() => load(r)}>{r.name}</button>)}</nav>
        </div>
        <div className={g ? 'grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}>
          <section data-block="q-chart" aria-label="圖" className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="flex-1 text-base font-semibold">{m.label} · {AGG[m.agg]}{q.split ? ' · 依' + (SPLITS.find(([k]) => k === q.split)?.[1] ?? '') : ''}</h2>
              <div role="group" aria-label="圖的種類" className="inline-flex gap-2 rounded-md border p-1">{CHARTS.map(([k, t, Icon]) => <button key={k} type="button" data-action="set-chart" data-v={k} aria-pressed={q.chart === k} aria-label={t} title={t}
                className="grid size-11 place-items-center aria-pressed:bg-muted focus-visible:outline-2 focus-visible:outline-foreground" onClick={() => setQ({ ...q, chart: k })}><Icon aria-hidden="true" className="size-4" /></button>)}</div>
            </div>
            {rows.length ? <>{q.chart !== 'table' && <Plot rows={rows} prev={prev} m={m} chart={q.chart} onPick={setOpen} />}<Results rows={rows} prev={prev} m={m} onPick={setOpen} /></>
              : <p className="text-sm text-muted-foreground">這段期間沒有符合的任務。放寬篩選，或換一段期間。</p>}
          </section>
          {g && <Drawer g={g} m={m} picked={picked} onTick={tick} onClose={() => setOpen(null)} />}
        </div>
        {picked.length >= 2 && <Compare list={picked} onClear={() => setPicked([])} />}
      </div>
    </div>
  );
}
