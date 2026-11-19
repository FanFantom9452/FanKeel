// station-ui/src/components/Sessions.tsx — Sessions（mockup-sessions.html）：舊的「最近」與「全部清單」併成一頁（F3、F4）。
// 要你做的事、四格 KPI，「最近的 session」卡（篩選、十筆一頁、勾 2–3 個在同一張卡裡並排比較），側欄停了沒收與哪種做法比較貴。
// 篩選、勾選與比較留在元件裡，3 秒一次的輪詢換 data 時不會丟；不在資料裡的 id 會被濾掉。
import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, Check, ChevronDown, ChevronUp, CircleStop, Columns2, Hourglass, Pause, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BlockState, Missing } from '@/components/BlockState';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { StaleCard, useStale } from '@/components/List';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { DAYS, FRESH, NEED_WORD, PER, PLABEL, QUOTA_TITLE, ROUTE, SORTS, clockOf, compareOf, costOf, int, itemsOf, kpisOf, lastOf, midSplit, money, needOf, pageOf, pagesShown, placeOf, quotaParts, routesOf, since, startOf, view, when } from '@/lib/sessions';
import type { Account, Item, Line, Need, Query, RouteRow, Sess, Series, SortKey } from '@/lib/sessions';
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

type SetQ = (over: Partial<Query>) => void;

function Pick({ id, label, k, q, set, items }: { id: string; label: string; k: 'st' | 'p' | 'd'; q: Query; set: SetQ; items: Item[] }) {
  return (
    <span className="ssv-sel relative flex min-w-0">
      <label htmlFor={id} className="sr-only">{label}</label>
      <select id={id} data-filter={k} value={q[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<Query>)}>
        {items.map((it) => <option key={it.v} value={it.v}>{it.n < 0 ? it.label : `${it.label}（${int(it.n)}）`}</option>)}
      </select>
      <ChevronDown className="ssv-sel-ic" aria-hidden="true" />
    </span>
  );
}
const PERIOD_ITEMS: Item[] = DAYS.map((d) => ({ v: d, label: PLABEL[d], n: -1 }));
const NEED_ICON: Record<Need, typeof Activity> = { run: Activity, wait: Pause, stop: Hourglass, land: Check, done: CircleStop };

