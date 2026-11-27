// station-ui/src/v3/review/Overview.tsx — 回顧總覽（spec §6、mockup-F5.html）：四個大數字答 Q7，其他指標一小列，重點是主體，右邊是每週長條。
// /station/review.json、/station/docs-health 與 /station/v3/now.json（額度）各讀一次，不進 3 秒輪詢；期間 p 與選中的那格 pick 在 hash query。
import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Check, ChevronDown, ChevronRight, CircleAlert, CircleCheck, CircleDashed, Coins, Database, Gauge, HeartPulse, Hourglass, Inbox, Minus, PackageCheck, RefreshCw, Tag, Timer, TrendingDown, TrendingUp, Undo2, Wallet } from 'lucide-react';
import '@/components/Spend.css';
import type { ReviewData } from '@/lib/review';
import { getJson } from '../api';
import { goV3 } from '../route';
import type { NowPayload } from '../types';
import { SubNav } from './SubNav';
import { bandsIn, bandsOf, bigOf, coveredOf, daysOf, fmt, healthOf, inBands, insightsOf, KIND_LABEL, landedIn, markerOf, num, pickOf, quotaOf, smallOf, V2, weeksOf, windowOf } from './model';
import type { Health, Pick, Quota, TaskPick, Tone } from './model';
import './review.css';
type Got<T> = { st: 'loading' } | { st: 'error'; why: string } | { st: 'ok'; data: T };
function useOnce<T>(path: string, tick: number): Got<T> {
  const [s, setS] = useState<Got<T>>({ st: 'loading' });
  useEffect(() => {
    let live = true; setS({ st: 'loading' });
    getJson<T>(path).then((data) => { if (live) setS({ st: 'ok', data }); }, (e: unknown) => { if (live) setS({ st: 'error', why: e instanceof Error ? e.message : String(e) }); });
    return () => { live = false; };
  }, [path, tick]);
  return s;
}

const STAT: Record<Tone, [typeof Minus, string]> = { bad: [CircleAlert, '注意'], good: [CircleCheck, '變好'], flat: [Minus, '一般'] };
const St = ({ tone }: { tone: Tone }) => { const [I, t] = STAT[tone]; return <span className="ro-st" data-tone={tone}><I aria-hidden="true" />{t}</span>; };
const BIG_ICON = { landed: PackageCheck, quota: Gauge, health: HeartPulse, total: Wallet };
const SMALL_ICON = { usd: Coins, ms: Timer, gateWaitMs: Hourglass, backs: Undo2 };
const TITLE: Record<Pick, [string, string]> = { usd: ['每週：每個任務花多少', '中位數'], ms: ['每週：每個任務做多久', '中位數，開始到 land'], gateWaitMs: ['每週：每個任務等你多久', '中位數，停在關卡的時間'], backs: ['每週：有退回的任務占幾成', '退回上一站的比例'],
  landed: ['每週落地幾個任務', '依落地那天'], total: ['每週落地的任務花了多少', '沒有花費明細的不計'], quota: ['額度：每個帳號的 7d', '讀數來自 Claude Code 狀態列'], health: ['哪些專案的文件要處理', '依要處理的條數排，前 5 名'] };
const GO: Record<Pick, [string, string]> = { usd: ['#/review/spend', '到花費拆開看'], total: ['#/review/spend', '到花費拆開看'], ms: [V2 + 'explore', '到探索逐筆看'], gateWaitMs: [V2 + 'explore', '到探索逐筆看'], backs: [V2 + 'explore', '到探索逐筆看'],
  landed: [V2 + 'weekly', '到週報看做了什麼'], quota: [V2 + 'spend?view=use', '到花費看用量與額度'], health: [V2 + 'health', '到文件健康逐條修'] };
