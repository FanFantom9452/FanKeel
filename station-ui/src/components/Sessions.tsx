// station-ui/src/components/Sessions.tsx — F3 Sessions「最近」（mockup-F3.html）：現在列、四格期間（摘要也是日期篩選）、
// 篩選加十筆一頁的清單；右邊的比較托盤最多 3 個（data-action="compare"）。篩選、勾選與比較的狀態留在元件裡，
// 3 秒一次的輪詢換 data 時不會丟；不在資料裡的 id 會被濾掉。
import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp, CircleAlert, Columns2, RotateCcw, Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BlockState, Missing } from '@/components/BlockState';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { FRESH, PER, PLABEL, QUOTA_TITLE, SORTS, compareOf, costOf, dur, int, itemsOf, lastOf, midSplit, money, nowCounts, pageOf, pagesShown, placeOf, quotaParts, startOf, view, when } from '@/lib/sessions';
import type { Account, Item, Line, PeriodSum, Query, Sess, SortKey } from '@/lib/sessions';
import './Sessions.css';

const titleOf = (s: Sess) => s.task || '（未命名）';

function Mid({ text }: { text: string }) {
  const [h, t] = midSplit(text);
  return <span className="ssv-mid" dir="auto" title={text}><span className="min-w-[1em] overflow-hidden text-ellipsis">{h}</span>{t && <span className="shrink-0">{t}</span>}</span>;
}

function Result({ s }: { s: Sess }) {
  const p = placeOf(s);
  return (
    <span className="ssv-res inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {p ? <><span className="font-medium">{p.stage}</span><span className="tabular-nums text-foreground">{p.at}/{p.of}</span></> : <span>初始化中，沒有路線</span>}
      {p && s.state === 'down' && p.stage !== 'land' && <span className="ssv-tag">沒走完</span>}
      {s.state === 'live' && <span className="ssv-tag ssv-tag-run"><span className="size-2 rounded-full bg-current" aria-hidden="true" />在跑</span>}
      {s.state === 'stale' && <span className="ssv-tag ssv-tag-stale">可能已停</span>}
    </span>
  );
}

function Sub({ s, place = true }: { s: Sess; place?: boolean }) {
  return <span className="ssv-sub"><Mid text={s.project || s.pkey || ''} /><code className="font-mono">{s.id.slice(0, 8)}</code>{place && <Result s={s} />}</span>;
}

function Quota({ s, accounts }: { s: Sess; accounts: Account[] }) {
  const c = costOf(s), parts = c > 0 ? quotaParts(c, s.account, accounts) : [];
  return parts.length ? <span className="ssv-q" title={QUOTA_TITLE}>≈ {parts.join(' · ')}</span> : null;
}

function NowStrip({ all, hasData }: { all: Sess[]; hasData: boolean }) {
  const c = nowCounts(all);
  const n = (v: number) => (hasData ? <b className="tabular-nums">{int(v)}</b> : <Missing />);
  return (
    <a data-block="sessions-now" className="ssv-now" href={hrefOf('live')}>
      <span className="ssv-now-i">{c.run || !hasData ? <>{c.run > 0 && <span className="size-2 rounded-full bg-sd-ok" aria-hidden="true" />}{n(c.run)} 個在跑</> : '沒有 session 在跑'}</span>
      <span className="ssv-now-i">{c.gate || !hasData ? <>{n(c.gate)} 個 gate 等你回答</> : '沒有 gate 等你回答'}</span>
      {c.stale > 0 && <span className="ssv-now-i">{n(c.stale)} 個可能已停</span>}
      <span className="ssv-now-go">到「進行中」看<ArrowRight className="size-4" aria-hidden="true" /></span>
    </a>
  );
}

