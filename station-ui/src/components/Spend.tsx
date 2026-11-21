// station-ui/src/components/Spend.tsx — 回顧 › 花費（review-final.html f4、spend.html）：三個檢視。組成＝全部 › 任務 › 站 › agent 往下點加「哪種做法比較貴」；
// 每天＝舊花費頁的 KPI、堆疊長條、圖例（帳號改名）與數字表；用量與額度＝五種用量與各帳號額度。期間來自回顧共用的 range；只由 H 的 lazy/review.tsx 引入。
import { Fragment, useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Ban, ChevronRight, Flame, Gauge, Pencil, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { ToolCard } from '@/components/Dash';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { dayOf } from '@/lib/model.js';
import { inRange, partsOf, routeCost, taskKey } from '@/lib/review';
import type { Part, Range, ReviewData, ReviewTask, RouteCost } from '@/lib/review';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { ROUTE } from '@/lib/sessions';
import { accountsOf, activeOf, cents, factsOf, KIND_LABEL, KINDS, kindsOf, kpiOf, namesOf, namesValue, opusRate, parseNames, pct, pick, quotaRows, rangeOf, stacksOf, TIME_DIMS, tokShort, UNKNOWN, UNSPLIT, usd, val, weekday, when } from '@/lib/spend';
import type { Account, Bar, Dim, Fact, Five, Kind, Kpi, Metric, QuotaRow, RangeKind, Stacks } from '@/lib/spend';
import './Spend.css';

type Machine = { usd: number; sessions: number };
const METRICS: [Metric, string][] = [['usd', '花費'], ['tok', 'token'], ['time', '時間']];
const DIMS: [Dim, string][] = [['acc', '依帳號'], ['model', '依 model'], ['who', '主 session 對 agent'], ['kind', '依成分'], ['stage', '依 stage'], ['type', '依 agent 類型']];
const TITLE: Record<Metric, string> = { usd: '每天花多少', tok: '每天用多少 token', time: '每天跑多久' };
const PREV: Record<RangeKind, string> = { week: '上週', lastweek: '上上週', '30': '前 30 天', custom: '前一段同樣天數' };
const md = (day: string) => day.slice(5);
const sw = (slot: number) => ({ background: `var(--sp-${slot})` });
const shownOf = (st: Stacks, metric: Metric) => { const raw = st.series.map((s) => st.sums[s.key] ?? 0); return metric === 'usd' ? cents(raw, st.total) : raw; };

function Seg<T extends string>({ label, attr, action, items, value, onPick }: { label: string; attr: string; action?: string; items: [T, string][]; value: T; onPick(v: T): void }) {
  return (
    <div className="sp-ctl">
      <span className="sp-ctl-label" id={'sp-' + attr + '-l'}>{label}</span>
      <div className="sp-seg" role="group" aria-labelledby={'sp-' + attr + '-l'}>
        {items.map(([k, text]) => <button key={k} type="button" data-action={action} {...{ ['data-' + attr]: k }} aria-pressed={k === value} dir="auto" onClick={() => onPick(k)}>{text}</button>)}
      </div>
    </div>
  );
}

function Kpis({ kpi, range, days, note }: { kpi: Kpi; range: RangeKind; days: number; note?: Machine | string }) {
  const icon = kpi.dir === 'up' ? <TrendingUp aria-hidden="true" /> : kpi.dir === 'down' ? <TrendingDown aria-hidden="true" /> : null;
  const sub = kpi.prev === null ? `資料只到 ${kpi.since ? md(kpi.since) : '—'}，往前比不了` : kpi.prev > 0 ? `（${kpi.delta >= 0 ? '+' : '−'}${kpi.pct}%，前一段 ${usd(kpi.prev)}）` : '（前一段 $0.00）';
  const head = '全機 transcript 另算（usage-compare 規則）：';
  return (
    <section data-block="spend-kpi" className="sp-kpi" aria-label="合計">
      <dl className="sp-figs">
        <div className="sp-fig-main"><dt>這段期間花了</dt><dd className="tabular-nums" data-sum={kpi.total.toFixed(2)}>{usd(kpi.total)}</dd></div>
        <div><dt>比{PREV[range]}</dt>
          <dd className="tabular-nums">{kpi.dir ? <span className="sp-delta" data-dir={kpi.dir}>{icon}{kpi.dir === 'up' ? '多花' : kpi.dir === 'down' ? '少花' : '一樣'} {usd(Math.abs(kpi.delta))}</span> : <Missing />}</dd>
          <span className="sp-fig-sub tabular-nums">{sub}</span></div>
        <div><dt>每天平均</dt><dd className="tabular-nums">{usd(kpi.avg)}</dd><span className="sp-fig-sub">{days} 天，沒花錢的日子也算</span></div>
        <div><dt>最貴的一天</dt><dd className="tabular-nums">{kpi.maxDay ? usd(kpi.maxDay.usd) : <Missing />}</dd>
          <span className="sp-fig-sub tabular-nums">{kpi.maxDay ? `${md(kpi.maxDay.day)}（週${weekday(kpi.maxDay.day)}）` : '這段期間沒有花費'}</span></div>
      </dl>
      {note !== undefined && <p className="sp-note">{typeof note === 'string' ? `${head}${note}。上面的合計不受影響。` : <>{head}同一段 <span className="tabular-nums">{usd(note.usd)}</span>、<span className="tabular-nums">{note.sessions}</span> 個 session。它不分帳號、不認 registry，算法和上面不同，所以不併進合計。</>}</p>}
    </section>
  );
}

function Legend({ st, metric, accounts, canRename, onRename }: { st: Stacks; metric: Metric; accounts: Account[]; canRename: boolean; onRename(a: Account, name: string): void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const shown = shownOf(st, metric);
  return (
    <ul className="sp-legend" aria-label="分段與各段合計">
      {st.series.map((s, i) => {
        const a = st.dim === 'acc' ? accounts.find((x) => x.key === s.key && !x.unknown) : undefined;
        return (
          <Fragment key={s.key}>
            {i > 0 && <li className="sp-op" aria-hidden="true">＋</li>}
            <li data-key={s.key}>
              <i className="sp-sw" style={sw(s.slot)} aria-hidden="true" />
              {a && editing === s.key ? (
                <span className="sp-rename">
                  <label className="sr-only" htmlFor="sp-ren">帳號名稱（{a.reset}）</label>
                  <input id="sp-ren" className="sp-input" defaultValue={s.name} maxLength={24} autoFocus aria-describedby="sp-ren-k" onKeyDown={(e) => {
                    if (e.key === 'Escape') { e.preventDefault(); setEditing(null); }
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); setEditing(null); onRename(a, e.currentTarget.value); }
                  }} />
                  <small id="sp-ren-k" className="sp-meta">Enter 存 · Esc 取消 · 清空改回 {a.fallback}</small>
                </span>
              ) : <span className="sp-key-name" dir="auto">{s.name}</span>}
              <span className="sp-key-val tabular-nums">{val(metric, shown[i])}</span>
              {a && canRename && editing !== s.key && <button type="button" className="sp-icon-btn" data-action="rename" aria-label={`重新命名 ${s.name}`} title={`重新命名 ${s.name}`} onClick={() => setEditing(s.key)}><Pencil aria-hidden="true" /></button>}
            </li>
          </Fragment>
        );
      })}
      <li className="sp-op" aria-hidden="true">＝</li>
      <li className="sp-sum tabular-nums" data-sum={metric === 'usd' ? st.total.toFixed(2) : undefined}><span className="sr-only">合計 </span>{val(metric, st.total)}</li>
    </ul>
  );
}

