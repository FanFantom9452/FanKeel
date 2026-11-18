// station-ui/src/components/Projects.tsx — F5 的專案頁（mockup-projects.html）：要你做的事（proj-ask）、四塊 KPI（proj-kpi），
// 左邊專案表（proj-list，最急的在上面），右邊選中專案的關卡（proj-gates）與 TODO（proj-todos）；#/projects/<pkey>/todo 時右欄換成
// Project.tsx 的全部 TODO。純函式也放這裡；Project.tsx 不 import 這個檔，免得成環。
import { useEffect, useMemo, useState } from 'react';
import { Clock, Hourglass, Pause } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { Button } from '@/components/ui/button';
import { dayOf } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { ProjectTodos } from './Project';
import { ageOf, plain, todoOrder, todoTone, type TodoEntry } from './TodoPanel';
import './Projects.css';

export type Run = {
  id: string; pkey: string; task?: string | null; stage?: string | null; state?: string; started?: string | null;
  updated?: string | number | null; gateAt?: number | null; days?: { day: string | null; usd: number | null; who?: string }[] | null;
  stages?: { stage: string; from: number; to: number; waited?: number | null }[] | null;
};
export type TodoList = { pkey: string; mode: string; folder: string | null; open: TodoEntry[] };
/** H2 的 projects[].gates 一筆，對回 session 的專案與任務名。 */
export type GateItem = { session: string; stage: string; waitMs: number; pkey: string; task: string | null };
export type ProjectRow = {
  pkey: string; name: string; usd: number; landed: number; toLand: number[]; cpl: number | null; dtl: number | null;
  blockedOldest: number | null; overdue: number; todo: number; gates: GateItem[]; run: Run | null; runs: number; last: number;
};

const DAY = 864e5;
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
export const msOf = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
export const r2 = (n: number) => Math.round(n * 100) / 100;
export function median(xs: number[]): number | null {
  const s = [...xs].sort((a, b) => a - b), h = s.length >> 1;
  return !s.length ? null : s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}
const lastOf = (s: Run) => Math.max(msOf(s.updated) || 0, msOf(s.started) || 0);
const dayStart = (now: number) => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** now 往回 n 天的本地日期；用日曆日算，跨日光節約也不錯位。 */
export const dayBack = (now: number, n: number) => { const d = new Date(now); return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12).getTime()); };
export const fmtUsd = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const nameOf = (pkey: string) => { const p = pkey.split('\\').join('/').split('/').filter(Boolean); return p.length > 1 ? p[p.length - 1] : pkey; };
/** 路徑太長時從中間截：頭 12 個字與尾巴都留著，全文放 title。 */
export const mid = (s: string, n = 30) => { const a = Array.from(s); return a.length <= n ? s : a.slice(0, 12).join('') + '…' + a.slice(a.length - (n - 13)).join(''); };
export function sinceLabel(t: number, now: number): string | null {
  if (!t) return null;
  const m = Math.max(0, Math.round((now - t) / 6e4));
  return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : m < 10080 ? Math.floor(m / 1440) + ' 天前' : dayOf(t).slice(5);
}
/** 等了多久：分、小時、天。 */
export const waitOf = (t: number) => {
  const n = Math.round(t / 6e4), h = Math.floor(n / 60), m = n % 60;
  return n < 1 ? '剛剛' : n < 60 ? n + ' 分' : h < 24 ? h + ' 小時' + (m ? ' ' + m + ' 分' : '') : Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小時';
};
export const sessionsOf = (data: StationData | null): Run[] => (data?.sessions ?? []) as unknown as Run[];
/** 每個 registry 的 todos 攤平；同一個 pkey 只取第一份。 */
export function todoListsOf(data: StationData | null): TodoList[] {
  const out: TodoList[] = [], seen = new Set<string>();
  const raw = data?.projects;
  const ps = Array.isArray(raw) ? (raw as { todos?: TodoList[] }[]) : [];
  for (const p of ps) for (const t of p.todos ?? []) if (t && !seen.has(t.pkey)) { seen.add(t.pkey); out.push(t); }
  return out;
}
/** 每個 registry 列的 gates 攤平；session 對不到的丟掉（它已不在清單），等最久的在前。 */
export function gatesOf(data: StationData | null): GateItem[] {
  const by = new Map(sessionsOf(data).map((s) => [s.id, s]));
  const raw = data?.projects;
  const ps = Array.isArray(raw) ? (raw as { gates?: { session: string; stage: string; waitMs: number }[] }[]) : [];
  const out: GateItem[] = [], seen = new Set<string>();
  for (const p of ps) for (const g of p.gates ?? []) {
    const s = by.get(g.session);
    if (!s?.pkey || seen.has(g.session)) continue;
    seen.add(g.session);
    out.push({ session: g.session, stage: g.stage, waitMs: g.waitMs, pkey: s.pkey, task: s.task ?? null });
  }
  return out.sort((a, b) => b.waitMs - a.waitMs);
}