function Periods({ periods, cur, none, prices, onPick }: { periods: PeriodSum[]; cur: string; none: boolean; prices: string | null; onPick(d: Query['d']): void }) {
  // An empty registry draws only the pressed card and how to get a first session (mockup-F3 state sheet).
  const shown = none ? periods.filter((p) => p.d === cur) : periods;
  const lost = periods.some((p) => p.d === cur && p.unpriced);
  const body = (p: PeriodSum) => (
    <>
      <span className="ssv-pt-l">{PLABEL[p.d]}</span>
      <span className="ssv-pt-usd tabular-nums">{p.unpriced ? <Missing /> : p.usd === null ? '花費只記 30 天' : '花費 ' + (money(p.usd) ?? '$0')}</span>
      <span className="ssv-pt-n"><b className="tabular-nums">{int(p.n)}</b> 個 session</span>
      <span className="ssv-pt-f">走到 land <b className="tabular-nums">{int(p.landed)}</b> · 還沒走完 <b className="tabular-nums">{int(p.mid)}</b></span>
    </>
  );
  return (
    <div data-block="sessions-periods" className="flex flex-col gap-2" role="group" aria-label="期間：以最後動靜算">
      <div className={'ssv-pts' + (none ? ' ssv-pts-1' : '')}>
        {/* Only the pressed card is disabled: the others stay buttons, so a period with priced spend is one press away. */}
        {shown.map((p) => (p.d === cur && p.unpriced ? <div key={p.d} className="ssv-pt" data-period={p.d} aria-disabled="true">{body(p)}</div> : (
          <button key={p.d} type="button" className="ssv-pt" data-period={p.d} aria-pressed={p.d === cur} onClick={() => onPick(p.d)}>{body(p)}</button>
        )))}
      </div>
      {lost && (
        <div role="alert" className="flex items-start gap-2 text-[13px] leading-[1.7]">
          <CircleAlert className="mt-1 size-4 shrink-0 text-destructive" aria-hidden="true" />
          <div className="flex min-w-0 flex-col gap-2">
            <p className="m-0"><b className="font-semibold">花費算不出來</b></p>
            <p className="m-0 text-muted-foreground">有 model 不在價目表裡{prices ? '（價目表 ' + prices + '）' : ''}。數量照算，花費等價目表更新後才有。</p>
            <span><Button variant="outline" size="sm" asChild><a href={hrefOf('settings')}><Settings aria-hidden="true" />到設定更新價目表</a></Button></span>
          </div>
        </div>
      )}
      {none && <p className="m-0 text-[13px] leading-[1.7] text-muted-foreground">還沒有任何 session。在任何專案的 Claude Code 裡打 <code className="font-mono">/fankeel</code> 開一個任務，這裡就會數到它。</p>}
    </div>
  );
}

type SetQ = (over: Partial<Query>) => void;

