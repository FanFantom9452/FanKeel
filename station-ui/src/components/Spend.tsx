// station-ui/src/components/Spend.tsx — 花費頁（mockup-spend.html，Flows F6）：總覽是要你做的事、四塊 KPI 磚與四張工具卡，?tab=detail 是圖表與明細表。
// 數字全從 lib/spend.ts 的同一份 facts 算，所以 KPI、圖例、數字表與下方各表的 data-sum 是同一個數（done when：圖與 KPI 合計一致）。
import { Fragment, useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Ban, CircleCheck, Hourglass, Pencil, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { dayOf } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { accountsOf, activeOf, askOf, cents, clock, dailyOf, factsOf, KIND_LABEL, KINDS, kindsOf, kpiOf, namesOf, namesValue, opusRate, parseNames, pct, pick, quotaRows, rangeOf, stacksOf, TIME_DIMS, tokShort, topOf, typesOf, UNKNOWN, UNSPLIT, usd, val, weekday, when } from '@/lib/spend';
import type { Account, Bar, Dim, Fact, Five, Kind, Kpi, Metric, QuotaRow, Range, RangeKind, Stacks } from '@/lib/spend';
import './Spend.css';

type Machine = { usd: number; sessions: number };
const RANGES: [RangeKind, string][] = [['week', '本週'], ['lastweek', '上週'], ['30', '近 30 天'], ['custom', '自訂']];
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
// 「其餘」與「合計」兩列：各份用 cents() 拆，剩下的分落在「其餘」（有的話），合計格帶 data-sum。
function Foot({ rest, restUsd, total, label, span, at }: { rest: number; restUsd: number; total: number; label: string; span: number; at: number }) {
  return (
    <tfoot>
      {rest > 0 && <tr className="sp-rest"><th scope="row" colSpan={span}>{label}</th><td className="sp-num">{usd(at)}</td><td className="sp-num">{pct(restUsd / total)}</td></tr>}
      <tr><th scope="row" colSpan={span}>合計</th><td className="sp-num" data-sum={total.toFixed(2)}>{usd(total)}</td><td className="sp-num">100%</td></tr>
    </tfoot>
  );
}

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

function TopList({ rows, total, accounts }: { rows: Fact[]; total: number; accounts: Account[] }) {
  const [by, setBy] = useState<'task' | 'session'>('task');
  const list = topOf(rows, by), five = list.slice(0, 5), rest = list.slice(5), restUsd = rest.reduce((n, x) => n + x.usd, 0);
  const u = cents([...five.map((x) => x.usd), restUsd], total, rest.length ? 5 : undefined), nameOf = (key: string) => accounts.find((a) => a.key === key)?.name ?? key;
  return (
    <section data-block="spend-top" className="sp-sec" aria-labelledby="sp-top-h">
      <div className="sp-sec-head"><h2 id="sp-top-h" className="text-base font-semibold">最貴的 5 個</h2>
        <div className="sp-seg" role="group" aria-label="依 task 或依 session 排">{(['task', 'session'] as const).map((k) => <button key={k} type="button" data-topby={k} aria-pressed={by === k} onClick={() => setBy(k)}>{k}</button>)}</div></div>
      <div className="sd-scroll"><table className="sp-t">
        <caption className="sr-only">最貴的 5 個 {by}</caption>
        <thead><tr><th scope="col">{by}</th><th scope="col" className="sp-num">花費</th><th scope="col" className="sp-num">佔比</th></tr></thead>
        <tbody>{five.length ? five.map((x, i) => (
          <tr key={x.key}><td><span className="sp-name">
            <a href={by === 'task' ? hrefOf('sessions') + '?task=' + encodeURIComponent(x.name) : hrefOf('session', x.id, 'talk')} data-action={by === 'task' ? 'open-task' : 'open-talk'} dir="auto"
              title={by === 'task' ? `${x.name || '沒有名字的 task'} — 開這個 task 的 session 列表` : `${x.name || x.id.slice(0, 8)} — 開 session ${x.id.slice(0, 8)} 的對話`}>{x.name}</a>
            <span className="sp-meta">{by === 'task' ? `${x.project || '—'} · ${x.n} 個 session${x.accs.length === 1 ? ' · ' + nameOf(x.accs[0]) : ''}` : `${x.id.slice(0, 8)} · ${x.project || '—'} · ${nameOf(x.accs[0])} · 打開看對話`}</span>
          </span></td><td className="sp-num">{usd(u[i])}</td><td className="sp-num">{pct(total ? x.usd / total : 0)}</td></tr>
        )) : <tr><td colSpan={3}>這段期間沒有花到錢的 {by}。換一段區間，或把帳號切回「全部帳號」。</td></tr>}</tbody>
        <Foot rest={rest.length} restUsd={restUsd} total={total} label={`其餘 ${rest.length} 個 ${by}`} span={1} at={u[5]} />
      </table></div>
    </section>
  );
}

function Types({ rows, total }: { rows: Fact[]; total: number }) {
  const list = typesOf(rows), six = list.slice(0, 6), rest = list.slice(6), restUsd = rest.reduce((n, x) => n + x.usd, 0);
  const u = cents([...six.map((x) => x.usd), restUsd], total, rest.length ? 6 : undefined);
  return (
    <section data-block="spend-types" className="sp-sec" aria-labelledby="sp-types-h">
      <h2 id="sp-types-h" className="text-base font-semibold">依 agent 類型 <span className="sp-sub">主 session 與各類 agent，大的在前</span></h2>
      <div className="sd-scroll"><table className="sp-t">
        <caption className="sr-only">依 agent 類型的花費</caption>
        <thead><tr><th scope="col">類型</th><th scope="col">最大的成分</th><th scope="col" className="sp-num">花費</th><th scope="col" className="sp-num">佔比</th></tr></thead>
        <tbody>{six.length ? six.map((x, i) => <tr key={x.type}><th scope="row"><code dir="auto">{x.type}</code></th><td className="sp-meta">{x.kinds[x.big] > 0 ? KIND_LABEL[x.big] + ' ' + pct(x.kinds[x.big] / x.usd) : <Missing />}</td>
          <td className="sp-num">{usd(u[i])}</td><td className="sp-num">{pct(total ? x.usd / total : 0)}</td></tr>) : <tr><td colSpan={4}>這段期間主 session 與 agent 都沒有花費。</td></tr>}</tbody>
        <Foot rest={rest.length} restUsd={restUsd} total={total} label={`其餘 ${rest.length} 種：${rest.map((x) => x.type).join('、')}`} span={2} at={u[6]} />
      </table></div>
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
// 舊頁的 7d／5h 額度分頁改成這份摘要（mockups.md）；#/spend/quota7、#/spend/quota5h 捲到這裡。
function Quota({ rows, unknown, focus }: { rows: QuotaRow[]; unknown: number; focus: string | null }) {
  useEffect(() => { if (focus) document.getElementById('sp-quota-h')?.scrollIntoView({ block: 'start' }); }, [focus]);
  return (
    <section data-block="spend-quota" className="sp-sec" aria-labelledby="sp-quota-h" data-focus={focus ?? undefined}>
      <h2 id="sp-quota-h" className="text-base font-semibold">額度 <span className="sp-sub">每個帳號 7d 與 5h 的最新讀數</span></h2>
      {focus && <p className="sp-note">{focus === 'quota7' ? '7d' : '5h'} 額度的逐步圖沒有搬到新版；這裡是每個帳號的最新讀數。</p>}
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
      <div className="sp-links"><a href={hrefOf('spend', 'quota7')}>看 7d 額度圖</a><a href={hrefOf('spend', 'quota5h')}>看 5h 額度圖</a></div>
    </section>
  );
}

function Where({ rows, total, data, accounts, acc, focus }: { rows: Fact[]; total: number; data: StationData | null; accounts: Account[]; acc: string; focus: string | null }) {
  const unknown = rows.filter((f) => f.acc === UNKNOWN).reduce((n, f) => n + f.usd, 0);
  return (
    <div data-block="spend-where" className="sp-where">
      <Kinds rows={rows} rate={opusRate(data?.prices)} verified={String(data?.pricesVerified ?? '—')} />
      <TopList rows={rows} total={total} accounts={accounts} />
      <Types rows={rows} total={total} />
      <Quota rows={quotaRows(data, accounts).filter((q) => acc === 'all' || q.key === acc)} unknown={unknown} focus={focus} />
    </div>
  );
}

// ── 總覽（mockup-spend.html）：要你做的事＋篩選、四塊 KPI 磚、四張工具卡（額度最多 5 列，其餘三張 4 列），多的一行，看全部進明細。
const TONE_TEXT: Record<QuotaRow['tone'], string> = { out: '已用完', low: '會在重設前用完', ok: '撐得到重設', none: '還沒有讀數' };
const TONE_ICON = { out: Ban, low: TriangleAlert, ok: CircleCheck, none: Hourglass } as const;
const RANGE_WORD: Record<RangeKind, string> = { week: '本週', lastweek: '上週', '30': '近 30 天', custom: '這段期間' };
const left = (used: number | null) => (used === null ? '—' : `剩 ${Math.max(0, 100 - used)}%`);
const tileTone = (q: QuotaRow | undefined) => (!q || q.tone === 'none' ? undefined : q.tone === 'out' ? 'bad' as const : q.tone === 'low' ? 'warn' as const : 'ok' as const);
const detailAt = (at: string) => hrefOf('spend') + '?tab=detail&at=' + at;
// 手機（窄於 640px）：四張卡用 K 的 SegTabs 切，一次一張；寬螢幕四張都在，不帶 hidden。
const PANES = [['quota', '額度'], ['top', '最貴的任務'], ['types', 'agent 類型'], ['kinds', '用量種類']] as const;
type Pane = (typeof PANES)[number][0];
const PHONE = '(max-width: 640px)';
function useNarrow(): boolean {
  const [n, setN] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => { const m = window.matchMedia(PHONE), on = () => setN(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  return n;
}
function p5(q: QuotaRow, now: number): string {
  if (q.used5 === null) return q.tone === 'none' ? '還沒有讀數：這個帳號的 session 跑起來才會有' : '已重設，還沒有新讀數';
  if (q.used5 >= 100) return `用了 ${q.used5}%` + (q.resets5 ? `，${clock(q.resets5, now)} 重設` : '');
  return (q.out5 ? `約 ${clock(q.out5, now)} 用完（估）` : '重設前用不完（估）') + (q.resets5 ? ` · ${clock(q.resets5, now)} 重設` : '');
}
function p7(q: QuotaRow, now: number): string {
  if (q.pct7 === null) return '還沒有 7d 讀數';
  if (q.pct7 >= 100) return `已用完，${q.resets ? clock(q.resets, now) + ' 重設' : '重設時間不明'}`;
  return (q.out ? `${clock(q.out, now)} 用完` : '重設前用不完') + (q.resets ? ` · ${clock(q.resets, now)} 重設` : '');
}

function QuotaCard({ rows, active, now }: { rows: QuotaRow[]; active: string | null; now: number }) {
  const low = rows.filter((q) => q.tone === 'out' || q.tone === 'low').length;
  return (
    <ToolCard title="額度" count={rows.length} more={detailAt('quota')} block="spend-quota">
      {rows.length ? <table className="sp-qa">
        <caption className="sr-only">每個帳號 5h 與 7d 剩下的額度，和照現在速度幾點用完；快用完的在上面</caption>
        <thead><tr><th scope="col">帳號</th><th scope="col">5h · 照最近 1 小時的速度估</th><th scope="col">7d · 照近 24 小時的速度</th></tr></thead>
        <tbody>{rows.slice(0, 5).map((q) => { const Icon = TONE_ICON[q.tone]; return (
          <tr key={q.key} data-tone={q.tone}>
            <th scope="row"><span className="sp-qa-id"><Icon aria-hidden="true" /><span className="sr-only">{TONE_TEXT[q.tone]}：</span><span dir="auto">{q.name}</span><span className="sp-meta">{q.key === active ? '使用中' : '沒在用'}</span></span></th>
            <td><b className="tabular-nums">{left(q.used5)}</b> <span className="sp-meta" data-source="lib/quota.js forecast5h">{p5(q, now)}</span></td>
            <td><b className="tabular-nums">{left(q.pct7)}</b> <span className="sp-meta" data-source="lib/quota.js forecast">{p7(q, now)}</span></td>
          </tr>); })}</tbody>
      </table> : <p className="sp-meta">還沒有帳號的額度讀數。任何帳號的 session 跑起來、pane 寫下讀數後，各帳號 5h 與 7d 剩多少會出現在這裡。</p>}
      {low > 0 && <p className="sp-meta sp-rest-line">{low} 個已用完或會在重設前用完</p>}
    </ToolCard>
  );
}

type Line = { key: string; name: ReactNode; meta?: string; usd: number; bar?: number };
function RowsCard({ title, block, more, unit, list, total, empty }: { title: string; block: string; more: string; unit: string; list: Line[]; total: number; empty: string }) {
  const four = list.slice(0, 4), rest = list.slice(4), restUsd = rest.reduce((n, x) => n + x.usd, 0);
  const u = cents([...four.map((x) => x.usd), restUsd], total, rest.length ? 4 : undefined);
  return (
    <ToolCard title={title} count={list.length} more={more} block={block}>
      {four.length ? <ul className="sp-rows" data-sum={total.toFixed(2)} aria-label={`${title}，大的在前`}>
        {four.map((x, i) => <li key={x.key} className="sp-row">
          <span className="sp-row-t">{x.name}</span>
          {x.meta !== undefined && <span className="sp-meta" dir="auto">{x.meta}</span>}
          {x.bar !== undefined && <span className="sp-meter" aria-hidden="true"><i style={{ inlineSize: x.bar * 100 + '%' }} /></span>}
          <span className="sp-num">{pct(total ? x.usd / total : 0)}</span>
          <span className="sp-num">{usd(u[i])}</span>
        </li>)}
      </ul> : <p className="sp-meta">{empty}</p>}
      {rest.length > 0 && <p className="sp-meta sp-rest-line">其餘 {rest.length} {unit} · <span className="tabular-nums">{usd(u[4])}</span></p>}
    </ToolCard>
  );
}

function Overview({ data, now, rows, acc, facts, r, kpi, filters }: { data: StationData | null; now: number; rows: QuotaRow[]; acc: string; facts: Fact[]; r: Range; kpi: Kpi; filters: ReactNode }) {
  const active = activeOf(data), q = rows.find((x) => x.key === (acc !== 'all' ? acc : active)) ?? rows[0];
  const ask = askOf(rows, active, now), mine = pick(facts, r.days, acc), k = kindsOf(mine), who = q ? ' · ' + q.name : '';
  const today = dailyOf(facts, [dayOf(now)], acc)[0];
  const delta = kpi.prev === null ? '資料不夠早，往前比不了' : `比${PREV[r.kind]}${kpi.dir === 'up' ? '多' : kpi.dir === 'down' ? '少' : '一樣'} ${usd(Math.abs(kpi.delta))}${kpi.pct !== null ? `（${kpi.dir === 'down' ? '−' : '+'}${kpi.pct}%）` : ''}`;
  const kinds: Line[] = [...KINDS.map((x) => ({ key: x, name: KIND_LABEL[x], usd: k.usd[x] })), ...(k.unsplit > 0 ? [{ key: UNSPLIT, name: '沒有分成分', usd: k.unsplit }] : [])]
    .filter((x) => x.usd > 0.005).sort((a, b) => b.usd - a.usd);
  const top = kinds[0]?.usd ?? 0;
  const narrow = useNarrow(), [pane, setPane] = useState<Pane>('quota');
  const off = (k: Pane) => narrow && k !== pane;
  return (
    <div data-block="spend" className="sp sp-dash">
      <h1 className="sr-only">花費</h1>
      <div data-block="spend-head" className="sp-ask">
        <AskBanner items={ask ? [{ text: ask, href: detailAt('quota') }] : []} empty="沒有要你處理的：每個帳號照現在的速度都撐得到重設。" />
        <div data-block="spend-filter" className="sp-ask-ctl">{filters}</div>
      </div>
      <div data-block="spend-kpi" className="sp-kpis" data-sum={kpi.total.toFixed(2)}>
        <KpiTile label={'5h 額度' + who} value={q ? left(q.used5) : '—'} sub={q ? p5(q, now) : '還沒有讀數'} tone={tileTone(q)} emphasis spark={q?.spark5} />
        <KpiTile label={'7d 額度' + who} value={q ? left(q.pct7) : '—'} sub={q ? p7(q, now) : '還沒有讀數'} tone={tileTone(q)} spark={q?.spark7} />
        <KpiTile label={RANGE_WORD[r.kind] + '花了'} value={usd(kpi.total)} sub={delta} spark={dailyOf(facts, r.days, acc)} />
        <KpiTile label="今天" value={usd(today)} sub={`每天平均 ${usd(kpi.avg)}` + (kpi.maxDay ? ` · 最貴 ${md(kpi.maxDay.day)} ${usd(kpi.maxDay.usd)}` : '')} />
      </div>
      <SegTabs block="spend-tabs" tabs={PANES.map(([key, label]) => ({ key, label }))} active={pane} onPick={(k) => setPane(k as Pane)} />
      <div className="sp-cards">
        <div className="sp-pane" data-pane="quota" hidden={off('quota')}><QuotaCard rows={rows} active={active} now={now} /></div>
        <div className="sp-pane" data-pane="top" hidden={off('top')}><RowsCard title="最貴的任務" block="spend-top" more={hrefOf('sessions') + '?sort=cost'} unit="個" total={kpi.total} empty="這段期間沒有花到錢的任務。換一段區間，或把帳號切回「全部帳號」。"
          list={topOf(mine, 'task').map((x) => ({ key: x.key, usd: x.usd, meta: x.project || '—', name: <a href={hrefOf('sessions') + '?task=' + encodeURIComponent(x.name)} data-action="open-task" dir="auto" title={x.name}>{x.name}</a> }))} /></div>
        <div className="sp-pane" data-pane="types" hidden={off('types')}><RowsCard title="依 agent 類型" block="spend-types" more={detailAt('types')} unit="種" total={kpi.total} empty="這段期間主 session 與 agent 都沒有花費。"
          list={typesOf(mine).map((x) => ({ key: x.type, usd: x.usd, name: <code dir="auto">{x.type}</code> }))} /></div>
        <div className="sp-pane" data-pane="kinds" hidden={off('kinds')}><RowsCard title="錢花在哪種用量" block="spend-kinds" more={detailAt('kinds')} unit="種" total={k.U} empty="這段期間沒有用量。"
          list={kinds.map((x) => ({ ...x, bar: top ? x.usd / top : 0 }))} /></div>
      </div>
    </div>
  );
}

export function Spend({ data, load, now, route, reload }: PageProps) {
  const [range, setRange] = useState<RangeKind>('30');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [acc, setAcc] = useState('all');
  const [metric, setMetric] = useState<Metric>('usd');
  const [dim, setDim] = useState<Dim>('acc');
  const [names, setNames] = useState<Record<string, string> | null>(null);
  const [said, setSaid] = useState<{ text: string; undo?: [string, string] } | null>(null);
  const [machine, setMachine] = useState<Record<string, Machine | string>>({});
  const r = rangeOf(range, now, from, to), span = r.days[0] + '..' + r.days[r.days.length - 1];
  const { facts, spans } = useMemo(() => factsOf(data), [data]);
  const accounts = useMemo(() => accountsOf(data, names ?? namesOf(data)), [data, names]);
  // 舊網址 #/spend/quota7、#/spend/quota5h 與 ?tab=detail 是明細；at= 捲到那一節（#sp-<at>-h）。
  const old = route.parts[0] === 'quota7' || route.parts[0] === 'quota5h' ? route.parts[0] : null;
  const detail = old !== null || route.query.get('tab') === 'detail', at = old ? 'quota' : route.query.get('at');
  const st = stacksOf({ days: r.days, acc, metric, dim }, facts, spans, accounts), kpi = kpiOf(facts, r, acc);
  const bad = range === 'custom' && from !== '' && to !== '' && from > to;
  // 全機 transcript 的同一段（GET /station/spend，lib/spendrange.js）：每段只問一次，只當註記，不併進合計。
  useEffect(() => {
    if (machine[span] !== undefined) return;
    setMachine((m) => ({ ...m, [span]: '計算中…' }));
    const [a, b] = span.split('..');
    void getJson<Machine>(`/station/spend?from=${a}&to=${b}&top=10`).then((got) => setMachine((m) => ({ ...m, [span]: got.ok ? got.data : `這次讀不到（${got.status ? 'serve 回了 ' + got.status : '連不上 serve'}）` })));
  }, [span]);
  // The heading is drawn only once BlockState has data, so a link opened while loading scrolls when it arrives.
  useEffect(() => { if (detail && at && !old) document.getElementById('sp-' + at + '-h')?.scrollIntoView({ block: 'start' }); }, [detail, at, old, load.hasData]);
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
  const pickRange = (k: RangeKind) => { if (k === 'custom' && !from) { setFrom(r.days[0]); setTo(r.days[r.days.length - 1]); } setRange(k); };
  const undoName = () => { const a = said?.undo && accounts.find((x) => x.key === said.undo![0]); if (a && said?.undo) void rename(a, said.undo[1], true); };
  const dates = range === 'custom' && <div className="sp-dates">
    <div className="sp-field"><label className="sp-ctl-label" htmlFor="sp-from">從</label><input id="sp-from" className="sp-input tabular-nums" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
    <div className="sp-field"><label className="sp-ctl-label" htmlFor="sp-to">到</label><input id="sp-to" className="sp-input tabular-nums" type="date" value={to} aria-invalid={bad || undefined} aria-describedby="sp-date-err" onChange={(e) => setTo(e.target.value)} /></div>
    {bad && <p id="sp-date-err" className="sp-field-err" role="alert">「到」早於「從」：把「到」改成 {md(from)} 或之後。</p>}
  </div>;
  if (!detail) return (
    <BlockState load={load} empty={false} emptyText="" rows={2}>
      <Overview data={data} now={now} rows={quotaRows(data, accounts, now)} acc={acc} facts={facts} r={r} kpi={kpi} filters={<>
        <Seg label="區間" attr="range" action="set-range" items={RANGES} value={range} onPick={pickRange} />
        {dates}
        <div className="sp-ctl"><label className="sp-ctl-label" htmlFor="sp-acc">帳號</label>
          <select id="sp-acc" className="sp-input" data-action="set-account" value={acc} onChange={(e) => setAcc(e.target.value)}>
            <option value="all">全部帳號</option>{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
          </select></div>
      </>} />
    </BlockState>
  );
  return (
    <div data-block="spend" className="sp">
      <section data-block="spend-head" className="sp-head" aria-labelledby="sp-title">
        <div className="sp-title">
          <a className="sp-back" href={hrefOf('spend')}>花費總覽</a>
          <h1 id="sp-title" className="text-2xl font-semibold">花費明細</h1>
          <span className="sp-sub tabular-nums">{md(r.days[0])} — {md(r.days[r.days.length - 1])} · {r.days.length} 天</span>
          <span className="sp-read">資料讀於 <span className="tabular-nums">{readAtLabel(load.readAt)}</span> · 每 3 秒重讀</span>
        </div>
        <div className="sp-ctls">
          <Seg label="區間" attr="range" action="set-range" items={RANGES} value={range} onPick={pickRange} />
          {dates}
          <Seg label="帳號" attr="acc" action="set-account" items={[['all', '全部帳號'], ...accounts.map((a): [string, string] => [a.key, a.name])]} value={acc} onPick={setAcc} />
        </div>
      </section>
      <BlockState load={load} empty={false} emptyText="" rows={2}>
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
          {said && <p className="sp-said" role="status"><span>{said.text}</span>{said.undo && <Button variant="outline" size="sm" data-action="rename-undo" onClick={undoName}>復原</Button>}</p>}
          <Plot st={st} metric={metric} today={dayOf(now)} />
          <DayTable st={st} metric={metric} />
        </section>
        <Where rows={pick(facts, r.days, acc)} total={kpi.total} data={data} accounts={accounts} acc={acc} focus={old} />
      </BlockState>
    </div>
  );
}