export function rowsOf(data: StationData | null, days: number, now: number): ProjectRow[] {
  const fromDay = dayBack(now, days - 1), from = dayStart(now) - (days - 1) * DAY;
  const by = new Map<string, ProjectRow>();
  const at = (pkey: string) => by.get(pkey) ?? by.set(pkey, { pkey, name: nameOf(pkey), usd: 0, landed: 0, toLand: [], cpl: null, dtl: null,
    blockedOldest: null, overdue: 0, todo: 0, gates: [], run: null, runs: 0, last: 0 }).get(pkey)!;
  for (const s of sessionsOf(data)) {
    if (!s.pkey) continue;
    const r = at(s.pkey);
    for (const x of s.days ?? []) if (x && typeof x.usd === 'number' && x.day && x.day >= fromDay) r.usd += x.usd;
    const up = msOf(s.updated), st = msOf(s.started);
    if (s.stage === 'land' && s.state === 'down' && up >= from && up <= now) { r.landed++; if (Number.isFinite(st) && up >= st) r.toLand.push((up - st) / DAY); }
    if (s.state === 'live') { r.runs++; if (!r.run || lastOf(s) > lastOf(r.run)) r.run = s; }
    r.last = Math.max(r.last, lastOf(s));
  }
  for (const g of gatesOf(data)) at(g.pkey).gates.push(g);
  for (const t of todoListsOf(data)) {
    const r = at(t.pkey);
    for (const x of t.open ?? []) {
      r.todo++;
      if (x.due) r.overdue++;
      const age = x.state === 'blocked' ? ageOf(x.stamp, now) : null;
      if (age !== null && (r.blockedOldest === null || age > r.blockedOldest)) r.blockedOldest = age;
    }
  }
  return [...by.values()].map((r) => ({ ...r, usd: r2(r.usd), cpl: r.landed ? r2(r.usd / r.landed) : null, dtl: median(r.toLand) }));
}

/** 最急的在上面：關卡數 → 到期數 → 最久 Blocked → 花費（mockup-projects.html sorted）。 */
export const byNeed = (a: ProjectRow, b: ProjectRow) =>
  b.gates.length - a.gates.length || b.overdue - a.overdue || (b.blockedOldest ?? -1) - (a.blockedOldest ?? -1) || b.usd - a.usd;

/** 每一站頭尾都有計時的停留：做事與等你各取中位。 */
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

export type Kpis = {
  gates: number; gateOldest: number | null; gateProj: number; overdue: number; dueProj: number; blockedOldest: number | null;
  landed: number; usd: number; cpl: number | null; dtl: number | null; sparkLand: number[]; sparkCpl: number[];
};
/** 四塊 KPI：關卡與到期跨專案加總；走勢線讀 H2 的 series（近 14 天），每件花費是當天花費除以當天落地。 */
export function kpisOf(rows: ProjectRow[], data: StationData | null): Kpis {
  const gates = rows.flatMap((r) => r.gates), landed = rows.reduce((n, r) => n + r.landed, 0), usd = r2(rows.reduce((n, r) => n + r.usd, 0));
  const s = (data?.series ?? null) as { landed?: number[]; usd?: number[] } | null;
  const sl = s?.landed ?? [], su = s?.usd ?? [];
  return {
    gates: gates.length, gateOldest: gates.length ? Math.max(...gates.map((g) => g.waitMs)) : null, gateProj: rows.filter((r) => r.gates.length).length,
    overdue: rows.reduce((n, r) => n + r.overdue, 0), dueProj: rows.filter((r) => r.overdue).length,
    blockedOldest: rows.reduce<number | null>((m, r) => (r.blockedOldest === null ? m : Math.max(m ?? 0, r.blockedOldest)), null),
    landed, usd, cpl: landed ? r2(usd / landed) : null, dtl: median(rows.flatMap((r) => r.toLand)),
    sparkLand: sl, sparkCpl: sl.map((n, i) => (n ? r2((su[i] ?? 0) / n) : 0)),
  };
}