function Pick({ id, label, k, q, set, items }: { id: string; label: string; k: 'p' | 'g' | 'c'; q: Query; set: SetQ; items: Item[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">{label}</label>
      <span className="ssv-sel relative flex min-w-0">
        <select id={id} data-filter={k} value={q[k]} onChange={(e) => set(k === 'p' ? { p: e.target.value } : k === 'g' ? { g: e.target.value } : { c: e.target.value })}>
          {items.map((it) => <option key={it.v} value={it.v}>{`${it.label}（${int(it.n)}）`}</option>)}
        </select>
        <ChevronDown className="ssv-sel-ic" aria-hidden="true" />
      </span>
    </div>
  );
}

function Th({ k, label, q, onSort, cls }: { k: SortKey; label: string; q: Query; onSort(k: SortKey): void; cls: string }) {
  const on = q.sort === k, Icon = on && q.dir > 0 ? ChevronUp : ChevronDown;
  return (
    <th scope="col" className={cls} aria-sort={on ? (q.dir < 0 ? 'descending' : 'ascending') : undefined}>
      <button type="button" className="ssv-sort" data-sort={k} onClick={() => onSort(k)}>
        {label}<Icon className={'size-3' + (on ? '' : ' opacity-50')} aria-hidden="true" />
      </button>
    </th>
  );
}

function Row({ s, picked, onTick, accounts }: { s: Sess; picked: string[]; onTick(id: string): void; accounts: Account[] }) {
  const on = picked.includes(s.id), full = picked.length >= 3 && !on;
  const why = !s.hasDetail ? '沒有 transcript，沒有可比的' : full ? '最多比 3 個，先取消一個' : '';
  const c = money(costOf(s)), ck = dur(s.clock ?? NaN);
  return (
    <tr data-row={s.id} className={on ? 'is-on' : undefined}>
      <td className="ssv-c-ck">
        <label className="ssv-ck" title={why || undefined}>
          <input type="checkbox" data-tick={s.id} checked={on} disabled={Boolean(why)} onChange={() => onTick(s.id)}
            aria-label={'勾選「' + (s.task || '未命名 ' + s.id.slice(0, 8)) + '」來比較' + (why ? '：' + why : '')} />
        </label>
      </td>
      <td className="min-w-0">
        <a className={'ssv-task' + (s.task ? '' : ' ssv-un')} href={hrefOf('session', s.id)} dir="auto">{titleOf(s)}</a>
        <Sub s={s} />
        {!s.hasDetail && <span className="mt-1 block text-xs text-muted-foreground">沒有 transcript，不能比較</span>}
      </td>
      <td className="ssv-num">{c ? <span className="block font-medium tabular-nums">{c}</span> : <Missing />}<Quota s={s} accounts={accounts} /></td>
      <td className="ssv-c-at tabular-nums">{when(lastOf(s)) ?? <Missing />}</td>
      <td className="ssv-num tabular-nums">{ck ?? <Missing />}</td>
    </tr>
  );
}

function Pager({ total, pg, pages, from, to, onPage }: { total: number; pg: number; pages: number; from: number; to: number; onPage(pg: number): void }) {
  if (!total) return null;
  return (
    <nav className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2" aria-label="清單的分頁">
      <span className="text-sm text-muted-foreground">第 <span className="tabular-nums">{from}–{to}</span> 筆，共 <span className="tabular-nums">{int(total)}</span> 筆</span>
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="outline" size="sm" disabled={pg === 0} onClick={() => onPage(pg - 1)}>上一頁</Button>
        {pagesShown(pages, pg).map((i, j) => (i === 'gap' ? <span key={'g' + j} className="px-1 text-muted-foreground" aria-hidden="true">…</span> : (
          <Button key={i} variant="outline" size="sm" className="ssv-page min-w-8" aria-current={i === pg ? 'page' : undefined} aria-label={'第 ' + (i + 1) + ' 頁'} onClick={() => onPage(i)}>{i + 1}</Button>
        )))}
        <Button variant="outline" size="sm" disabled={pg >= pages - 1} onClick={() => onPage(pg + 1)}>下一頁</Button>
      </div>
    </nav>
  );
}

const STAGE_SAID: Record<string, string> = { land: '走到 land', mid: '還沒走完', init: '初始化中' };
// Every condition that can empty the list, the period included: with no filter set it is the period alone.
function whyEmpty(all: Sess[], q: Query): string {
  const proj = q.p ? all.find((s) => s.pkey === q.p)?.project || q.p : '';
  const stage = q.g ? STAGE_SAID[q.g] || '停在 ' + q.g : '';
  return [proj, stage, q.c ? '花費 ≥ $' + q.c : '', q.d ? PLABEL[q.d] : ''].filter(Boolean).join('、');
}

type ListProps = { all: Sess[]; list: Sess[]; q: Query; set: SetQ; picked: string[]; onTick(id: string): void; accounts: Account[]; load: PageProps['load']; now: number };

function SessionList({ all, list, q, set, picked, onTick, accounts, load, now }: ListProps) {
  const page = pageOf(list, q.pg);
  const [how, hi, lo] = SORTS[q.sort];
  const onSort = (k: SortKey) => set(k === q.sort ? { dir: q.dir < 0 ? 1 : -1 } : { sort: k, dir: -1 });
  return (
    <section data-block="sessions-list" className="flex min-w-0 flex-col gap-2" aria-labelledby="ss-cap">
      <header className="flex flex-col gap-4">
        <h2 id="ss-cap" className="text-base font-semibold">{how} <span className="ms-2 text-xs font-normal text-muted-foreground">{q.dir < 0 ? hi : lo}，一頁 {PER} 筆，{PLABEL[q.d]}</span></h2>
        {load.hasData && (
          <div className="ssv-filters" role="group" aria-label="篩選 session">
            <Pick id="f-proj" label="專案" k="p" q={q} set={set} items={itemsOf('p', all, q, now)} />
            <Pick id="f-stage" label="停在哪一站" k="g" q={q} set={set} items={itemsOf('g', all, q, now)} />
            <Pick id="f-cost" label="花費" k="c" q={q} set={set} items={itemsOf('c', all, q, now)} />
            {(q.p || q.g || q.c) && <Button variant="outline" size="sm" data-reset onClick={() => set({ p: '', g: '', c: '' })}><RotateCcw aria-hidden="true" />重設篩選</Button>}
          </div>
        )}
      </header>
      <BlockState load={load} empty={false} emptyText="">
        <div className="sd-scroll">
          <table className="ssv-list">
            <caption className="sr-only">最近的 session，勾兩到三個來比較</caption>
            <colgroup><col className="ssv-col-ck" /><col /><col className="ssv-col-usd" /><col className="ssv-col-at" /><col className="ssv-col-at" /></colgroup>
            <thead>
              <tr>
                <th scope="col" className="ssv-c-ck"><span className="sr-only">勾選來比較</span></th>
                <th scope="col">任務 · 專案 · 停在哪</th>
                <Th k="usd" label="花費" q={q} onSort={onSort} cls="ssv-num" />
                <Th k="last" label="最後動靜" q={q} onSort={onSort} cls="ssv-c-at" />
                <Th k="ck" label="用時" q={q} onSort={onSort} cls="ssv-num" />
              </tr>
            </thead>
            <tbody>
              {page.rows.map((s) => <Row key={s.id} s={s} picked={picked} onTick={onTick} accounts={accounts} />)}
              {list.length === 0 && (
                <tr>
                  <td colSpan={5} className="ssv-empty">
                    {all.length ? <>
                      <p>沒有 session 符合「{whyEmpty(all, q)}」。放寬一個條件，或全部重設。</p>
                      <Button variant="outline" size="sm" onClick={() => set({ d: '', p: '', g: '', c: '' })}><RotateCcw aria-hidden="true" />重設篩選</Button>
                    </> : <p>還沒有任何 session。開一個任務後，這裡會列出來。</p>}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pager total={list.length} pg={page.pg} pages={page.pages} from={page.from} to={page.to} onPage={(pg) => set({ pg })} />
      </BlockState>
    </section>
  );
}

function Cells({ l, list, accounts }: { l: Line; list: Sess[]; accounts: Account[] }) {
  if (l.kind === 'none') return <td colSpan={list.length}><Missing /></td>;
  if (l.kind === 'same') return <td colSpan={list.length}><span className="ssv-v tabular-nums">{l.text ?? <Missing />}</span><span className="ssv-eq">{l.n} 個一樣</span></td>;
  return (
    <>
      {l.cells.map((c, i) => (
        <td key={list[i].id} className={c.top ? 'ssv-top' : undefined}>
          <span className="ssv-v tabular-nums">{c.text ?? <Missing />}</span>
          {c.more && <span className="block text-xs text-[var(--sd-muted-ink)]">{c.more}</span>}
          {l.key && <Quota s={list[i]} accounts={accounts} />}
        </td>
      ))}
    </>
  );
}

function Head({ s, onUntick }: { s: Sess; onUntick(id: string): void }) {
  return (
    <div className="ssv-cmp-h flex items-start gap-2">
      <a className="ssv-task" href={hrefOf('session', s.id)} dir="auto">{titleOf(s)}</a>
      <Button variant="outline" size="sm" className="-my-1" aria-label={'拿掉「' + titleOf(s) + '」'} onClick={() => onUntick(s.id)}><X aria-hidden="true" />拿掉</Button>
    </div>
  );
}

function CmpTable({ list, accounts, onUntick }: { list: Sess[]; accounts: Account[]; onUntick(id: string): void }) {
  const { lines, stages } = compareOf(list);
  const n = list.length;
  return (
    <>
      <div className="sd-scroll">
        <table className="ssv-cmp" data-n={n}>
          <caption className="sr-only">並排比較 {n} 個 session，每一列較大的值標「多」</caption>
          <colgroup><col className="ssv-cmp-kcol" />{list.map((s) => <col key={s.id} />)}</colgroup>
          <thead>
            <tr><th scope="col"><span className="sr-only">項目</span></th>{list.map((s) => <th key={s.id} scope="col"><Head s={s} onUntick={onUntick} /><Sub s={s} place={false} /></th>)}</tr>
          </thead>
          <tbody>
            <tr><th scope="row">停在</th>{list.map((s) => <td key={s.id}><Result s={s} /></td>)}</tr>
            {lines.map((l) => <tr key={l.label} className={l.key ? 'ssv-key' : undefined}><th scope="row">{l.label}</th><Cells l={l} list={list} accounts={accounts} /></tr>)}
            <tr><th scope="row">開始</th>{list.map((s) => <td key={s.id}><span className="ssv-v tabular-nums">{when(startOf(s)) ?? <Missing />}</span></td>)}</tr>
          </tbody>
          {stages.length > 0 && (
            <tbody>
              <tr><th scope="colgroup" colSpan={n + 1} className="ssv-sec">各站花費</th></tr>
              {stages.map((r) => (
                <tr key={r.stage}>
                  <th scope="row">{r.stage}</th>
                  {r.cells.map((c, i) => (
                    <td key={list[i].id} className={c?.top ? 'ssv-top' : undefined}>
                      {c ? <span className="flex min-w-0 items-center gap-2"><span className="ssv-bar" aria-hidden="true"><i style={{ inlineSize: c.pct + '%' }} /></span><span className="ssv-v ssv-bar-v tabular-nums">{c.usd}</span></span> : <Missing />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>
      <p className="mt-4 mb-0 max-w-[65ch] text-xs leading-[1.7] text-muted-foreground">token 含快取讀寫。花費下的「≈ 週、5H」是估算：API 價格 ÷ 這個帳號每 1% 額度的美元；沒有帳號紀錄的 session 不算。</p>
    </>
  );
}

function Picks({ list, onUntick }: { list: Sess[]; onUntick(id: string): void }) {
  return (
    <div className="ssv-picks" data-n={Math.max(2, list.length)}>
      {list.map((s) => (
        <div key={s.id} className="ssv-pick">
          <Head s={s} onUntick={onUntick} />
          <Sub s={s} place={false} />
          <span className="ssv-pick-fig"><span className="tabular-nums">{money(costOf(s)) ?? <Missing />}</span><Result s={s} /></span>
        </div>
      ))}
      {list.length === 1 && <div className="ssv-pick ssv-pick-slot"><span className="font-medium">再勾一個</span><span className="text-muted-foreground">在左邊清單勾第二個 session，這一欄就會放它。</span></div>}
    </div>
  );
}

type TrayProps = { picked: Sess[]; compared: Sess[] | null; accounts: Account[]; onCompare(): void; onUntick(id: string): void; onClear(): void };

// 比較過的永遠是勾選的子集（拿掉時兩邊一起拿），所以有表時勾選至少 2 個：同一組是「已並排」，不同是舊表加虛線。
function CompareTray({ picked, compared, accounts, onCompare, onUntick, onClear }: TrayProps) {
  const head = useRef<HTMLHeadingElement>(null);
  const then = (f: () => void) => { f(); head.current?.focus(); };
  const n = picked.length;
  const cur = compared !== null && compared.length === n && compared.every((s, i) => s.id === picked[i].id);
  const sub = compared ? (cur ? '表上就是勾選的這 ' + n + ' 個。每一列較大的值標「多」，點標題開那個 session。'
    : '勾選改了：表上還是之前的 ' + compared.length + ' 個，按「比較 ' + n + ' 個 session」換成新的。')
    : !n ? '勾兩到三列來比較，翻頁也記得。' : n < 2 ? '已勾 ' + n + ' 個，再勾一個才能比較。' : '已勾 ' + n + ' 個，按「比較 ' + n + ' 個 session」並排。';
  const untick = (id: string) => then(() => onUntick(id));
  return (
    <section data-block="sessions-compare" className="ssv-tray" aria-labelledby="cmp-h">
      <header className="ssv-tray-head">
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
          <h2 id="cmp-h" ref={head} tabIndex={-1} className="text-base font-semibold">比較</h2>
          <p id="cmp-why" className="m-0 max-w-[60ch] text-[13px] leading-[1.7] text-muted-foreground" role="status">{sub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {cur ? (
            <Button variant="outline" className="ssv-cmp-done" data-action="compare" disabled aria-describedby="cmp-why"><Check aria-hidden="true" />已並排這 {n} 個</Button>
          ) : (
            <Button data-action="compare" disabled={n < 2} aria-describedby={n < 2 ? 'cmp-why' : undefined} onClick={() => then(onCompare)}><Columns2 aria-hidden="true" />{n < 2 ? '比較（已勾 ' + n + '／最多 3）' : '比較 ' + n + ' 個 session'}</Button>
          )}
          <Button variant="outline" disabled={!n} onClick={() => then(onClear)}>取消勾選</Button>
        </div>
      </header>
      <div className="ssv-tray-body min-w-0 pt-2 pb-6">
        {compared ? (
          <div className={cur ? undefined : 'ssv-stale border-t-2 border-dashed pt-2'}><CmpTable list={compared} accounts={accounts} onUntick={untick} /></div>
        ) : n ? <Picks list={picked} onUntick={untick} /> : (
          <div className="ssv-tray-empty flex flex-col items-start gap-2 py-6 text-[13px] leading-[1.7] text-muted-foreground"><Columns2 className="size-6" aria-hidden="true" /><p>還沒有勾選。在左邊清單勾兩到三個 session，這裡會把它們並排：花費、用時、派工、等你回答的時間與各站花費，較大的值標「多」。</p></div>
        )}
      </div>
    </section>
  );
}

export function Sessions({ data, load, now }: PageProps) {
  const all = useMemo(() => (data?.sessions ?? []) as unknown as Sess[], [data]);
  const accounts = (data?.quota as { accounts?: Account[] } | undefined)?.accounts ?? [];
  const [q, setQ] = useState<Query>(FRESH);
  const [ticked, setTicked] = useState<string[]>([]);
  const byId = useMemo(() => new Map(all.map((s) => [s.id, s])), [all]);
  const picked = ticked.filter((id) => byId.has(id));
  const v = useMemo(() => view(all, q, now), [all, q, now]);
  const set: SetQ = (over) => setQ((p) => ({ ...p, pg: 0, ...over }));
  const [cmpIds, setCmpIds] = useState<string[] | null>(null);
  // Against picked, not byId: a compared id unticked while a poll had dropped it must not come back with it.
  const kept = (cmpIds || []).filter((id) => picked.includes(id));
  const compared = kept.length >= 2 ? kept.map((id) => byId.get(id) as Sess) : null;
  const untick = (id: string) => {
    setTicked(picked.filter((x) => x !== id));
    setCmpIds((c) => { const left = (c || []).filter((x) => x !== id); return left.length >= 2 ? left : null; });
  };
  const onTick = (id: string) => (picked.includes(id) ? untick(id) : setTicked(picked.length < 3 ? [...picked, id] : picked));
  return (
    <div data-block="sessions-page" className="flex max-w-[100rem] flex-col gap-6">
      <section data-block="sessions-head" className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4" aria-labelledby="ss-title">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 id="ss-title" className="text-xl font-semibold">最近</h1>
          <p className="m-0 max-w-[65ch] text-[13px] leading-[1.7] text-muted-foreground">依最後動靜排。勾兩到三個 session，右邊並排比較花費、用時與卡在哪一站。</p>
        </div>
        <NowStrip all={all} hasData={load.hasData} />
      </section>
      <BlockState load={load} empty={false} emptyText="" rows={1}>
        <Periods periods={v.periods} cur={q.d} none={all.length === 0} prices={typeof data?.pricesVerified === 'string' ? data.pricesVerified : null} onPick={(d) => set({ d })} />
      </BlockState>
      <div data-block="sessions-work" className="ssv-work">
        <SessionList all={all} list={v.list} q={q} set={set} picked={picked} onTick={onTick} accounts={accounts} load={load} now={now} />
        <CompareTray picked={picked.map((id) => byId.get(id) as Sess)} compared={compared} accounts={accounts}
          onCompare={() => setCmpIds(picked)} onUntick={untick} onClear={() => { setTicked([]); setCmpIds(null); }} />
      </div>
    </div>
  );
}