function Row({ s, picked, onTick, accounts }: { s: Sess; picked: string[]; onTick(id: string): void; accounts: Account[] }) {
  const on = picked.includes(s.id), full = picked.length >= 3 && !on;
  const why = !s.hasDetail ? '沒有 transcript，不能比較' : full ? '最多比 3 個，先取消一個' : '';
  const need = needOf(s), Icon = NEED_ICON[need], p = placeOf(s), c = money(costOf(s));
  return (
    <tr data-row={s.id} data-need={need} className={on ? 'is-on' : undefined}>
      <td className="ssv-c-ck">
        <label className="ssv-ck" title={why || undefined}>
          <input type="checkbox" data-tick={s.id} checked={on} disabled={Boolean(why)} onChange={() => onTick(s.id)}
            aria-label={'勾選「' + (s.task || '未命名 ' + s.id.slice(0, 8)) + '」來比較' + (why ? '：' + why : '')} />
        </label>
      </td>
      <td className="min-w-0">
        <span className="ss-tk">
          <span className="ss-st" title={NEED_WORD[need]}><Icon className="size-4" aria-hidden="true" /><span className="sr-only">{NEED_WORD[need]}：</span></span>
          <a className={'ssv-task' + (s.task ? '' : ' ssv-un')} href={hrefOf('session', s.id)} dir="auto">{titleOf(s)}</a>
        </span>
      </td>
      <td className="ss-proj"><Mid text={s.project || s.pkey || ''} /></td>
      <td>{p ? <span className="ss-at"><span className="font-mono">{p.stage}</span><span className="tabular-nums">{p.at}/{p.of}</span></span> : <Missing />}</td>
      <td className="ssv-num">{c ? <span className="block font-medium tabular-nums">{c}</span> : <Missing />}<Quota s={s} accounts={accounts} /></td>
      <td className="ssv-num ssv-c-at tabular-nums">{when(lastOf(s)) ?? <Missing />}</td>
    </tr>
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

// Every condition that can empty the list, the period included: with no filter set it is the period alone.
function whyEmpty(all: Sess[], q: Query): string {
  const proj = q.p ? all.find((s) => s.pkey === q.p)?.project || q.p : '';
  return [q.st ? NEED_WORD[q.st] : '', proj, q.d ? PLABEL[q.d] : ''].filter(Boolean).join('、');
}

type ListProps = { all: Sess[]; list: Sess[]; q: Query; set: SetQ; picked: string[]; onTick(id: string): void; accounts: Account[]; load: PageProps['load']; now: number; onCompare(): void; onUntickAll(): void };

function ListCard({ all, list, q, set, picked, onTick, accounts, load, now, onCompare, onUntickAll }: ListProps) {
  const page = pageOf(list, q.pg), n = picked.length;
  const onSort = (k: SortKey) => set(k === q.sort ? { dir: q.dir < 0 ? 1 : -1 } : { sort: k, dir: -1 });
  const say = !n ? '勾 2–3 個來比較（灰掉的沒有 transcript）' : n < 2 ? '已勾 1 個，再勾一個才能比較' : '已勾 ' + n + ' 個';
  const foot = (
    <div className="ss-foot">
      <div className="ss-bulk">
        <span id="ss-bulk-t" role="status">{say}</span>
        <Button variant="outline" size="sm" data-action="compare" disabled={n < 2} aria-describedby="ss-bulk-t" onClick={onCompare}><Columns2 aria-hidden="true" />{n < 2 ? '比較' : '比較 ' + n + ' 個'}</Button>
        {n > 0 && <Button variant="outline" size="sm" data-action="untick-all" onClick={onUntickAll}>取消勾選</Button>}
      </div>
      <Pager total={list.length} pg={page.pg} pages={page.pages} from={page.from} to={page.to} onPage={(pg) => set({ pg })} />
    </div>
  );
  // The bulk bar and pager sit in the card foot, outside the scrolling body, so they stay on screen while the rows scroll.
  return (
    <ToolCard title="最近的 session" count={list.length} block="ss-list" scroll foot={foot}>
      {load.hasData && (
        <div className="ss-filters" role="group" aria-label="篩選 session">
          <Pick id="ss-f-st" label="狀態" k="st" q={q} set={set} items={itemsOf('st', all, q, now)} />
          <Pick id="ss-f-p" label="專案" k="p" q={q} set={set} items={itemsOf('p', all, q, now)} />
          <Pick id="ss-f-d" label="期間" k="d" q={q} set={set} items={PERIOD_ITEMS} />
        </div>
      )}
      <BlockState load={load} empty={false} emptyText="">
        <div className="sd-scroll">
          <table className="ssv-list">
            <caption className="sr-only">最近的 session，{SORTS[q.sort][0]}，一頁 {PER} 筆；勾兩到三個來比較</caption>
            <colgroup><col className="ssv-col-ck" /><col /><col className="ss-col-proj" /><col className="ss-col-at" /><col className="ssv-col-usd" /><col className="ssv-col-at" /></colgroup>
            <thead>
              <tr>
                <th scope="col" className="ssv-c-ck"><span className="sr-only">勾選來比較</span></th>
                <th scope="col">任務</th><th scope="col">專案</th><th scope="col">停在</th>
                <Th k="usd" label="花費" q={q} onSort={onSort} cls="ssv-num" />
                <Th k="last" label="最後動靜" q={q} onSort={onSort} cls="ssv-num" />
              </tr>
            </thead>
            <tbody>
              {page.rows.map((s) => <Row key={s.id} s={s} picked={picked} onTick={onTick} accounts={accounts} />)}
              {list.length === 0 && (
                <tr><td colSpan={6} className="ssv-empty">
                  {all.length ? <>
                    <p>沒有 session 符合「{whyEmpty(all, q)}」。放寬一個條件，或全部重設。</p>
                    <Button variant="outline" size="sm" onClick={() => set({ st: '', p: '', d: '' })}><RotateCcw aria-hidden="true" />重設篩選</Button>
                  </> : <p>還沒有任何 session。在任何專案的 Claude Code 裡打 <code className="font-mono">/fankeel</code> 開一個任務，3 秒內就會列在這裡。</p>}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </BlockState>
    </ToolCard>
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

function CmpView({ list, accounts, onUntick, onBack }: { list: Sess[]; accounts: Account[]; onUntick(id: string): void; onBack(): void }) {
  return (
    <>
      <div className="ss-cmp-bar">
        <span>每一列較大的值標「多」；花費＝主 session＋派工。</span>
        <Button variant="outline" size="sm" data-action="compare-back" onClick={onBack}><ArrowLeft aria-hidden="true" />回到清單</Button>
      </div>
      <CmpTable list={list} accounts={accounts} onUntick={onUntick} />
    </>
  );
}

function RoutesCard({ routes }: { routes: RouteRow[] }) {
  return (
    <ToolCard title="哪種做法比較貴" count={routes.reduce((n, r) => n + r.n, 0)} more={hrefOf('spend')} block="ss-routes">
      {routes.length ? (
        <table className="ss-rt">
          <caption className="sr-only">近 30 天走到 land 的任務按路線分組：每件花費的中位與件數，貴的在上面</caption>
          <thead><tr><th scope="col" colSpan={2}>路線<span className="ss-rt-key">（實心＝走過）</span></th><th scope="col" className="ssv-num">每件中位</th><th scope="col" className="ssv-num">件</th></tr></thead>
          <tbody>
            {routes.slice(0, 5).map((r) => {
              const went = ROUTE.filter((_, i) => r.stops[i]);
              return (
                <tr key={r.stops.join('')}>
                  <th scope="row"><span className="ss-route" role="img" aria-label={`走過 ${went.length} 站：${went.join('、')}`} title={went.join(' → ')}>
                    {r.stops.map((on, i) => <span key={i} className="ss-rd" data-at={on ? 'done' : 'todo'} />)}
                  </span></th>
                  <td><span className="ssv-bar" aria-hidden="true"><i style={{ inlineSize: r.pct + '%' }} /></span></td>
                  <td className="ssv-num tabular-nums">{money(r.each) ?? '$0'}</td>
                  <td className="ssv-num tabular-nums">{r.n}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="ss-p">近 30 天還沒有任務走到 land。走完第一件之後，這裡按路線比每件花費。</p>}
    </ToolCard>
  );
}

// 手機（640px 以下，SegTabs 顯示的寬度）一次只看一張卡；寫法同 GateDrawer.tsx 的 useNarrow。
const PHONE = '(max-width: 640px)';
function usePhone() {
  const [on, setOn] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const m = window.matchMedia(PHONE);
    const f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return on;
}

export function Sessions(props: PageProps) {
  const { data, load, route } = props;
  const raw = useMemo(() => (data?.sessions ?? []) as unknown as Sess[], [data]);
  // 時鐘落後資料（render 凍住 Date）時用最新動靜當現在；KPI、要你做的事、清單與停了沒收卡（StaleCard 的 now）同一個基準。
  const now = clockOf(raw, props.now);
  const st = useStale({ ...props, now });
  // 剛按清掉、還在復原期的列，清單與 KPI 也當它已結束：banner、KPI、清單、卡片同一刻變。
  const all = useMemo(() => raw.map((s) => (st.act.cleared.has(s.id + '|' + s.root) ? { ...s, state: 'down' } : s)), [raw, st.act.cleared]);
  const accounts = (data?.quota as { accounts?: Account[] } | undefined)?.accounts ?? [];
  const series = (data?.series ?? null) as Series | null;
  const want = (route.query.get('st') ?? '') as Query['st'];
  const [q, setQ] = useState<Query>(() => ({ ...FRESH, st: want }));
  useEffect(() => { if (want) setQ((p) => ({ ...p, st: want, pg: 0 })); }, [want]);
  const set: SetQ = (over) => setQ((p) => ({ ...p, pg: 0, ...over }));
  const [ticked, setTicked] = useState<string[]>([]);
  const [cmpIds, setCmpIds] = useState<string[] | null>(null);
  const phone = usePhone();
  const [pane, setPane] = useState('list');
  const byId = useMemo(() => new Map(all.map((s) => [s.id, s])), [all]);
  const picked = ticked.filter((id) => byId.has(id));
  // Against picked, not byId: a compared id unticked while a poll had dropped it must not come back with it.
  const kept = (cmpIds || []).filter((id) => picked.includes(id));
  const compared = kept.length >= 2 ? kept.map((id) => byId.get(id) as Sess) : null;
  const v = useMemo(() => view(all, q, now), [all, q, now]);
  const k = useMemo(() => kpisOf(all, series, now), [all, series, now]);
  const routes = useMemo(() => routesOf(all, now), [all, now]);
  const focusTo = useRef('');
  useEffect(() => { if (focusTo.current) document.querySelector<HTMLElement>(focusTo.current)?.focus(); focusTo.current = ''; });
  const show = (ids: string[] | null) => { focusTo.current = ids ? '[data-action="compare-back"]' : '[data-action="compare"]'; setCmpIds(ids); };
  const untick = (id: string) => {
    setTicked(picked.filter((x) => x !== id));
    const left = kept.filter((x) => x !== id);
    if (compared) show(left.length >= 2 ? left : null);
  };
  const onTick = (id: string) => (picked.includes(id) ? untick(id) : setTicked(picked.length < 3 ? [...picked, id] : picked));
  const oldest = since(k.oldest ?? NaN) ?? '—';
  const need = k.stale ? [{ text: `${k.stale} 個 session 停了沒收，最久的停了 ${oldest}。清掉後移到「已結束」，紀錄都留著。`, href: hrefOf('sessions') + '?st=stop', action: 'show-stale' }] : [];
  const most = routes[0], least = routes[routes.length - 1];
  // 手機三張卡用分頁切換（mockup-sessions ?frame=phone）；沒有停了沒收時那一頁不列，選著它就回清單。
  const tabs = [{ key: 'list', label: '清單', count: v.list.length }, ...(st.stale.length ? [{ key: 'stale', label: '停了', count: st.stale.length }] : []), { key: 'routes', label: '做法' }];
  const on = tabs.some((t) => t.key === pane) ? pane : 'list';
  const off = (key: string) => phone && on !== key;
  return (
    <div data-block="sessions-page" className="ss-page">
      <h1 className="sr-only">Sessions</h1>
      <div data-block="ss-need"><AskBanner items={need} /></div>
      <div data-block="ss-kpi" className="ss-kpis">
        <KpiTile label="近 7 天" value={int(k.n7) + ' 個 session'} sub={`走到 land ${k.land7} · 在跑 ${k.run}`} spark={k.sparkN} />
        <KpiTile label="停了沒收" value={k.stale + ' 個'} sub={k.stale ? '最久停了 ' + oldest : '沒有要清的'} tone={k.stale ? 'warn' : 'ok'} emphasis={k.stale > 0} />
        <KpiTile label="近 7 天花費" value={k.usd7 === null ? '—' : money(k.usd7) ?? '$0'} sub={'每個 session 中位 ' + (k.med7 === null ? '—' : money(k.med7) ?? '$0')} spark={k.sparkUsd} />
        <KpiTile label="近 30 天每件落地" value={k.each30 === null ? '—' : money(k.each30) ?? '$0'}
          sub={most ? `最貴的做法 ${money(most.each) ?? '$0'} · 最省 ${money(least.each) ?? '$0'}` : '近 30 天還沒有走到 land'} />
      </div>
      <SegTabs tabs={tabs} active={on} onPick={setPane} block="ss-tabs" />
      <div className="ss-grid">
        <div className="ss-pane" data-pane="list" hidden={off('list')}>
        {compared
          ? <ToolCard title={`比較 ${compared.length} 個 session`} block="ss-list" scroll><CmpView list={compared} accounts={accounts} onUntick={untick} onBack={() => show(null)} /></ToolCard>
          : <ListCard all={all} list={v.list} q={q} set={set} picked={picked} onTick={onTick} accounts={accounts} load={load} now={now}
              onCompare={() => show(picked)} onUntickAll={() => { setTicked([]); setCmpIds(null); }} />}
        </div>
        <div className="ss-side">
          <div className="ss-pane" data-pane="stale" hidden={off('stale')}><StaleCard s={st} now={now} /></div>
          <div className="ss-pane" data-pane="routes" hidden={off('routes')}><RoutesCard routes={routes} /></div>
        </div>
      </div>
      {st.act.toast}
    </div>
  );
}