const PERIODS = [7, 30, 90];
const PHONE = '(max-width: 640px)';
/** 640px 以下一次只畫一張卡（mockup ?frame=phone 的 proj-tabs）；寬螢幕三張都在，SegTabs 自己藏起來。 */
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

function Need({ r }: { r: ProjectRow }) {
  const c = [];
  if (r.gates.length) c.push(<span key="g" className="pj-chip" data-tone="wait">{r.gates.length} 個關卡</span>);
  if (r.overdue) c.push(<span key="d" className="pj-chip" data-tone="stop">{r.overdue} 條到期</span>);
  if (r.blockedOldest !== null) c.push(<span key="b" className="pj-chip">Blocked {r.blockedOldest ? r.blockedOldest + ' 天' : '今天起'}</span>);
  return c.length ? <span className="pj-need">{c}</span> : <span className="pj-zero">沒有</span>;
}

function ListRow({ r, on }: { r: ProjectRow; on: boolean }) {
  const Icon = r.gates.length ? Pause : r.overdue ? Clock : r.blockedOldest !== null ? Hourglass : null;
  const why = r.gates.length ? '有關卡等你：' : r.overdue ? '有 TODO 到期：' : r.blockedOldest !== null ? '有 Blocked 的 TODO：' : '沒有要你處理的：';
  return (
    <tr data-pkey={r.pkey} data-need={r.gates.length ? 'wait' : r.overdue ? 'stop' : undefined} aria-current={on ? 'true' : undefined}>
      <th scope="row" className="pj-c-name">
        <a className="pj-open" href={hrefOf('projects', r.pkey)} data-action="open-project" aria-current={on ? 'true' : undefined}>
          <span className="pj-ic" aria-hidden="true">{Icon && <Icon />}</span><span className="sr-only">{why}</span>
          <span className="pj-name" dir="auto">{r.name}</span>
          <code className="pj-path" dir="ltr" title={r.pkey}>{mid(r.pkey)}</code>
        </a>
      </th>
      <td data-label="要你處理"><Need r={r} /></td>
      <td className="pj-num" data-label="落地">{r.landed ? r.landed : <span className="pj-zero">0</span>}</td>
      <td className="pj-num" data-label="落地天數">{r.dtl === null ? <Missing /> : Math.round(r.dtl * 10) / 10 + ' 天'}</td>
      <td className="pj-num" data-label="每件">{r.cpl === null ? <Missing /> : fmtUsd(r.cpl)}</td>
    </tr>
  );
}

