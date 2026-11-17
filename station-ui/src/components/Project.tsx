// station-ui/src/components/Project.tsx — F6 的專案頁（mockup-F6.html ?view=project|todo：project-head、project-kpis、project-lists、
// project-rail）。`#/p/<pkey>/todo/<id>` 時 TodoPanel 取代右欄；資料與 assets/station/project-page.js 同一份（近 30 天、四週、各站中位）。
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronRight, Pause } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { dayOf } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { Bar, dayBack, fmtUsd, median, msOf, nameOf, r2, rowsOf, sessionsOf, sinceLabel, todoListsOf, type Run } from './Projects';
import { Due, SNAME, STATES, TodoPanel, plain, type TodoEntry } from './TodoPanel';

const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const mins = (t: number) => {
  const n = Math.round(t / 6e4), h = Math.floor(n / 60), m = n % 60;
  return n < 60 ? n + ' 分' : h < 24 ? h + ' 小時' + (m ? ' ' + m + ' 分' : '') : Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小時';
};
const cost = (s: Run) => (s.days ?? []).reduce((n, x) => n + (x && typeof x.usd === 'number' ? x.usd : 0), 0);

/** 到今天為止的四週，用日曆日切；花費照 days 分主／派工，落地照 updated。 */
export function weeksOf(list: Run[], now: number) {
  const W = [0, 1, 2, 3].map((i) => ({ from: dayBack(now, 27 - i * 7), to: dayBack(now, 21 - i * 7), main: 0, agent: 0, land: 0 }));
  const wk = (d: string) => W.find((w) => d >= w.from && d <= w.to);
  for (const s of list) {
    for (const x of s.days ?? []) {
      const u = x && typeof x.usd === 'number' ? x.usd : null, w = u !== null && x.day ? wk(x.day) : undefined;
      if (w && u !== null) { if (x.who === 'main') w.main += u; else w.agent += u; }
    }
    const up = msOf(s.updated);
    const w = s.stage === 'land' && s.state === 'down' && Number.isFinite(up) ? wk(dayOf(up)) : undefined;
    if (w) w.land++;
  }
  return W.map((w) => ({ ...w, main: r2(w.main), agent: r2(w.agent) }));
}

/** 每一站頭尾都有計時的停留：做事與等你各取中位（兩者相加不是停留的中位）。 */
export function stageMedians(list: Run[]) {
  const by: Record<string, { work: number; wait: number }[]> = {};
  for (const s of list) {
    for (const x of s.stages ?? []) {
      if (!x || typeof x.from !== 'number' || typeof x.to !== 'number' || !(x.to > x.from)) continue;
      const wait = Math.min(Math.max(x.waited ?? 0, 0), x.to - x.from);
      (by[x.stage] ??= []).push({ work: x.to - x.from - wait, wait });
    }
  }
  return ROUTE.filter((g) => by[g]).map((g) => ({ g, n: by[g].length, work: median(by[g].map((x) => x.work)) ?? 0, wait: median(by[g].map((x) => x.wait)) ?? 0 }));
}

function TodoRow({ x, pkey, cur }: { x: TodoEntry; pkey: string; cur: boolean }) {
  const inner = (
    <>
      <span className="pp-todo-title" dir="auto">{plain(x.title)}</span>
      {x.id && <code className="pp-todo-id">{x.id}</code>}
      {x.gap && <span className="pp-todo-gap" dir="auto" title={'缺：' + plain(x.gap.gap)}>缺：{plain(x.gap.gap)}</span>}
      <Due entry={x} />
    </>
  );
  if (!x.id) return <div className="pp-todo">{inner}</div>;
  return <a className="pp-todo" href={hrefOf('project', pkey, 'todo', x.id)} data-action="open-todo" data-todo={x.id} aria-current={cur ? 'true' : undefined}>{inner}</a>;
}