const md = (t: number) => { const d = new Date(t); return d.getMonth() + 1 + '/' + d.getDate(); };
const Sk = ({ w, h, mb = 0 }: { w: string; h: number; mb?: number }) => <span className="ro-sk" style={{ inlineSize: w, blockSize: h, marginBlockEnd: mb }} />;
function State({ s, what, retry }: { s: Got<unknown>; what: string; retry(): void }) {
  if (s.st === 'loading') return <div data-state="loading" aria-busy="true"><span className="ro-sk" /><span className="sr-only">讀取{what}</span></div>;
  if (s.st === 'error') return <p className="ro-state" role="alert"><CircleAlert aria-hidden="true" />讀不到{what}：{s.why}。確認 station serve 在跑，再讀一次。<button type="button" className="ro-link" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新讀取</button></p>;
  return null;
}

function Bars({ k, data, from, now }: { k: TaskPick; data: ReviewData; from: number; now: number }) {
  const ws = weeksOf(data.tasks, k, from, now), mk = markerOf(data.versions, ws), peak = Math.max(k === 'backs' ? 0.01 : 1e-9, ...ws.map((w) => w.v ?? 0));
  const label = TITLE[k].join('，') + '，' + ws.length + ' 週' + (mk ? '；' + mk.ver + ' 在 ' + md(mk.t) + ' 發版' : '');
  return (
    <div className="ro-plot">
      <div className="ro-bars" role="img" aria-label={label} style={{ '--n': ws.length } as CSSProperties}>
        <div className="ro-cols">
          {ws.map((w) => <div key={w.s} className="ro-col" data-now={w.now ? '' : undefined} title={md(w.s) + ' 那週 · ' + fmt(k, w.v) + ' · n=' + w.n}>{w.v != null && w.n ? <><span className="ro-v">{fmt(k, w.v)}</span><i style={{ blockSize: `calc((100% - 24px) * ${(w.v / peak).toFixed(4)})` }} /></> : <span className="ro-v">—</span>}</div>)}
          {mk && <span className="ro-ver" style={{ insetInlineStart: mk.x.toFixed(2) + '%' }} data-end={mk.x > 60 ? '' : undefined}><b>{mk.ver} 發版 {md(mk.t)}</b></span>}
        </div>
        <div className="ro-xl" aria-hidden="true">{ws.map((w) => <span key={w.s} data-now={w.now ? '' : undefined}>{w.now ? '本週' : md(w.s)}<small>n={w.n}</small></span>)}</div>
      </div>
    </div>
  );
}
function HealthBars({ h }: { h: Health }) {
  const hs = healthOf(h), top = hs.sick.slice(0, 5), rest = hs.sick.slice(5), peak = top[0]?.sum || 1;
  const row = (name: string, v: number, sub: string) => <li key={name}><span className="nm" dir="auto">{name}</span><span className="tr" aria-hidden="true"><i style={{ inlineSize: Math.max(0.5, (100 * v) / peak).toFixed(1) + '%' }} /></span><span className="vl">{num(v)} 條<small title={sub}>{sub}</small></span></li>;
  return <><ul className="ro-hb">{top.map((p) => row(p.name, p.sum, '多半是' + KIND_LABEL[p.worst]))}{rest.length > 0 && row('其他 ' + rest.length + ' 個專案', rest.reduce((a, p) => a + p.sum, 0), rest.map((p) => p.name).join('、'))}</ul><p className="ro-foot">{hs.n - hs.sick.length} 個專案沒有問題；沒人查的檔不算缺陷，不列。</p></>;
}
function QuotaBars({ q }: { q: Quota[] }) {
  const qa = quotaOf(q);
  return <><ul className="ro-hb">{q.map((a) => { const sub = a.w7.pct == null ? '沒有 7d 讀數' : '剩 ' + (100 - a.w7.pct) + '%'; return <li key={a.key}><span className="nm" dir="auto">{a.name}</span><span className="tr" aria-hidden="true"><i style={{ inlineSize: (a.w7.pct ?? 0) + '%' }} data-warn={qa?.out && a.key === qa.top.key ? '' : undefined} /></span><span className="vl">{a.w7.pct == null ? '—' : a.w7.pct + '%'}<small title={sub}>{sub}</small></span></li>; })}</ul>
    {qa && <p className="ro-foot">{qa.top.name + ' 的 7d 已用 ' + qa.pct + '%，' + (qa.out ? '照這週的速度' : '') + qa.tail + (qa.rest.length ? '；' + qa.rest.join('；') : '') + '。'}</p>}</>;
}
function Chart({ pick, data, health, quota, from, now, retry }: { pick: Pick; data: ReviewData; health: Got<Health>; quota: Got<NowPayload>; from: number; now: number; retry(): void }) {
  const [t, sub] = TITLE[pick], [href, goL] = GO[pick];
  let body: ReactNode, empty = false;
  if (pick === 'health') body = health.st === 'ok' ? <HealthBars h={health.data} /> : <State s={health} what="文件健康" retry={retry} />;
  else if (pick === 'quota') body = quota.st === 'ok' ? <QuotaBars q={quota.data.quota} /> : <State s={quota} what="額度" retry={retry} />;
  else if (weeksOf(data.tasks, pick, from, now).every((x) => x.v == null || !x.n)) {
    empty = true;
    body = <p className="ro-state"><Inbox aria-hidden="true" />{pick === 'usd' || pick === 'total' ? '這幾週落地的任務都沒有花費明細，畫不出每週花費。明細從 0.198.0 起才記，把期間拉長或改看「落地」。' : '這幾週沒有落地的任務有這個值，畫不出「' + t + '」。把期間拉長或改看「落地」。'}</p>;
  } else body = <Bars k={pick} data={data} from={from} now={now} />;
  return <section className="ro-chart" data-block="rv-chart" data-state={empty ? 'empty' : undefined} aria-labelledby="h-chart"><div className="ro-chart-h"><h2 className="ro-h2" id="h-chart">{t}<span>{sub}</span></h2><a className="ro-link" href={href} data-action="open-detail">{goL}<ChevronRight aria-hidden="true" /></a></div>{body}</section>;
}