// 每天一根堆疊長條；最後一天先進 tab 順序，方向鍵、Home、End 逐日走，Esc 收起提示（mockup-F5 drawPlot）。
function Plot({ st, metric, today }: { st: Stacks; metric: Metric; today: string }) {
  const [at, setAt] = useState<number | null>(null);
  const W = 960, H = 296, L = 56, R = 8, T = 24, ih = H - T - 40, n = st.bars.length, band = (W - L - R) / Math.max(n, 1), bw = Math.min(32, band * 0.64), every = Math.ceil(n / 12);
  const max = Math.max(0, ...st.bars.map((b) => b.total)), p = max > 0 ? Math.pow(10, Math.floor(Math.log10(max / 4))) : 1, x = max / 4 / p;
  const top = (max > 0 ? (x <= 1 ? 1 : x <= 2 ? 2 : x <= 2.5 ? 2.5 : x <= 5 ? 5 : 10) * p : 1) * 4;
  const peak = st.bars.reduce<Bar | null>((m, b) => (b.total > 0 && (!m || b.total > m.total) ? b : m), null);
  const axis = (v: number) => (metric === 'usd' ? '$' + Math.round(v).toLocaleString('en-US') : metric === 'time' ? Math.round(v) + ' 時' : val('tok', v));
  const step = (e: KeyboardEvent<SVGRectElement>, i: number) => {
    if (e.key === 'Escape') return setAt(null);
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j < 0 || j >= n) return;
    e.preventDefault();
    (e.currentTarget.ownerSVGElement?.querySelector(`[data-i="${j}"]`) as SVGRectElement | null)?.focus();
  };
  const b = at === null ? null : st.bars[at];
  return (
    <div className="sd-scroll"><div className="sp-plot" onMouseLeave={() => setAt(null)}>
      <svg role="group" viewBox={`0 0 ${W} ${H}`} aria-label={`${TITLE[metric]}，${n ? md(st.bars[0].day) + ' 到 ' + md(st.bars[n - 1].day) : ''}；方向鍵逐日看`}>
        {[0, 1, 2, 3, 4].map((g) => { const y = T + ih - (g / 4) * ih; return <g key={g}><line className="sp-grid" x1={L} x2={W - R} y1={y} y2={y} /><text className="sp-axis tabular-nums" x={L - 8} y={y + 4} textAnchor="end">{axis((g * top) / 4)}</text></g>; })}
        {st.bars.map((bar, i) => {
          const cx = L + band * i + band / 2;
          let y0 = T + ih;
          return (
            <g key={bar.day}>
              {st.series.filter((s) => (bar.parts[s.key] ?? 0) > 0).map((s) => { const h = (bar.parts[s.key] / top) * ih; y0 -= h; return <rect key={s.key} fill={`var(--sp-${s.slot})`} x={cx - bw / 2} y={y0} width={bw} height={Math.max(h - 1, 0.5)} />; })}
              {peak === bar && <text className="sp-direct tabular-nums" x={cx} y={T + ih - (bar.total / top) * ih - 8} textAnchor={i > n - 3 ? 'end' : i < 2 ? 'start' : 'middle'}>{val(metric, bar.total)}</text>}
              {(i % every === 0 || bar.day === today) && <text className={'sp-axis tabular-nums' + (bar.day === today ? ' sp-axis-today' : '')} x={cx} y={T + ih + 20} textAnchor="middle">{bar.day === today ? '今天' : md(bar.day)}</text>}
              <rect className={'sp-hit' + (at === i ? ' on' : '')} data-i={i} x={L + band * i} y={T} width={band} height={ih} tabIndex={i === n - 1 ? 0 : -1} role="img"
                aria-label={`${md(bar.day)}（週${weekday(bar.day)}）` + (bar.total > 0 ? val(metric, bar.total) : metric === 'time' ? '沒有紀錄' : '沒有花費')}
                onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onKeyDown={(e) => step(e, i)} />
            </g>
          );
        })}
      </svg>
      {b && at !== null && (
        <div className="sp-tip" role="tooltip" style={at > n / 2 ? { insetInlineEnd: ((W - L - band * at + 8) / W) * 100 + '%' } : { insetInlineStart: ((L + band * (at + 1) + 8) / W) * 100 + '%' }}>
          <b>{md(b.day)}（週{weekday(b.day)}）</b>
          {b.total > 0 ? <>
            {st.series.filter((s) => (b.parts[s.key] ?? 0) > 0).reverse().map((s) => <div key={s.key} className="sp-tip-row"><i className="sp-sw" style={sw(s.slot)} /><span dir="auto">{s.name}</span><span className="tabular-nums">{val(metric, b.parts[s.key])}</span></div>)}
            <div className="sp-tip-row sp-tip-tot"><i /><span>合計</span><span className="tabular-nums">{val(metric, b.total)}</span></div>
          </> : <div className="sp-meta">這天沒有{metric === 'time' ? '紀錄' : '花費'}</div>}
        </div>
      )}
      {!(st.total > 0) && <div className="sp-empty-plot"><p>這段期間{metric === 'time' ? '沒有跑過的紀錄' : '沒有花費'}。換一段有 session 跑過的區間，上面的「區間」可以選；或把帳號切回「全部帳號」。</p></div>}
    </div></div>
  );
}

