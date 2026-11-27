// station-ui/src/v3/review/Spend.tsx — 回顧・花費（spec §6、mockup-F4.html）：一列控制（期間｜依什麼分｜帳號），左表每列帶走勢線、model 那一拆把五個單價收進一格，右邊跟著選中的那一列。
// 只讀 GET /station/v3/spend（SpendPayload）與 /station/v3/now.json 的帳號名；days、by、account、row 都在 hash query。
import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown, CircleAlert, X } from 'lucide-react';
import '@/components/Spend.css';
import { getJson, usePoll } from '../api';
import { goV3 } from '../route';
import type { By, Kind, NowPayload, SpendPayload } from '../types';
import { SubNav } from './SubNav';
import './spend.css';
type Part = 'kinds' | 'models' | 'agents';
type Spec = { days: 7 | 30 | 90; by: By; account: string | null; row: string | null };
const BYS: [By, string][] = [['task', '任務'], ['kind', '成分'], ['model', 'model'], ['session', 'session'], ['stage', 'stage'], ['agent', 'agent 類型']];
const KINDS: Kind[] = ['cacheRead', 'cacheWrite1h', 'cacheWrite5m', 'output', 'input'];
const KL: Record<string, string> = { cacheRead: 'cache read', cacheWrite1h: 'cache write 1h', cacheWrite5m: 'cache write 5m', output: 'output', input: 'input' };
const NOTES: Record<string, string> = {
  cacheRead: '每回合從頭重讀到目前為止的整段對話：系統提示、工具定義、CLAUDE.md、hook 每回合注入的規則、之前所有訊息與工具結果。單價最低，但等於 context 大小乘回合數，所以常是最大項。',
  cacheWrite1h: '主對話每回合新增的那段寫進 1 小時快取。離開超過 1 小時、壓縮後換新前綴，整段要重寫。',
  cacheWrite5m: 'subagent 用 5 分鐘快取；每個 agent 從零開始，系統提示、工具定義、技能與 brief 要整段寫一次。派越多 agent 越高。',
  output: '模型產出：回覆、思考、工具呼叫參數，Write／Edit 的整段檔案內容也算。單價最高，量少。',
  input: '最後一小段沒落在快取的輸入，通常接近 0。',
  unsplit: '早期的 session 只記了總額，沒有分成五種用量。',
};
const PART: Record<Part, string> = { kinds: '依成分', models: '依 model', agents: '依 agent 類型' };
const HEAT = [16, 34, 54, 74, 94].map((p) => `color-mix(in oklch, var(--foreground) ${p}%, var(--card))`);
const nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd = (x: number) => '$' + nf.format(Math.round(x * 100) / 100);
const pct = (x: number) => (!(x > 0) ? '0%' : x < 0.0001 ? '<0.01%' : (x * 100).toFixed(x < 0.00995 ? 2 : 1) + '%');
const pr = (v: number) => '$' + (v < 1 && String(v).length > 4 ? String(v) : v.toFixed(2));
const md = (d: string) => d.slice(5).replace('-', '/');
const de = (s: string) => (/^[a-z]/i.test(s) ? ' ' + s : s);
const SEG = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' }) : null;
const clip = (s: string, n: number) => { const g = SEG ? [...SEG.segment(s)].map((x) => x.segment) : Array.from(s); return g.length > n ? g.slice(0, n - 1).join('') + '…' : s; };
export function specOf(q: URLSearchParams): Spec {
  const d = Number(q.get('days')), by = BYS.find(([k]) => k === q.get('by'));
  return { days: d === 7 || d === 90 ? d : 30, by: by ? by[0] : 'task', account: q.get('account'), row: q.get('row') };
}
export const pathOf = (s: Spec): string => '/station/v3/spend?' + new URLSearchParams({ days: String(s.days), by: s.by, ...(s.account ? { account: s.account } : {}), ...(s.row ? { row: s.row } : {}) }).toString();
/** 細節的兩個小拆法，不重複左邊選的那一種（mockup-F4 detail 的 pair）。 */
export const pairOf = (by: By): [Part, Part] => (by === 'kind' ? ['models', 'agents'] : by === 'model' ? ['kinds', 'agents'] : ['kinds', 'models']);
/** 前 n 名加「其他」，大的在前；只多一個時不併。 */
export function topOf(rec: Record<string, number>, n: number): { key: string; usd: number }[] {
  const xs = Object.entries(rec).filter(([, v]) => v > 0.005).map(([key, v]) => ({ key, usd: v })).sort((a, b) => b.usd - a.usd);
  return xs.length > n + 1 ? [...xs.slice(0, n), { key: '其他 ' + (xs.length - n) + ' 個', usd: xs.slice(n).reduce((s, x) => s + x.usd, 0) }] : xs;
}
/** 熱度格五級：相對最大那格的 5%、15%、35%、60%。 */
export const levelOf = (v: number, max: number): number => (!(v > 0.005) || !(max > 0) ? 0 : v / max >= 0.6 ? 5 : v / max >= 0.35 ? 4 : v / max >= 0.15 ? 3 : v / max >= 0.05 ? 2 : 1);
export function sparkPoints(v: number[], W = 96, H = 24, P = 3): string | null {
  const mx = Math.max(0, ...v); return mx > 0 ? v.map((x, i) => (P + (i / Math.max(1, v.length - 1)) * (W - 2 * P)).toFixed(1) + ',' + (H - P - (x / mx) * (H - 2 * P)).toFixed(1)).join(' ') : null;
}
function Seg<T extends string>({ label, items, value, action, onPick }: { label: string; items: [T, string][]; value: T; action: string; onPick(v: T): void }) {
  return <div className="f4-grp"><span className="f4-lab">{label}</span><div className="sp-seg" role="group" aria-label={label}>{items.map(([k, t]) => <button key={k} type="button" data-action={action} aria-pressed={k === value} onClick={() => onPick(k)}>{t}</button>)}</div></div>;
}
function Spark({ v, name }: { v: number[]; name: string }) {
  const pts = sparkPoints(v);
  if (!pts) return <span className="f4-spark" aria-hidden="true" />;
  const mx = Math.max(...v), [x, y] = pts.split(' ')[v.indexOf(mx)].split(',');
  return <svg className="f4-spark" viewBox="0 0 96 24" role="img" aria-label={`${name} 每天的花費，最多一天 ${usd(mx)}`}><polyline points={pts} /><circle cx={x} cy={y} r={2.5} /></svg>;
}