function Versions({ bands, picked, set }: { bands: string[]; picked: string[]; set(v: string): void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); document.getElementById('rv-ver-btn')?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const label = !picked.length ? '全部版本' : picked.length === 1 ? picked[0] : (bands.find((b) => picked.includes(b)) ?? picked[0]) + ' 等 ' + picked.length + ' 條';
  return (
    <div className="rv-pop-at">
      <button id="rv-ver-btn" type="button" className="rv-chip" data-action="version-filter" aria-haspopup="listbox" aria-expanded={open} aria-controls="rv-ver" title="版本線：只算版本在這幾條線上的任務" onClick={() => setOpen(!open)}><Tag aria-hidden="true" /><span>{label}</span><ChevronDown aria-hidden="true" /></button>
      {open && (
        <div className="rv-pop" id="rv-ver" role="listbox" aria-label="版本線" aria-multiselectable="true">
          <button type="button" role="option" className="rv-opt" aria-selected={!picked.length} data-action="version-all" onClick={() => set('')}><Check aria-hidden="true" className="rv-ck" />全部版本</button>
          {bands.map((b) => <button key={b} type="button" role="option" className="rv-opt" aria-selected={picked.includes(b)} data-action="version-pick" onClick={() => set((picked.includes(b) ? picked.filter((x) => x !== b) : [...picked, b]).join(','))}><Check aria-hidden="true" className="rv-ck" /><span className="tabular-nums">{b}</span></button>)}
        </div>
      )}
    </div>
  );
}
const COV = '依 agent 類型的花費只在 transcript 還在時拆得出來；其餘任務只剩每站的合計。';