function DayTable({ st, metric }: { st: Stacks; metric: Metric }) {
  const shown = shownOf(st, metric);
  return (
    <details className="sp-more">
      <summary>數字表 <span className="sp-sub">每天每一段的值，最後一列是合計</span></summary>
      <div className="sd-scroll"><table className="sp-t">
        <caption className="sr-only">{TITLE[metric]}：每天每一段</caption>
        <thead><tr><th scope="col">日期</th>{st.series.map((s) => <th key={s.key} scope="col" className="sp-num" dir="auto">{s.name}</th>)}<th scope="col" className="sp-num">合計</th></tr></thead>
        <tbody>{st.bars.map((b) => <tr key={b.day}><th scope="row" className="tabular-nums">{md(b.day)}（週{weekday(b.day)}）</th>
          {st.series.map((s) => <td key={s.key} className="sp-num">{b.parts[s.key] ? val(metric, b.parts[s.key]) : <span className="text-muted-foreground">0</span>}</td>)}<td className="sp-num">{val(metric, b.total)}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row">合計</th>{shown.map((x, i) => <td key={st.series[i].key} className="sp-num">{val(metric, x)}</td>)}<td className="sp-num" data-sum={metric === 'usd' ? st.total.toFixed(2) : undefined}>{val(metric, st.total)}</td></tr></tfoot>
      </table></div>
    </details>
  );
}

const NOTES: [string, string][] = [
  ['cache read', '每回合從頭重讀到目前為止的整段對話：系統提示、工具定義、CLAUDE.md、hook 每回合注入的規則、之前所有訊息與工具結果。單價最低，但等於 context 大小乘回合數，所以常是最大項。'],
  ['cache write 1h', '主對話每回合新增的那段寫進 1 小時快取。離開超過 1 小時、壓縮後換新前綴，整段要重寫。'],
  ['cache write 5m', 'subagent 用 5 分鐘快取；每個 agent 從零開始，系統提示、工具定義、技能與 brief 要整段寫一次。派越多 agent 越高。'],
  ['output', '模型產出：回覆、思考、工具呼叫參數，Write／Edit 的整段檔案內容也算。單價最高，量少。'],
  ['input', '最後一小段沒落在快取的輸入，通常接近 0。'],
];

function Kinds({ rows, rate, verified }: { rows: Fact[]; rate: Five | null; verified: string }) {
  const k = kindsOf(rows), u = cents([...KINDS.map((x) => k.usd[x]), k.unsplit], k.U), ma = cents([k.main, k.agent], k.U, 1);
  const big = KINDS.reduce((b, x) => (k.usd[x] > k.usd[b] ? x : b), KINDS[0]), keys: string[] = k.unsplit > 0 ? [...KINDS, UNSPLIT] : [...KINDS];
  return (
    <section data-block="spend-kinds" className="sp-sec" aria-labelledby="sp-kinds-h">
      <h2 id="sp-kinds-h" className="text-base font-semibold">錢花在哪種用量 <span className="sp-sub">同一份用量，按 token 數與按錢算</span></h2>
      {k.U > 0 && <>
        <p className="sp-lead"><b>按錢算，最大的一塊是 {KIND_LABEL[big]}：{pct(k.usd[big] / k.U)}（{usd(k.usd[big])}）。</b>cache read 佔 token 的 {pct(k.T ? k.tok.cacheRead / k.T : 0)}，只佔錢的 {pct(k.usd.cacheRead / k.U)}。</p>
        <dl className="sp-split"><div><dt>主 session</dt><dd className="tabular-nums">{usd(ma[0])}</dd></div><div><dt>agent 與 workflow</dt><dd className="tabular-nums">{usd(ma[1])}</dd></div></dl>
      </>}
      <div className="sd-scroll"><table className="sp-t">
        <caption className="sr-only">五種用量的單價、token 與花費</caption>
        <thead><tr><th scope="col">成分</th><th scope="col" className="sp-num">Opus 單價</th><th scope="col" className="sp-num">token</th><th scope="col">佔花費</th><th scope="col" className="sp-num">花費</th></tr></thead>
        <tbody>{k.U > 0 ? keys.map((x, i) => {
          const kind = x as Kind, cut = x === UNSPLIT, part = cut ? k.unsplit : k.usd[kind], bg = `var(--sp-${cut ? 0 : i + 1})`;
          return (
            <tr key={x} data-kind={x}>
              <th scope="row"><span className="sp-kind"><i className="sp-sw" style={{ background: bg }} aria-hidden="true" />{cut ? '沒有分成分' : KIND_LABEL[kind]}</span></th>
              <td className="sp-num">{cut || !rate ? <Missing /> : <>${rate[kind].toFixed(2)}<span className="sp-meta">／M · {rate.cacheRead ? Math.round(rate[kind] / rate.cacheRead) : '—'}×</span></>}</td>
              <td className="sp-num">{cut ? <Missing /> : <>{tokShort(k.tok[kind])}<span className="sp-meta"> · {pct(k.T ? k.tok[kind] / k.T : 0)}</span></>}</td>
              <td><span className="sp-bar"><span className="sp-bar-track"><span className="sp-bar-fill" style={{ inlineSize: (part / k.U) * 100 + '%', background: bg }} /></span><span className="sp-num">{pct(part / k.U)}</span></span></td>
              <td className="sp-num">{usd(u[cut ? KINDS.length : i])}</td>
            </tr>
          );
        }) : <tr><td colSpan={5}>這段期間沒有用量，五種成分都是 0。換一段有 session 跑過的區間。</td></tr>}</tbody>
        <tfoot><tr><th scope="row">合計</th><td /><td className="sp-num">{tokShort(k.T)}</td><td className="sp-num">100%</td><td className="sp-num" data-sum={k.U.toFixed(2)}>{usd(k.U)}</td></tr></tfoot>
      </table></div>
      <details className="sp-more"><summary>這五種用量各是什麼</summary>
        <dl className="sp-notes">{NOTES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        <p className="sp-note">單價取 lib/prices.js 裡最新的 Opus，價目表 <span className="tabular-nums">{verified}</span>；倍數以 cache read 為 1×。</p>
      </details>
    </section>
  );
}

function line7(q: QuotaRow): string {
  if (q.state === 'none') return '還沒有 7d 讀數：這個帳號的 session 跑起來，pane 才會寫。';
  if (q.state === 'out') return `已經用完，${q.resets ? when(q.resets) + ' 重置' : '重置時間不明'}。`;
  const pace = q.state === 'warn' ? `照近 24 小時的速度，${when(q.out!)} 用完` : '照近 24 小時的速度，';
  if (!q.resets) return (q.state === 'warn' ? pace : pace + '用不完') + '。重置時間不明。';
  return q.state === 'warn' ? `${pace}，比${when(q.resets)} 重置早。` : `${pace}${when(q.resets)} 重置前用不完。`;
}
function Quota({ rows, unknown }: { rows: QuotaRow[]; unknown: number }) {
  return (
    <section data-block="spend-quota" className="sp-sec" aria-labelledby="sp-quota-h">
      <h2 id="sp-quota-h" className="text-base font-semibold">額度 <span className="sp-sub">每個帳號 7d 與 5h 的最新讀數</span></h2>
      <ul className="sp-q">
        {rows.map((q) => <li key={q.key} className="sp-q-acc" data-q={q.state}>
          <div className="sp-q-top"><span className="sp-q-name"><span dir="auto">{q.name}</span>
            {q.state === 'out' && <span className="sp-flag sp-flag-out"><Ban aria-hidden="true" />已用完</span>}
            {q.state === 'warn' && <span className="sp-flag sp-flag-warn"><TriangleAlert aria-hidden="true" />會在重置前用完</span>}</span>
            <span className="sp-q-pct tabular-nums">{q.pct7 === null ? <Missing /> : q.pct7 + '%'}<span className="sp-fig-sub"> 7d</span></span></div>
          <div className="sp-meter" role="meter" aria-label={`${q.name} 7d 用量`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={q.pct7 ?? 0}><i style={{ inlineSize: Math.min(100, q.pct7 ?? 0) + '%' }} /></div>
          <p className="sp-q-line">{line7(q)}</p>
          <p className="sp-q-line">{q.last5 ? `5h：最近一個有讀數的窗口在 ${when(q.last5)} 結束` : '5h：還沒有讀數'} · 每 1% 7d 額度約 {q.pp7 === null ? <Missing /> : <span className="tabular-nums">{usd(q.pp7)}</span>} · <code>{q.uuids.join(' / ') || '—'}</code></p>
        </li>)}
        {unknown > 0.005 && <li className="sp-q-acc"><p className="sp-q-line">這段期間 <span className="tabular-nums">{usd(unknown)}</span> 花在沒記到帳號的 session，不在任何一個帳號的額度裡。</p></li>}
        {!rows.length && !(unknown > 0.005) && <li className="sp-q-line">這個帳號沒有額度讀數。</li>}
      </ul>
    </section>
  );
}

type View = 'comp' | 'day' | 'use';
type By = 'task' | 'session' | 'model' | 'type';
type Row = Part & { href?: string };
const VIEWS: [View, string][] = [['comp', '組成'], ['day', '每天'], ['use', '用量與額度']];
/** 起始檢視：?view= 優先；舊 #/spend/quota7、#/spend/quota5h 的字留在 route.parts（route.ts 的 review），打開用量與額度。 */
export function viewOf(route: { query: URLSearchParams; parts: string[] }): View {
  const want = route.query.get('view');
  if (VIEWS.some(([k]) => k === want)) return want as View;
  return route.parts[0] === 'quota7' || route.parts[0] === 'quota5h' ? 'use' : 'comp';
}
const BY: [By, string][] = [['task', '任務'], ['session', 'session'], ['model', 'model'], ['type', 'agent 類型']];

function TwoBar({ p, max }: { p: Part; max: number }) {
  const w = (x: number) => ({ inlineSize: (max > 0 ? (x / max) * 100 : 0) + '%' });
  return <span className="sp-two" aria-hidden="true"><i className="sp-two-m" style={w(p.main)} /><i className="sp-two-a" style={w(p.agent)} /></span>;
}
/** 全部那層依 session、model、agent 類型分：從 station-data 的每天 facts 算（ReviewTask 沒有這三種拆法）。 */
function byFact(rows: Fact[], by: Exclude<By, 'task'>): Row[] {
  const m = new Map<string, Row>();
  for (const f of rows) {
    const key = by === 'session' ? f.id : by === 'model' ? f.model : f.type;
    const p = m.get(key) ?? { key, label: by === 'session' ? `${f.task} · ${f.id.slice(0, 8)}` : key, usd: 0, main: 0, agent: 0, href: by === 'session' ? hrefOf('work', f.id, 'chat') : undefined };
    p.usd += f.usd;
    if (f.who === 'main') p.main += f.usd; else p.agent += f.usd;
    m.set(key, p);
  }
  return [...m.values()].filter((p) => p.usd > 0.005).sort((a, b) => b.usd - a.usd);
}
// 組成往下點（spend.html drill）：一層一個問題，最貴的一列標火焰；藍是主 session、橘是 agent。
function Drill({ tasks, rows }: { tasks: ReviewTask[]; rows: Fact[] }) {
  const [by, setBy] = useState<By>('task');
  const [at, setAt] = useState<{ task: ReviewTask; stage?: string } | null>(null);
  // 換了期間，點進去的任務不在新的範圍裡：回到全部那層，不留著舊任務。
  if (at && !tasks.some((x) => taskKey(x) === taskKey(at.task))) setAt(null);
  const list: Row[] = at ? partsOf(tasks, at.task, at.stage) : by === 'task' ? partsOf(tasks) : byFact(rows, by);
  const max = Math.max(0, ...list.map((p) => p.usd)), hot = list.findIndex((p) => p.usd === max), rest = list.slice(10), total = list.reduce((n, p) => n + p.usd, 0);
  const down = (p: Row): (() => void) | null => {
    if (!at) { const t = by === 'task' ? tasks.find((x) => taskKey(x) === p.key) : undefined; return t ? () => setAt({ task: t }) : null; }
    return at.stage === undefined ? () => setAt({ task: at.task, stage: p.key }) : null;
  };
  const crumbs: { label: string; go: (() => void) | null }[] = [{ label: '全部', go: at ? () => setAt(null) : null }];
  if (at) crumbs.push({ label: at.task.task, go: at.stage !== undefined ? () => setAt({ task: at.task }) : null });
  if (at?.stage !== undefined) crumbs.push({ label: at.stage, go: null });
  return (
    <section data-block="drill-all" className="sp-sec" aria-labelledby="sp-drill-h">
      <div className="sp-sec-head">
        <h3 id="sp-drill-h" className="sr-only">組成：最貴的是哪一塊</h3>
        <nav aria-label="組成的位置"><ol className="sp-crumbs">{crumbs.map((c, i) => <li key={i}>{c.go ? <button type="button" data-action="drill-up" onClick={c.go}>{c.label}</button> : <span aria-current="location" dir="auto">{c.label}</span>}</li>)}</ol></nav>
        <span className="sp-key-val tabular-nums" data-total={total.toFixed(2)}>{usd(total)}</span>
        {!at && <Seg<By> label="依什麼分" attr="by" items={BY} value={by} onPick={setBy} />}
      </div>
      <ol className="sp-drows" aria-label="大的在前">
        {list.slice(0, 10).map((p, i) => {
          const go = down(p);
          const body = <><span className="sp-hot">{i === hot && <Flame aria-hidden="true" />}</span><span className="sp-drow-t" dir="auto" title={p.label}>{p.label}</span><TwoBar p={p} max={max} />
            <span className="sp-num">{usd(p.usd)}</span><span className="sp-num sp-meta" title="agent 佔這列">{p.usd > 0 ? pct(p.agent / p.usd) : '—'}</span><span>{go && <ChevronRight aria-hidden="true" />}</span></>;
          return <li key={p.key} className="sp-drow">{go ? <button type="button" data-action={at ? 'drill-stage' : 'drill-task'} onClick={go}>{body}</button> : p.href ? <a href={p.href} data-action="open-talk">{body}</a> : <div>{body}</div>}</li>;
        })}
        {rest.length > 0 && <li className="sp-drow sp-meta"><div><span /><span>其餘 {rest.length} 個</span><span /><span className="sp-num">{usd(rest.reduce((n, p) => n + p.usd, 0))}</span><span /><span /></div></li>}
        {!list.length && <li className="sp-meta">這段期間沒有花費。換一段期間，或把帳號切回「全部帳號」。</li>}
      </ol>
      {at?.stage !== undefined && at.task.sessions[0] && <a className="sp-meta" href={hrefOf('work', at.task.sessions[0], 'dispatch')} data-action="open-dispatch">每次派工的花費在 工作 › 派工</a>}
    </section>
  );
}
// 哪種做法比較貴（舊 Sessions 卡，Sessions.tsx:252）：這段期間走到 land 的任務按路線分。
function RoutesCard({ rows }: { rows: RouteCost[] }) {
  return (
    <ToolCard title="哪種做法比較貴" count={rows.reduce((n, r) => n + r.n, 0)} block="spend-routes">
      {rows.length ? <table className="sp-t"><caption className="sr-only">這段期間走到 land 的任務按路線分組：每件花費的中位與件數，貴的在上面</caption>
        <thead><tr><th scope="col" colSpan={2}>路線（實心＝走過）</th><th scope="col" className="sp-num">每件中位</th><th scope="col" className="sp-num">件</th></tr></thead>
        <tbody>{rows.slice(0, 5).map((r) => { const went = ROUTE.filter((_, i) => r.stops[i]); return (
          <tr key={r.stops.map(Number).join('')}><th scope="row"><span className="sp-route" role="img" aria-label={`走過 ${went.length} 站：${went.join('、')}`} title={went.join(' → ')}>{r.stops.map((on, i) => <i key={i} data-at={on ? 'done' : 'todo'} />)}</span></th>
            <td><span className="sp-meter" aria-hidden="true"><i style={{ inlineSize: r.pct + '%' }} /></span></td><td className="sp-num">{usd(r.each)}</td><td className="sp-num">{r.n}</td></tr>); })}</tbody></table>
        : <p className="sp-meta">這段期間還沒有任務走到 land。</p>}
    </ToolCard>
  );
}

export function SpendTab({ data: review, range, page }: { data: ReviewData; range: Range; page: PageProps }) {
  const { data, load, now, reload, route } = page;
  const [view, setView] = useState<View>(() => viewOf(route));
  const [acc, setAcc] = useState('all');
  const [metric, setMetric] = useState<Metric>('usd');
  const [dim, setDim] = useState<Dim>('acc');
  const [names, setNames] = useState<Record<string, string> | null>(null);
  const [said, setSaid] = useState<{ text: string; undo?: [string, string] } | null>(null);
  const [machine, setMachine] = useState<Record<string, Machine | string>>({});
  const r = rangeOf('custom', now, dayOf(range.from), dayOf(range.to)), span = r.days[0] + '..' + r.days[r.days.length - 1];
  const { facts, spans } = useMemo(() => factsOf(data), [data]);
  const accounts = useMemo(() => accountsOf(data, names ?? namesOf(data)), [data, names]);
  const tasks = useMemo(() => inRange(review.tasks, range), [review, range]);
  const st = stacksOf({ days: r.days, acc, metric, dim }, facts, spans, accounts), kpi = kpiOf(facts, r, acc), rows = pick(facts, r.days, acc);
  const qs = quotaRows(data, accounts, now), q = qs.find((x) => x.key === (acc !== 'all' ? acc : activeOf(data))) ?? qs[0];
  // 全機 transcript 的同一段（GET /station/spend，lib/spendrange.js）：每段只問一次，只當註記，不併進合計。
  useEffect(() => {
    if (machine[span] !== undefined) return;
    setMachine((m) => ({ ...m, [span]: '計算中…' }));
    const [a, b] = span.split('..');
    void getJson<Machine>(`/station/spend?from=${a}&to=${b}&top=10`).then((got) => setMachine((m) => ({ ...m, [span]: got.ok ? got.data : `這次讀不到（${got.status ? 'serve 回了 ' + got.status : '連不上 serve'}）` })));
  }, [span]);
  // 改名寫機器 profile 的 station.accounts（reset key 與 uuid 前 8 碼）；頁面先換，寫不進去就換回來。
  async function rename(a: Account, raw: string, undo = false) {
    const base = names ?? namesOf(data), clean = raw.trim() === a.fallback ? '' : raw, value = namesValue(base, [a.key, ...a.uuids], clean);
    setNames(parseNames(value));
    const got = await postForm('/profile', { nonce: String(data?.nonce ?? ''), scope: 'machine', key: 'station.accounts', value });
    if (!got.ok) { setNames(base); setSaid({ text: '名稱沒有存成功，頁面仍是舊的名字。' }); return; }
    const shown = clean.replace(/[=;\r\n]/g, ' ').trim() || a.fallback;
    setSaid(undo ? { text: `已改回 ${shown}。` } : { text: `已記住：${shown} 是${a.reset.replace(' 重置', '')}重置的帳號，之後都用這個名字。`, undo: [a.key, a.name] });
    reload();
  }
  const undoName = () => { const a = said?.undo && accounts.find((x) => x.key === said.undo![0]); if (a && said?.undo) void rename(a, said.undo[1], true); };
  return (
    <div data-block="spend" className="sp">
      <section data-block="spend-head" className="sp-sec-head" aria-label="花費">
        <h2 className="text-2xl font-semibold">花費</h2>
        <Seg<View> label="檢視" attr="view" action="set-view" items={VIEWS} value={view} onPick={setView} />
        {q && q.pct7 !== null && <button type="button" className="sp-qchip" data-action="open-quota" data-tone={q.tone} aria-label={`${q.name} 7d 額度用了 ${q.pct7}%`} title={`${q.name} 7d 用了 ${q.pct7}%`} onClick={() => setView('use')}>
          {q.tone === 'ok' ? <Gauge aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}<span className="tabular-nums">{q.pct7}%</span><span className="sp-meta">7d</span></button>}
        <div className="sp-ctl"><label className="sp-ctl-label" htmlFor="sp-acc">帳號</label>
          <select id="sp-acc" className="sp-input" data-action="set-account" value={acc} onChange={(e) => setAcc(e.target.value)}>
            <option value="all">全部帳號</option>{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
          </select></div>
      </section>
      <div className="sp-pane" data-pane="comp" hidden={view !== 'comp'}><Drill tasks={tasks} rows={rows} /><RoutesCard rows={routeCost(tasks)} /></div>
      <div className="sp-pane" data-pane="day" hidden={view !== 'day'}><BlockState load={load} empty={false} emptyText="" rows={2}>
        <Kpis kpi={kpi} range={r.kind} days={r.days.length} note={acc === 'all' ? machine[span] : undefined} />
        <section data-block="spend-chart" className="sp-sec" aria-labelledby="sp-chart-h">
          <div className="sp-sec-head">
            <h2 id="sp-chart-h" className="text-base font-semibold">{TITLE[metric]}</h2>
            <div className="sp-ctls">
              <Seg<Metric> label="長條高度" attr="metric" items={METRICS} value={metric} onPick={setMetric} />
              <div className="sp-ctl"><label className="sp-ctl-label" htmlFor="sp-dim">分段</label>
                <select id="sp-dim" className="sp-input" value={st.dim} onChange={(e) => setDim(e.target.value as Dim)}>
                  {DIMS.map(([k, t]) => { const no = metric === 'time' && !TIME_DIMS.includes(k); return <option key={k} value={k} disabled={no}>{t}{no ? '（時間沒有可分的）' : ''}</option>; })}
                </select></div>
            </div>
          </div>
          <Legend st={st} metric={metric} accounts={accounts} canRename={Boolean(data?.nonce)} onRename={(a, n) => void rename(a, n)} />
          {said && <p className="sp-said" role="status"><span>{said.text}</span>{said.undo && <Button variant="outline" size="sm" className="h-11" data-action="rename-undo" onClick={undoName}>復原</Button>}</p>}
          <Plot st={st} metric={metric} today={dayOf(now)} />
          <DayTable st={st} metric={metric} />
        </section>
      </BlockState></div>
      <div className="sp-pane" data-pane="use" hidden={view !== 'use'}><BlockState load={load} empty={false} emptyText="" rows={2}>
        <div data-block="spend-where" className="sp-where">
          <Kinds rows={rows} rate={opusRate(data?.prices)} verified={String(data?.pricesVerified ?? '—')} />
          <Quota rows={qs.filter((x) => acc === 'all' || x.key === acc)} unknown={rows.filter((f) => f.acc === UNKNOWN).reduce((n, f) => n + f.usd, 0)} />
        </div>
      </BlockState></div>
    </div>
  );
}