function Table({ p, by, label, open, toggle, pick }: { p: SpendPayload; by: By; label: string; open: string | null; toggle(k: string): void; pick(k: string): void }) {
  const model = by === 'model', max = p.rows[0]?.usd ?? 0, d = p.detail.daily, share = (x: number) => pct(p.total > 0 ? x / p.total : 0);
  const w = (x: number) => ({ inlineSize: (max > 0 ? (x / max) * 100 : 0) + '%' });
  return (
    <section className="f4-table" data-block="spend-table" data-state={p.rows.length ? undefined : 'empty'} aria-labelledby="f4-total-l">
      <div className="f4-thead">
        <h2 className="f4-fig"><span id="f4-total-l">近 {p.days} 天花了</span><b data-sum={p.total.toFixed(2)}>{usd(p.total)}</b><span>{d.length > 0 && md(d[0].day) + '–' + md(d[d.length - 1].day) + ' · '}每天平均 {usd(p.avgPerDay)}</span></h2>
        {p.rows.length > 0 && <span className="f4-order">依{de(label)}，{p.rows.length + p.other.n} 個，貴的在前。點一列，右邊換成那一列的細節</span>}
      </div>
      {!p.rows.length ? <p className="f4-note">這段期間沒有花費：沒有 session 在這幾天跑過。換 30d 或 90d，或把帳號切回「全部帳號」。</p> : <div className="f4-box" data-by={model ? 'model' : 'x'} tabIndex={0} aria-label="選中拆法的每一列，可捲動">
        <div className="f4-cols f4-grid" aria-hidden="true"><span>{label}</span><span className="f4-leg">花費：<i className="sp-two-m" />主 session<i className="sp-two-a" />agent</span><span className="f4-n">$</span><span className="f4-n">佔</span>{model && <span className="f4-n">單價 /M token</span>}<span>近 {p.days} 天</span></div>
        <ol aria-label={'依' + de(label) + '，貴的在前'}>
          {p.rows.map((r) => { const on = p.selected === r.key, o = open === r.key, sp = <Spark v={r.spark} name={r.label} />; return (
            <li key={r.key} className="f4-row f4-grid" data-on={on ? '' : undefined}>
              <button type="button" className="f4-pick" data-action="select" aria-pressed={on} aria-controls="f4-detail" onClick={() => pick(r.key)}>
                <span className="f4-name" dir="auto" title={r.label}>{model ? <span className="f4-mono">{r.label}</span> : r.label}</span>
                <span className="sp-two" aria-hidden="true"><i className="sp-two-m" style={w(r.main)} /><i className="sp-two-a" style={w(r.agent)} /></span>
                <span className="f4-n">{usd(r.usd)}</span><span className="f4-n f4-m">{share(r.usd)}</span>{!model && sp}
              </button>
              {model && (r.prices
                ? <button type="button" className="f4-price" data-action="price" aria-expanded={o} aria-controls={'f4-p-' + r.key} aria-label={`單價：input ${pr(r.prices.input)}、output ${pr(r.prices.output)}，點開看五個單價`} onClick={() => toggle(r.key)}>in {pr(r.prices.input)} · out {pr(r.prices.output)}<ChevronDown aria-hidden="true" /></button>
                : <button type="button" className="f4-price" disabled title="這個 model 不在 lib/prices.js 的價目表裡，花費照紀錄的總額">不在價目表</button>)}
              {model && sp}
              {model && o && r.prices && <dl className="f4-prices" id={'f4-p-' + r.key}>{(['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'] as Kind[]).map((k) => <div key={k}><dt>{KL[k]}</dt><dd>{pr(r.prices![k])}</dd></div>)}<p>每百萬 token 的美元，lib/prices.js</p></dl>}
            </li>); })}
          {p.other.n > 0 && <li className="f4-rest">其他 {p.other.n} 個 · {usd(p.other.usd)}（{share(p.other.usd)}）</li>}
        </ol>
      </div>}
      {model && <p className="f4-note">花費逐成分乘單價；單價是每百萬 token 的美元，取自 lib/prices.js。{p.rows.some((r) => r.key === 'claude-haiku-5-5') && 'haiku-5-5 超過 100K token 的請求用 >100k 單價。'}</p>}
    </section>
  );
}