export function ReviewOverview({ query }: { id: string | null; query: URLSearchParams }) {
  const [tick, setTick] = useState(0), retry = () => setTick((n) => n + 1);
  const rv = useOnce<ReviewData>('/station/review.json', tick), hl = useOnce<Health>('/station/docs-health', tick), nw = useOnce<NowPayload>('/station/v3/now.json', tick);
  const days = daysOf(query), pick = pickOf(query), picked = bandsIn(query);
  const set = (k: 'p' | 'pick' | 'v', v: string) => { const n = new URLSearchParams(query); if (v) n.set(k, v); else n.delete(k); goV3('review', undefined, n); };
  const health = hl.st === 'ok' ? hl.data : null, quota = nw.st === 'ok' ? nw.data.quota : null;
  const seg = <div className="sp-seg" role="group" aria-label="期間">{(['7d', '30d', '90d'] as const).map((p) => <button key={p} type="button" data-action="set-period" aria-pressed={days === parseInt(p, 10)} onClick={() => set('p', p)}>{p}</button>)}</div>;
  let body: ReactNode, cov: ReactNode = null;
  if (rv.st === 'loading') body = <>
    <div className="ro-kpi" data-block="rv-kpi">
      <section className="ro-big" data-block="rv-big" data-state="loading" aria-busy="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="rv-m ro-bm"><Sk w="40%" h={20} /><Sk w="50%" h={38} /><Sk w="90%" h={48} /></div>)}
        <span className="sr-only">讀取回顧紀錄</span>
      </section>
    </div>
    <div className="ro-main" data-block="rv-main">
      <section className="ro-ins" data-block="rv-insights" data-state="loading" aria-busy="true">{[0, 1, 2, 3].map((i) => <Sk key={i} w="90%" h={24} mb={16} />)}</section>
      <section className="ro-chart" data-block="rv-chart" data-state="loading" aria-busy="true"><Sk w="50%" h={24} mb={16} /><div className="ro-sk-bars">{[60, 80, 45, 90, 30].map((h, i) => <span key={i} className="ro-sk" style={{ blockSize: h + '%' }} />)}</div></section>
    </div>
  </>;
  else if (rv.st === 'error') body = <State s={rv} what="回顧紀錄" retry={retry} />;
  else {
    // 期間從 review.json 讀到的那一刻往回算（伺服器的鐘，和首頁「今日落地」同一個），不用瀏覽器的 Date.now()。
    const now = rv.data.at, w = windowOf(days, now), data = { ...rv.data, tasks: inBands(rv.data.tasks, picked) };
    const cur = landedIn(data.tasks, w.from, w.to), prev = landedIn(data.tasks, w.prevFrom, w.prevTo), ins = insightsOf(data, health, quota, days, now), miss = data.missing, covered = coveredOf(cur);
    cov = <span className="rv-cov" title={COV}><Database aria-hidden="true" /><span>明細涵蓋 <b className="tabular-nums">{covered}/{cur.length}</b> 任務</span><span className="sr-only">{COV}</span></span>;
    const gap = miss[0] + ' 等 ' + miss.length + ' 項', longer = days === 7 ? '30d' : days === 30 ? '90d' : null;
    const failed = ([['文件健康', hl], ['額度', nw]] as [string, Got<unknown>][]).flatMap(([what, g]) => (g.st === 'error' ? [[what, g.why]] : [])), pending = hl.st === 'loading' || nw.st === 'loading';
    body = <>
      <div className="ro-kpi" data-block="rv-kpi">
        <section className="ro-big" data-block="rv-big" data-state={cur.length ? undefined : 'empty'} aria-label="這段期間：落地、額度、文件健康、花費。按一格，右下的圖換成它；右上角 › 點進細節頁">
          {bigOf(cur, prev, days, health, quota).map((b0) => { const I = BIG_ICON[b0.k], bad = b0.k === 'health' ? hl : b0.k === 'quota' ? nw : null;
            const b = bad?.st === 'error' ? { ...b0, v: '—', unit: '', tone: 'flat' as Tone, s: '讀不到' + (b0.k === 'health' ? '文件健康' : '額度') + '：' + bad.why } : b0; return (
            <div key={b.k} className="ro-t">
              <button type="button" className="rv-m ro-bm" data-action="pick-metric" aria-pressed={pick === b.k} onClick={() => set('pick', b.k)}>
                <span className="ro-bm-l"><St tone={b.tone} /><span aria-hidden="true">·</span><I aria-hidden="true" />{b.label}</span>
                <span className="ro-bm-v">{b.v}{b.unit && <small>{b.unit}</small>}</span>
                <span className="ro-bm-s" dir="auto" title={b.s}>{b.s}</span>
              </button>
              <a className="ro-go" href={b.go} data-action="open-detail" aria-label={b.label + '：' + b.goL} title={b.goL}><ChevronRight aria-hidden="true" /></a>
            </div>); })}
          {!cur.length && <p className="ro-state"><Inbox aria-hidden="true" /><span>近 {days} 天沒有落地的任務，所以落地和花費都是 0；額度和文件健康照常顯示。把期間拉長再看。</span>{longer && <button type="button" className="rv-chip" data-action="set-period" onClick={() => set('p', longer)}>看近 {parseInt(longer, 10)} 天</button>}</p>}
        </section>
        <div className="ro-small" data-block="rv-metrics" role="group" aria-label="其他指標，按一格，右下的圖換成它的每週長條">
          {smallOf(cur, prev).map((m) => { const I = SMALL_ICON[m.k], D = m.tone === 'flat' ? Minus : m.up ? TrendingUp : TrendingDown; return (
            <button key={m.k} type="button" className="rv-m ro-sm" data-action="pick-metric" aria-pressed={pick === m.k} title={m.title} onClick={() => set('pick', m.k)}>
              <span className="rv-m-l"><I aria-hidden="true" />{m.label}</span><span className="ro-sm-v">{m.v}</span>
              <span className="ro-sm-d" title={m.d ?? '前期 —'}>{m.d ? <span className="rv-delta" data-tone={m.tone}><D aria-hidden="true" />{m.d}</span> : <span>前期 —</span>}</span>
            </button>); })}
          {miss.length > 0 && <div className="rv-m ro-sm" aria-disabled="true" title={miss.join('、') + '：這幾項還沒寫進 session 紀錄，收集後各自變成一格'}><span className="rv-m-l"><CircleDashed aria-hidden="true" />還沒收集</span><span className="ro-gap" title={gap}>{gap}</span></div>}
        </div>
      </div>
      <div className="ro-main" data-block="rv-main">
        <section className="ro-ins" data-block="rv-insights" data-state={ins.length ? undefined : pending ? 'loading' : failed.length ? 'error' : 'empty'} aria-labelledby="h-ins">
          <h2 className="ro-h2" id="h-ins">重點<span>近 {days} 天 · 注意 {ins.filter((x) => x.tone === 'bad').length} 句排在前面 · 右邊點進證明它的那頁</span></h2>
          {failed.length > 0 && <p className="ro-state" role="alert"><CircleAlert aria-hidden="true" />讀不到{failed.map(([what, why]) => what + '：' + why).join('；')}。重點裡少了它們的句子。<button type="button" className="rv-chip" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新讀取</button></p>}
          {ins.length ?<ul tabIndex={0} aria-label="重點，注意的排在前面">{ins.map((x, i) => (
            <li key={i} data-tone={x.tone} data-split={x.tone === 'bad' && ins[i + 1]?.tone !== 'bad' ? '' : undefined}>
              <St tone={x.tone} /><span className="ro-in-t" dir="auto" title={x.text}>{x.text}</span><span className="ro-in-n" title={x.n}>{x.n}</span>
              <a className="ro-link" data-action="open-insight" href={x.href} aria-label={'看' + x.tab + '：「' + x.text.slice(0, 40) + '」的依據'}>看{x.tab}<ChevronRight aria-hidden="true" /></a>
            </li>))}</ul> : pending ? <div aria-busy="true">{[0, 1, 2, 3].map((i) => <Sk key={i} w="90%" h={24} mb={16} />)}</div>
            : !failed.length && <p className="ro-state"><CircleCheck aria-hidden="true" />沒有要注意的事：文件沒有問題，額度還沒有 7d 讀數；這段期間落地的任務太少，算不出版本前後的差別。{days < 90 && '把期間拉長到 90 天再看。'}</p>}
        </section>
        <Chart pick={pick} data={data} health={hl} quota={nw} from={w.from} now={now} retry={retry} />
      </div>
    </>;
  }
  return <div className="ro" data-block="review-overview"><SubNav at="overview"><Versions bands={rv.st === 'ok' ? bandsOf(rv.data.versions) : []} picked={picked} set={(v) => set('v', v)} />{seg}{cov}</SubNav><div className="ro-body">{body}</div></div>;
}