function Detail({ r, data, now, openGate, pane }: { r: ProjectRow; data: StationData | null; now: number; openGate(id: string): void; pane: string | null }) {
  const med = Object.fromEntries(stageMedians(sessionsOf(data).filter((s) => s.pkey === r.pkey)).map((m) => [m.g, m.wait]));
  const todos = todoListsOf(data).filter((t) => t.pkey === r.pkey).flatMap((t) => t.open ?? []).sort(todoOrder);
  return (
    <div data-block="proj-detail" className="pj-detail" aria-live="polite" aria-label={r.name + ' 的關卡與 TODO'} hidden={pane === 'list'}>
      <p className="pj-dh">
        <span className="pj-dn" dir="auto">{r.name}</span><code className="pj-path" dir="ltr">{r.pkey}</code>
        <span>花費 <span className="tabular-nums">{fmtUsd(r.usd)}</span></span><span>最後動靜 {sinceLabel(r.last, now) ?? <Missing />}</span>
      </p>
      <div data-pane="gates" hidden={pane !== null && pane !== 'gates'}><ToolCard title="關卡" block="proj-gates" count={r.gates.length} more={hrefOf('now')} scroll>
        {r.gates.length ? (
          <ul className="pj-rows" aria-label="這個專案等你回答的關卡，等最久的在上面">{r.gates.slice(0, 5).map((g, i) => {
            const task = g.task || '未命名的任務';
            return (
              <li key={g.session} className="pj-row" data-need="wait">
                <Pause className="pj-ic" aria-hidden="true" />
                <span className="pj-main"><span className="pj-t" dir="auto">{task}</span>
                  <span className="pj-meta"><span className="pj-stage">{g.stage}</span><span>{med[g.stage] !== undefined ? '這站中位等 ' + waitOf(med[g.stage]) : '這站還沒有中位'}</span></span></span>
                <span className="pj-v"><span className="sr-only">等了 </span>{waitOf(g.waitMs)}</span>
                <Button size="sm" variant={i === 0 ? 'default' : 'outline'} data-action="answer" onClick={() => openGate(g.session)}>回答<span className="sr-only">「{task}」</span></Button>
              </li>
            );
          })}</ul>
        ) : (
          <p className="pj-empty">沒有在等你的關卡。{r.run ? <a href={hrefOf('session', r.run.id)}>{r.runs} 個 session 在跑</a> : '現在沒有 session 在跑。'}</p>
        )}
      </ToolCard></div>
      <div data-pane="todos" hidden={pane !== null && pane !== 'todos'}><ToolCard title="TODO" block="proj-todos" count={r.todo} more={hrefOf('projects', r.pkey, 'todo')} scroll>
        {todos.length ? (
          <ul className="pj-rows" aria-label="這個專案開著的 TODO：到期的在前，再來是 Blocked、待決定、Ready、Watch">{todos.slice(0, 5).map((x, i) => {
            const t = todoTone(x, now);
            return (
              <li key={x.id ?? i} className="pj-row pj-row-todo" data-need={t.tone || undefined}>
                {x.id ? <a className="pj-t" href={hrefOf('projects', r.pkey, 'todo', x.id)} data-action="open-todo" dir="auto">{plain(x.title)}</a> : <span className="pj-t" dir="auto">{plain(x.title)}</span>}
                {x.id && <code className="pj-id" title={x.id}>{x.id}</code>}
                <span className="pj-v">{t.text}</span>
              </li>
            );
          })}</ul>
        ) : (
          <p className="pj-empty">這個專案沒有開著的 TODO。在專案裡用 node scripts/todo.js new 記一條，就會排在這裡。</p>
        )}
      </ToolCard></div>
    </div>
  );
}