function Rail({ list, now }: { list: Run[]; now: number }) {
  const weeks = weeksOf(list, now), stages = stageMedians(list);
  const landed = list.filter((s) => s.stage === 'land' && s.state === 'down').sort((a, b) => msOf(b.updated) - msOf(a.updated)).slice(0, 8);
  const maxW = Math.max(0.01, ...weeks.map((w) => w.main + w.agent)), maxS = Math.max(1, ...stages.map((m) => m.work + m.wait));
  return (
    <aside data-block="project-rail" className="pp-rail" aria-label="這個專案的花費、各站與落地">
      <section data-block="project-trend" aria-labelledby="pp-trend-h">
        <h3 id="pp-trend-h" className="pp-h3">每週花費與落地</h3>
        <p className="pj-key"><i className="pj-key-a" />主 session<i className="pj-key-b" />派工</p>
        <ul className="pp-weeks">{weeks.map((w) => (
          <li key={w.from} className="pp-wk" title={`主 session ${fmtUsd(w.main)} · 派工 ${fmtUsd(w.agent)}`}>
            <span className="tabular-nums text-muted-foreground">{w.from.slice(5)} 起</span><Bar a={w.main} b={w.agent} max={maxW} />
            <span className="tabular-nums">{fmtUsd(r2(w.main + w.agent))}</span><span className={'tabular-nums' + (w.land ? '' : ' pj-zero')}>落地 {w.land}</span>
          </li>
        ))}</ul>
      </section>
      <section data-block="project-stages" aria-labelledby="pp-stages-h">
        <h3 id="pp-stages-h" className="pp-h3">各站 <span className="text-muted-foreground">做事與等你的中位</span></h3>
        {stages.length ? (
          <ul className="pp-stages">{stages.map((m) => (
            <li key={m.g} className="pp-sg">
              <span className="pj-stage">{m.g}</span><span className="text-muted-foreground"><span className="tabular-nums">{m.n}</span> 筆經過</span>
              <Bar a={m.work} b={m.wait} max={maxS} /><span className="pp-sg-v tabular-nums">{mins(m.work)} · 等 {mins(m.wait)}</span>
            </li>
          ))}</ul>
        ) : <p className="text-sm text-muted-foreground">這個專案還沒有哪一站頭尾都有計時。</p>}
      </section>
      <section data-block="project-landed" aria-labelledby="pp-landed-h">
        <h3 id="pp-landed-h" className="pp-h3">最近落地</h3>
        {landed.length ? (
          <ul className="pp-landed">{landed.map((s) => (
            <li key={s.id}><a className="pp-land" href={hrefOf('session', s.id)}><span dir="auto">{s.task || s.id}</span>
              <span className="tabular-nums text-muted-foreground">{dayOf(msOf(s.updated)).slice(5)} · {fmtUsd(r2(cost(s)))}</span></a></li>
          ))}</ul>
        ) : <p className="text-sm text-muted-foreground">還沒有任務走到 land。</p>}
      </section>
    </aside>
  );
}