function Days({ daily, name }: { daily: { day: string; usd: number }[]; name: string }) {
  const W = 544, H = 72, T = 18, ih = H - T - 18, n = daily.length, band = W / Math.max(1, n), bw = Math.max(2, Math.min(10, band * 0.66));
  const mx = Math.max(0, ...daily.map((x) => x.usd)), pk = daily.findIndex((x) => x.usd === mx);
  return (
    <section className="f4-sec"><h3>每天花多少：白是最多的一天，金色是今天</h3>
      <svg className="f4-days" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${name} 近 ${n} 天每天的花費，最多是 ${mx > 0 ? md(daily[pk].day) + ' ' + usd(mx) : '沒有'}`}>
        <line className="g" x1={0} x2={W} y1={T + ih} y2={T + ih} />
        {daily.map((x, i) => { const h = mx > 0 ? (x.usd / mx) * ih : 0; return x.usd > 0 ? <rect key={x.day} className="b" x={band * i + (band - bw) / 2} y={T + ih - h} width={bw} height={Math.max(h, 0.5)} data-peak={i === pk ? '' : undefined} data-today={i === n - 1 ? '' : undefined}><title>{md(x.day) + ' ' + usd(x.usd)}</title></rect> : null; })}
        {mx > 0 ? <text className="pk" x={band * pk + band / 2} y={T - 6} textAnchor={pk > n * 0.8 ? 'end' : pk < n * 0.2 ? 'start' : 'middle'}>{usd(mx) + ' · ' + md(daily[pk].day)}</text> : <text x={W / 2} y={T + ih / 2} textAnchor="middle">這段期間每天都是 $0.00</text>}
        {n > 0 && <><text x={0} y={H - 2}>{md(daily[0].day)}</text><text x={W} y={H - 2} textAnchor="end">今天 {md(daily[n - 1].day)}</text></>}
      </svg>
    </section>
  );
}
function Split({ what, rec, tot }: { what: Part; rec: Record<string, number>; tot: number }) {
  const top = topOf(rec, 4), mx = Math.max(0, ...top.map((g) => g.usd)), name = (k: string) => (what === 'kinds' ? KL[k] ?? k : k);
  const slot = (k: string) => KINDS.indexOf(k as Kind) + 1; // 其他 → 0，--sp-0 灰
  return (
    <section className="f4-sec"><h3>{PART[what]}</h3>
      {!top.length ? <p className="f4-note">這一列這段期間沒有花費。</p> : <>
        {what === 'kinds' && <div className="f4-stack" role="img" aria-label="依成分的比例">{top.map((g) => <i key={g.key} style={{ inlineSize: (tot > 0 ? (g.usd / tot) * 100 : 0) + '%', background: `var(--sp-${slot(g.key)})` }} />)}</div>}
        <ul className="f4-mini">{top.map((g) => <li key={g.key}><span className="k">{what === 'kinds' && <i style={{ background: `var(--sp-${slot(g.key)})` }} />}<span className={what === 'models' && !g.key.startsWith('其他 ') ? 'f4-mono' : undefined} dir="auto" title={name(g.key)}>{name(g.key)}</span></span>
          <span className="f4-n">{usd(g.usd)}</span><span className="f4-n f4-m">{pct(tot > 0 ? g.usd / tot : 0)}</span>{what !== 'kinds' && <span className="bar" aria-hidden="true"><i style={{ inlineSize: (mx > 0 ? (g.usd / mx) * 100 : 0) + '%' }} /></span>}</li>)}</ul></>}
    </section>
  );
}
function Heat({ heat, rows }: { heat: SpendPayload['detail']['heat']; rows: string }) {
  const n = heat.days.length;
  let mx = 0, pj = -1, pi = -1;
  heat.cells.forEach((r, j) => r.forEach((v, i) => { if (v > mx) { mx = v; pj = j; pi = i; } }));
  if (!n || pj < 0) return null;
  const W = 544, L = 84, cw = (W - L) / n, ch = 13, gap = cw > 6 ? 2 : 1, yb = heat.stages.length * (ch + 2) + 16, H = yb + 6;
  const cut = [0.05, 0.15, 0.35, 0.6].map((f) => f * mx), peak = `${md(heat.days[pi])} ${heat.stages[pj]} ${usd(mx)}`;
  return (
    <section className="f4-sec"><h3>哪天哪個 {rows} 花最多（列是 {rows}）：最多是 {peak}（金框）</h3>
      <svg className="f4-heat" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`每天乘每個 ${rows} 的花費熱度格，最多是 ${peak}`} style={{ blockSize: H }}>
        {heat.stages.map((s, j) => <g key={s}><text x={0} y={j * (ch + 2) + 11}>{clip(s, 10)}<title>{s}</title></text>
          {heat.days.map((d, i) => { const v = heat.cells[j]?.[i] ?? 0; return <rect key={d} className="c" x={L + i * cw} y={j * (ch + 2)} width={Math.max(1, cw - gap)} height={ch} rx={2} data-h={levelOf(v, mx)} style={levelOf(v, mx) ? { fill: HEAT[levelOf(v, mx) - 1] } : undefined} data-peak={j === pj && i === pi ? '' : undefined}><title>{`${md(d)} ${s} ${usd(v)}`}</title></rect>; })}</g>)}
        <text x={L} y={yb}>{md(heat.days[0])}</text><text className="today" x={W} y={yb} textAnchor="end">今天 {md(heat.days[n - 1])}</text>
      </svg>
      <ul className="f4-hkey" aria-label="格子深淺">{HEAT.map((c, i) => <li key={c}><i style={{ background: c }} />{i === 0 ? '少於 ' + usd(cut[0]) : i === 4 ? usd(cut[3]) + ' 以上' : usd(cut[i - 1]) + ' 起'}</li>)}</ul>
    </section>
  );
}
/** 選中的那列可能不在前 8 名（SpendPayload.selected），所以標題取 detail.label、數字取 detail.agents 的加總，不在 rows 裡找。 */
function Detail({ p, by, label, clear }: { p: SpendPayload; by: By; label: string; clear(): void }) {
  const sel = p.selected, name = p.detail.label, ag = p.detail.agents, [a, b] = pairOf(by);
  const tot = sel !== null ? Object.values(ag).reduce((t, v) => t + v, 0) : p.total, main = ag['主 session'] ?? 0, empty = !p.rows.length;
  return (
    <aside className="f4-detail" id="f4-detail" data-block="spend-detail" data-state={empty ? 'empty' : undefined} tabIndex={0} aria-live="polite" aria-label={name + ' 的細節，可捲動'}>
      <div className="f4-dh">
        <div><span className="f4-what">{sel !== null ? '選中的' + de(label) : '沒選任何一列，所以是全部'}</span>
          <h2 dir="auto" className={sel !== null && by === 'model' ? 'f4-mono' : undefined} title={sel !== null ? name : undefined}>{sel !== null ? name : '全部 · 近 ' + p.days + ' 天'}</h2></div>
        {sel !== null && <div className="f4-dact"><button type="button" className="f4-clear" data-action="clear-sel" onClick={clear}><X aria-hidden="true" />回到全部</button>
          {by === 'session' && <a className="f4-link" href={'#/task/' + encodeURIComponent(sel)} data-action="open-task">開這個任務的任務頁<ArrowUpRight aria-hidden="true" /></a>}</div>}
        {!empty && <div className="f4-dfig">{sel !== null && <><b>{usd(tot)}</b><span>佔全部 {pct(p.total > 0 ? tot / p.total : 0)}</span></>}<span>主 session {usd(main)} · agent 與 workflow {usd(tot - main)}</span></div>}
      </div>
      {empty ? <p className="f4-note">近 {p.days} 天沒有花費，所以沒有每天的長條、成分和熱度格。換 30d 或 90d，或把帳號切回「全部帳號」。</p> : <>
        {sel !== null && by === 'kind' && NOTES[sel] && <section className="f4-sec"><h3>{name} 是什麼</h3><p className="f4-what-note">{NOTES[sel]}</p></section>}
        <Days daily={p.detail.daily} name={name} />
        <div className="f4-two"><Split what={a} rec={p.detail[a]} tot={tot} /><Split what={b} rec={p.detail[b]} tot={tot} /></div>
        <Heat heat={p.detail.heat} rows={by === 'stage' ? 'agent 類型' : 'stage'} /></>}
    </aside>
  );
}

export function ReviewSpend({ query }: { id: string | null; query: URLSearchParams }) {
  const s = specOf(query), qs = query.toString(), { data, error } = usePoll<SpendPayload>(pathOf(s));
  const [accounts, setAccounts] = useState<{ key: string; name: string }[]>([]), [open, setOpen] = useState<string | null>(null), [accErr, setAccErr] = useState<string | null>(null);
  const set = (kv: Record<string, string | null>) => { const n = new URLSearchParams(qs); for (const [k, v] of Object.entries(kv)) { if (v == null) n.delete(k); else n.set(k, v); } goV3('spend', undefined, n); };
  useEffect(() => { getJson<NowPayload>('/station/v3/now.json').then((n) => setAccounts(n.quota.map((q) => ({ key: q.key, name: q.name })))).catch((e) => setAccErr(e instanceof Error ? e.message : String(e))); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && s.row) set({ row: null }); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [qs]);
  const label = BYS.find(([k]) => k === s.by)![1];
  return (
    <div className="f4-page" data-block="review-spend">
      <SubNav at="spend" />
      <div className="f4-ctl" data-block="spend-controls" role="group" aria-label="花費怎麼看">
        <Seg label="期間" action="set-period" items={[['7', '7d'], ['30', '30d'], ['90', '90d']]} value={String(s.days)} onPick={(v) => set({ days: v, row: null })} />
        <span className="f4-div" aria-hidden="true" />
        <Seg label="依什麼分" action="set-by" items={BYS} value={s.by} onPick={(v) => { setOpen(null); set({ by: v, row: null }); }} />
        <span className="f4-div" aria-hidden="true" />
        <div className="f4-grp"><label className="f4-lab" htmlFor="f4-acc">帳號</label>
          <select id="f4-acc" className="f4-sel" data-action="set-account" value={s.account ?? 'all'} onChange={(e) => set({ account: e.target.value === 'all' ? null : e.target.value, row: null })}>
            <option value="all">全部帳號</option>{s.account && !accounts.some((a) => a.key === s.account) && <option value={s.account}>{s.account}</option>}{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}</select>
          {accErr !== null && <span className="f4-note" role="status">帳號清單讀不到：{accErr}。表格仍照網址上的帳號篩。</span>}</div>
      </div>
      <div className="f4-body" data-block="spend-body">
        {data ? <><Table p={data} by={s.by} label={label} open={open} toggle={(k) => setOpen(open === k ? null : k)} pick={(k) => set({ row: data.selected === k ? null : k })} /><Detail p={data} by={s.by} label={label} clear={() => set({ row: null })} /></>
          : error ? <><section className="f4-table" data-block="spend-table" data-state="error"><div className="f4-err" role="alert"><CircleAlert aria-hidden="true" /><p>讀不到花費：{error}。station serve 在跑時，3 秒後會自己再讀。</p></div></section>
            <aside className="f4-detail" data-block="spend-detail" data-state="error"><p className="f4-note">細節跟著花費一起讀，花費讀不到，所以這裡也沒有。</p></aside></>
          : <><section className="f4-table" data-block="spend-table" data-state="loading" aria-busy="true"><span className="f4-sk" /><span className="sr-only">讀取花費</span></section>
            <aside className="f4-detail" data-block="spend-detail" data-state="loading" aria-busy="true"><span className="f4-sk" style={{ blockSize: 16 }} /><span className="f4-sk" style={{ inlineSize: '100%', blockSize: 104 }} /><div className="f4-two">{[0, 1].map((i) => <span key={i} className="f4-sk" style={{ inlineSize: '100%', blockSize: 120 }} />)}</div><span className="f4-sk" style={{ inlineSize: '100%', blockSize: 140 }} /></aside></>}
      </div>
    </div>
  );
}