export function Projects({ data, load, now, route, go, openGate }: PageProps) {
  const [days, setDays] = useState(30);
  const rows = useMemo(() => rowsOf(data, days, now).sort(byNeed), [data, days, now]);
  const pick = route.parts[0] ?? null;
  const sel = pick ? rows.find((r) => r.pkey === pick) ?? null : rows[0] ?? null;
  const todoId = route.parts[1] === 'todo' ? route.parts[2] ?? null : null;
  const k = kpisOf(rows, data);
  const ask = rows.filter((r) => r.gates.length || r.overdue);
  const items = ask.slice(0, 3).map((r) => ({
    text: r.name + '：' + [r.gates.length ? r.gates.length + ' 個關卡' : '', r.overdue ? r.overdue + ' 條到期' : ''].filter(Boolean).join(' · '),
    href: hrefOf('projects', r.pkey), action: 'open-project',
  }));
  if (ask.length > 3) items.push({ text: '另 ' + (ask.length - 3) + ' 個專案在表上', href: hrefOf('projects'), action: 'open-project' });
  const dtl = k.dtl === null ? '—' : Math.round(k.dtl * 10) / 10 + ' 天';
  // 手機分頁：沒選專案是專案表；選了專案切到它的關卡，沒有關卡就切到 TODO（mockup 的 openProject）。
  const phone = usePhone();
  const [tab, setTab] = useState<string | null>(null);
  useEffect(() => { setTab(null); }, [pick, route.parts[1]]);
  const auto = !pick ? 'list' : route.parts[1] === 'todo' || !sel?.gates.length ? 'todos' : 'gates';
  const pane = phone ? tab ?? auto : null;
  const off = (key: string) => pane !== null && pane !== key;

  return (
    <div data-block="projects-page" className="pj-page">
      <h1 className="sr-only">專案</h1>
      <div data-block="proj-ask"><AskBanner items={items} empty="沒有要你處理的：沒有關卡在等你，也沒有到期的 TODO。" /></div>
      <div data-block="proj-kpi" className="pj-kpis" aria-label="專案的四個數字：等你的關卡、到期的 TODO、落地件數、每件花費">
        <KpiTile label="等你的關卡" value={k.gates + ' 個'} tone={k.gates ? 'warn' : undefined} emphasis={k.gates > 0}
          sub={k.gates ? '最久 ' + waitOf(k.gateOldest ?? 0) + ' · 在 ' + k.gateProj + ' 個專案' : '沒有關卡在等你'} />
        <KpiTile label="到期的 TODO" value={k.overdue + ' 條'} tone={k.overdue ? 'bad' : undefined}
          sub={(k.overdue ? '在 ' + k.dueProj + ' 個專案' : '沒有到期的 TODO') + (k.blockedOldest !== null ? ' · Blocked 最久 ' + k.blockedOldest + ' 天' : '')} />
        <KpiTile label={'落地 近 ' + days + ' 天'} value={k.landed + ' 件'} sub={'開始到落地中位 ' + dtl + ' · 線：近 14 天'} spark={k.sparkLand} />
        <KpiTile label={'每件花費 近 ' + days + ' 天'} value={k.cpl === null ? '—' : fmtUsd(k.cpl)} sub={'共 ' + fmtUsd(k.usd) + ' · 線：近 14 天'} spark={k.sparkCpl} />
      </div>
      <SegTabs block="proj-tabs" active={pane ?? auto} onPick={setTab}
        tabs={[{ key: 'list', label: '專案', count: rows.length }, { key: 'gates', label: '關卡', count: sel?.gates.length ?? 0 }, { key: 'todos', label: 'TODO', count: sel?.todo ?? 0 }]} />
      <div data-block="proj-body" className="pj-md">
        <div data-pane="list" hidden={off('list')}><ToolCard title="專案" block="proj-list" count={rows.length} scroll>
          <div className="pj-tools">
            <span className="pj-period" role="group" aria-label="區間：落地、每件與花費都用這段天數">
              {PERIODS.map((n) => <button key={n} type="button" data-action="period" data-pj-p={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} 天</button>)}
            </span>
            <span className="tabular-nums text-muted-foreground">{dayBack(now, days - 1).slice(5)} – {dayOf(now).slice(5)}</span>
          </div>
          {days > 30 && <p className="pj-note" data-note90>花費只記得近 30 天左右：更早的算不到花費，落地照算。</p>}
          <BlockState load={load} empty={rows.length === 0} emptyText="還沒有專案有 session 或 TODO。在任一個專案資料夾開 Claude Code 跑 /fankeel，那個專案就會出現在這裡。">
            <table className="pj-table">
              <caption className="sr-only">每個專案要你處理的事（關卡、到期、Blocked）與近 {days} 天的落地、落地天數（開始到落地的中位）與每件花費；最急的排在最上面，點專案名在右欄看它的關卡與 TODO</caption>
              <thead><tr><th scope="col">專案</th><th scope="col">要你處理</th><th scope="col" className="pj-num">落地</th><th scope="col" className="pj-num">落地天數</th><th scope="col" className="pj-num">每件</th></tr></thead>
              <tbody>{rows.map((r) => <ListRow key={r.pkey} r={r} on={r.pkey === sel?.pkey} />)}</tbody>
            </table>
          </BlockState>
        </ToolCard></div>
        {pick && !sel ? (
          <section data-block="proj-detail" data-state="empty" className="pj-detail" hidden={pane === 'list'}>
            <p className="pj-dn">找不到這個專案</p>
            <p className="pj-empty">沒有 session 也沒有 TODO 清單屬於 <code className="pj-path" dir="ltr">{pick}</code>：資料夾可能搬走或改名了。在左邊的專案表挑一個。</p>
          </section>
        ) : sel && route.parts[1] === 'todo' ? (
          <div data-pane="todos" hidden={off('todos')}><ProjectTodos pkey={sel.pkey} lists={todoListsOf(data).filter((t) => t.pkey === sel.pkey)} todoId={todoId} go={go} /></div>
        ) : sel ? (
          <Detail r={sel} data={data} now={now} openGate={openGate} pane={pane} />
        ) : null}
      </div>
    </div>
  );
}