export function Project({ data, load, now, route, go }: PageProps) {
  const pkey = route.parts[0] ?? '';
  const todoId = route.parts[1] === 'todo' ? route.parts[2] ?? null : null;
  const list = useMemo(() => sessionsOf(data).filter((s) => s.pkey === pkey), [data, pkey]);
  const lists = useMemo(() => todoListsOf(data).filter((t) => t.pkey === pkey), [data, pkey]);
  const open = useMemo(() => lists.flatMap((t) => t.open ?? []), [lists]);
  const row = useMemo(() => rowsOf(data, 30, now).find((r) => r.pkey === pkey), [data, now, pkey]);
  const [pick, setPick] = useState<{ tab: string; at: string | null } | null>(null);
  const closeHref = hrefOf('project', pkey);
  useEffect(() => {
    if (!todoId) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) go(closeHref); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [todoId, closeHref, go]);
  const toList = route.parts[1] === 'todo' && !todoId;
  useEffect(() => { if (toList) document.getElementById('pp-todo-h')?.scrollIntoView({ block: 'start' }); }, [toList]);

  if (!load.hasData) return <div data-block="project-page" className="pp-page"><BlockState load={load} empty={false} emptyText="">{null}</BlockState></div>;
  if (!list.length && !lists.length) {
    return (
      <div data-block="project-page" className="pp-page">
        <section data-block="project-head" data-state="empty" className="pp-head">
          <p className="text-2xl font-semibold">找不到這個專案</p>
          <p className="text-sm text-muted-foreground">沒有 session 也沒有 TODO 清單屬於 <code className="pp-code">{pkey}</code>：資料夾可能搬走或改名了。回專案清單用名稱找。</p>
          <a className="pp-link" href={hrefOf('projects')}>回專案清單</a>
        </section>
      </div>
    );
  }

  const by: Record<string, TodoEntry[]> = Object.fromEntries(STATES.map((s) => [s, open.filter((x) => x.state === s)]));
  const cur = todoId ? open.find((x) => x.id === todoId) ?? null : null;
  const shown = pick && pick.at === todoId && by[pick.tab] ? pick.tab : cur && by[cur.state] ? cur.state : STATES.find((s) => by[s].length) ?? 'ready';
  const pickTab = (s: string) => setPick({ tab: s, at: todoId });
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? STATES.length - 1 : null;
    if (j === null) return;
    e.preventDefault();
    const s = STATES[(j + STATES.length) % STATES.length];
    pickTab(s);
    document.getElementById('tdtab-' + s)?.focus();
  };
  const ids = cur && by[cur.state] ? by[cur.state].map((x) => x.id).filter((x): x is string => Boolean(x)) : [];
  const at = cur?.id ? ids.indexOf(cur.id) : -1;
  const step = (dir: -1 | 1) => { const next = ids[at + dir]; if (next) go(hrefOf('project', pkey, 'todo', next)); };
  const folder = lists.find((t) => cur && t.open.includes(cur))?.folder ?? lists[0]?.folder ?? null;
  const name = nameOf(pkey), gate = row?.gate ?? null, run = row?.run ?? null;
  const fig = (k: string, label: string, v: ReactNode) => <div data-kp={k}><dt>{label}</dt><dd className="tabular-nums">{v}</dd></div>;
  const now1 = gate ?? run;

  return (
    <div data-block="project-page" className="pp-page" data-view={todoId ? 'todo' : 'project'}>
      <section data-block="project-head" className="pp-head" aria-labelledby="pp-h">
        <nav aria-label="位置" className="pp-crumbs"><a href={hrefOf('projects')}>專案</a><ChevronRight aria-hidden="true" /><span aria-current="page" dir="auto">{name}</span></nav>
        <h1 id="pp-h" className="text-2xl font-semibold" dir="auto">{name}</h1>
        <p className="pp-meta"><code className="pp-code" dir="auto">{pkey}</code><span><span className="tabular-nums">{list.length}</span> 個 session</span><span>最後動靜 {sinceLabel(row?.last ?? 0, now) ?? <Missing />}</span></p>
        <p className="pp-now-row">
          <span className="pp-now-l">現在</span>
          {now1 ? <a className="pp-now" href={hrefOf('session', now1.id)}>{gate ? <span className="pj-badge"><Pause aria-hidden="true" />等你回答</span> : <span className="pj-run">在跑</span>}
            <span className="pj-stage">{now1.stage}</span><span dir="auto">{now1.task}</span></a> : <span className="text-muted-foreground">現在沒有 session 在跑</span>}
        </p>
        <dl data-block="project-kpis" className="pp-figs" aria-label="近 30 天">
          {fig('usd', '近 30 天花費', fmtUsd(row?.usd ?? 0))}
          {fig('landed', '落地', row?.landed ?? 0)}
          {fig('cpl', '每筆落地', row && row.cpl !== null ? fmtUsd(row.cpl) : <Missing />)}
          {fig('dtl', '落地天數（中位）', row && row.dtl !== null ? Math.round(row.dtl * 10) / 10 + ' 天' : <Missing />)}
          {fig('todo', '開著的 TODO', open.length)}
          {fig('overdue', '到期', open.filter((x) => x.due).length)}
        </dl>
      </section>
      <div data-block="project-body" className="pp-grid">
        <section data-block="project-lists" className="pp-lists" aria-labelledby="pp-todo-h">
          <header className="pp-lists-head">
            <h2 id="pp-todo-h" className="text-lg font-semibold">TODO</h2>
            <span className="text-muted-foreground"><span className="tabular-nums">{open.length}</span> 條開著 · <span className="tabular-nums">{open.filter((x) => x.due).length}</span> 條到期</span>
          </header>
          <BlockState load={load} empty={open.length === 0} emptyText="這個專案沒有 TODO 條目。在專案裡用 node scripts/todo.js new 記第一條，這裡就會分 Ready、待決定、Blocked、Watch 列出。">
            <div role="tablist" aria-label="TODO 狀態" className="pp-tablist">
              {STATES.map((s, i) => {
                const d = by[s].filter((x) => x.due).length;
                return (
                  <button key={s} type="button" role="tab" id={'tdtab-' + s} aria-controls="tdpanel" aria-selected={s === shown} tabIndex={s === shown ? 0 : -1}
                    data-td-tab={s} className="pp-tab" onClick={() => pickTab(s)} onKeyDown={(e) => onTabKey(e, i)}>
                    {SNAME[s]} <span className="pp-tab-n tabular-nums">{by[s].length}</span>{d ? <span className="pp-tab-due">{d} 到期</span> : null}
                  </button>
                );
              })}
            </div>
            <div role="tabpanel" id="tdpanel" aria-labelledby={'tdtab-' + shown}>
              {by[shown].length ? (
                <ul className="pp-todos">{by[shown].map((x, i) => <li key={x.id ?? i}><TodoRow x={x} pkey={pkey} cur={Boolean(x.id) && x.id === todoId} /></li>)}</ul>
              ) : <p className="text-sm text-muted-foreground">這個狀態沒有條目。其他狀態的條目在上面的分頁。</p>}
            </div>
          </BlockState>
        </section>
        {todoId
          ? <TodoPanel id={todoId} entry={cur} folder={folder} closeHref={closeHref} index={at + 1} count={ids.length} onStep={step} />
          : <Rail list={list} now={now} />}
      </div>
    </div>
  );
}
