// station-ui/src/components/Projects.tsx — F6 的專案清單（mockup-F6.html ?view=projects：projects-tabs、period、projects-table），
// 以及專案頁也用的純函式：rowsOf 是 assets/station/projects-page.js rowsOf 的同一條，一個專案一列，區間 7／30／90 天。
import { useMemo, useState, type CSSProperties } from 'react';
import { CircleAlert, Clock, Pause } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { dayOf } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import type { TodoEntry } from './TodoPanel';
import './Projects.css';

export type Run = {
  id: string; pkey: string; task?: string | null; stage?: string | null; state?: string; started?: string | null;
  updated?: string | number | null; gateAt?: number | null; days?: { day: string | null; usd: number | null; who?: string }[] | null;
  stages?: { stage: string; from: number; to: number; waited?: number | null }[] | null;
};
export type TodoList = { pkey: string; mode: string; folder: string | null; open: TodoEntry[] };
export type ProjectRow = {
  pkey: string; name: string; usd: number; main: number; agent: number; landed: number; toLand: number[];
  cpl: number | null; dtl: number | null; blockedOldest: number | null; overdue: number; todo: number;
  gate: Run | null; run: Run | null; last: number; attention: boolean;
};

const DAY = 864e5;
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
export function sinceLabel(t: number, now: number): string | null {
  if (!t) return null;
  const m = Math.max(0, Math.round((now - t) / 6e4));
  return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : m < 10080 ? Math.floor(m / 1440) + ' 天前' : dayOf(t).slice(5);
}
export const sessionsOf = (data: StationData | null): Run[] => (data?.sessions ?? []) as unknown as Run[];
/** 每個 registry 的 todos 攤平；同一個 pkey 只取第一份，兩頁算的數一樣。 */
export function todoListsOf(data: StationData | null): TodoList[] {
  const out: TodoList[] = [], seen = new Set<string>();
  const raw = data?.projects;
  const ps = Array.isArray(raw) ? (raw as { todos?: TodoList[] }[]) : [];
  for (const p of ps) for (const t of p.todos ?? []) if (t && !seen.has(t.pkey)) { seen.add(t.pkey); out.push(t); }
  return out;
}

export function rowsOf(data: StationData | null, days: number, now: number): ProjectRow[] {
  const fromDay = dayBack(now, days - 1), from = dayStart(now) - (days - 1) * DAY;
  const by = new Map<string, ProjectRow>();
  const at = (pkey: string) => by.get(pkey) ?? by.set(pkey, { pkey, name: nameOf(pkey), usd: 0, main: 0, agent: 0, landed: 0, toLand: [], cpl: null, dtl: null,
    blockedOldest: null, overdue: 0, todo: 0, gate: null, run: null, last: 0, attention: false }).get(pkey)!;
  for (const s of sessionsOf(data)) {
    if (!s.pkey) continue;
    const r = at(s.pkey);
    for (const x of s.days ?? []) {
      if (!x || typeof x.usd !== 'number' || !x.day || x.day < fromDay) continue;
      r.usd += x.usd;
      if (x.who === 'main') r.main += x.usd; else r.agent += x.usd;
    }
    const up = msOf(s.updated), st = msOf(s.started);
    if (s.stage === 'land' && s.state === 'down' && up >= from && up <= now) { r.landed++; if (Number.isFinite(st) && up >= st) r.toLand.push((up - st) / DAY); }
    if (s.gateAt && s.state !== 'down' && !r.gate) r.gate = s;
    if (s.state === 'live' && (!r.run || lastOf(s) > lastOf(r.run))) r.run = s;
    r.last = Math.max(r.last, lastOf(s));
  }
  for (const t of todoListsOf(data)) {
    const r = at(t.pkey);
    for (const x of t.open ?? []) {
      r.todo++;
      if (x.due) r.overdue++;
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(x.stamp ?? ''));
      if (x.state !== 'blocked' || !m) continue;
      const age = Math.round((dayStart(now) - new Date(+m[1], +m[2] - 1, +m[3]).getTime()) / DAY);
      if (r.blockedOldest === null || age > r.blockedOldest) r.blockedOldest = age;
    }
  }
  return [...by.values()].map((r) => ({
    ...r, usd: r2(r.usd), main: r2(r.main), agent: r2(r.agent), cpl: r.landed ? r2(r.usd / r.landed) : null,
    dtl: median(r.toLand), attention: Boolean(r.gate || r.run || r.overdue > 0),
  }));
}

/** 兩段長條（主 session／派工、做事／等你），同一欄共用 max 這個刻度。 */
export function Bar({ a, b, max, className = '' }: { a: number; b: number; max: number; className?: string }) {
  const pa = max > 0 ? a / max : 0, pb = max > 0 ? b / max : 0;
  return (
    <span className={'pj-bar ' + className} aria-hidden="true">
      <i className="pj-seg-a" style={{ '--w': pa.toFixed(4) } as CSSProperties} />
      <i className="pj-seg-b" style={{ '--w': pb.toFixed(4), '--x': pa.toFixed(4) } as CSSProperties} />
    </span>
  );
}

const PERIODS = [7, 30, 90];
const byUsd = (a: ProjectRow, b: ProjectRow) => b.usd - a.usd || b.last - a.last;
const n0 = (v: number) => <span className={v ? '' : 'pj-zero'}>{v.toLocaleString('en-US')}</span>;

function Status({ r }: { r: ProjectRow }) {
  if (r.gate) return <a className="pj-l2" href={hrefOf('session', r.gate.id)}><span className="pj-badge"><Pause aria-hidden="true" />等你回答</span><span className="pj-l2-t" dir="auto" title={r.gate.task ?? ''}>{r.gate.task}</span></a>;
  if (r.run) return <a className="pj-l2" href={hrefOf('session', r.run.id)}><span className="pj-run">在跑</span><span className="pj-stage">{r.run.stage}</span><span className="pj-l2-t" dir="auto" title={r.run.task ?? ''}>{r.run.task}</span></a>;
  if (r.overdue) return <a className="pj-l2 pj-due" href={hrefOf('project', r.pkey, 'todo')}><Clock aria-hidden="true" /><span>{r.overdue} 條 Blocked 到期</span></a>;
  return null;
}

function Row({ r, max, now }: { r: ProjectRow; max: number; now: number }) {
  return (
    <tr data-pkey={r.pkey}>
      <th scope="row" className="pj-c-name">
        <span className="pj-name-col">
          <a className="pj-name" href={hrefOf('project', r.pkey)} dir="auto">{r.name}</a>
          <span className="pj-path" dir="auto" title={r.pkey}>{r.pkey}</span>
          <Status r={r} />
        </span>
      </th>
      <td data-label="花費"><span className="pj-usd" title={`主 session ${fmtUsd(r.main)} · 派工 ${fmtUsd(r.agent)}`}><Bar a={r.main} b={r.agent} max={max} /><span className={'tabular-nums' + (r.usd ? '' : ' pj-zero')}>{fmtUsd(r.usd)}</span></span></td>
      <td className="pj-num" data-label="落地">{n0(r.landed)}</td>
      <td className="pj-num" data-label="每筆落地">{r.cpl === null ? <Missing /> : fmtUsd(r.cpl)}</td>
      <td className="pj-num" data-label="落地天數">{r.dtl === null ? <Missing /> : Math.round(r.dtl * 10) / 10 + ' 天'}</td>
      <td className="pj-num" data-label="最久 Blocked">{r.blockedOldest === null ? <Missing /> : r.blockedOldest + ' 天'}</td>
      <td className="pj-num" data-label="到期">{r.overdue ? <b className="pj-due-n">{r.overdue}</b> : n0(0)}</td>
      <td className="pj-num" data-label="開著的 TODO">
        {r.todo ? <a className="pj-todo-link" href={hrefOf('project', r.pkey, 'todo')} data-action="open-todo" aria-label={`開 ${r.name} 的 ${r.todo} 條 TODO`}>{r.todo.toLocaleString('en-US')}</a> : n0(0)}
      </td>
      <td className="pj-num pj-last" data-label="最後動靜">{sinceLabel(r.last, now) ?? <Missing />}</td>
    </tr>
  );
}

const HEADS = ['落地', '每筆落地', '落地天數', '最久 Blocked', '到期', '開著的 TODO', '最後動靜'];

export function Projects({ data, load, now }: PageProps) {
  const [days, setDays] = useState(30);
  const rows = useMemo(() => rowsOf(data, days, now), [data, days, now]);
  const att = rows.filter((r) => r.attention).sort(byUsd), other = rows.filter((r) => !r.attention).sort(byUsd);
  const max = Math.max(0.01, ...rows.map((r) => r.usd));
  const usd = r2(rows.reduce((n, r) => n + r.usd, 0)), landed = rows.reduce((n, r) => n + r.landed, 0);
  const group = (label: string, why: string, list: ProjectRow[]) => list.length ? (
    <tbody>
      <tr className="pj-grp"><th scope="rowgroup" colSpan={9}><span className="pj-grp-t">{label} <span className="tabular-nums">{list.length}</span></span><span className="pj-grp-why">{why}</span></th></tr>
      {list.map((r) => <Row key={r.pkey} r={r} max={max} now={now} />)}
    </tbody>
  ) : null;
  return (
    <div data-block="projects-page" className="pj-page">
      <section data-block="projects-tabs" className="pj-head" aria-labelledby="pj-h">
        <div className="pj-head-row">
          <h1 id="pj-h" className="text-2xl font-semibold">專案</h1>
          <div data-block="period" className="pj-period" role="group" aria-label="區間：花費、落地與各站都用這段天數">
            <span className="text-muted-foreground">區間</span>
            <span className="pj-seg">{PERIODS.map((n) => <button key={n} type="button" data-pj-p={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} 天</button>)}</span>
            <span className="tabular-nums text-muted-foreground">{dayBack(now, days - 1).slice(5)} – {dayOf(now).slice(5)}</span>
          </div>
        </div>
        {load.hasData && <p className="pj-lede text-muted-foreground"><span className="tabular-nums">{rows.length}</span> 個專案，<span className="tabular-nums">{att.length}</span> 個需要注意。點專案名看它的頁面，點 TODO 數直接開它的 TODO 清單。</p>}
        {days > 30 && <p className="pj-note" data-note90><CircleAlert aria-hidden="true" /><span>花費只記得近 30 天左右：90 天裡更早的 60 天算不到花費，落地與各站照算。</span></p>}
      </section>
      <section data-block="projects-table" aria-labelledby="pj-h">
        <BlockState load={load} empty={rows.length === 0} emptyText="還沒有專案有 session 或 TODO。在任一個專案資料夾開 Claude Code 跑 /fankeel，那個專案就會出現在這裡。">
          <div className="sd-scroll">
            <table className="pj-table">
              <caption className="sr-only">專案：近 {days} 天的花費、落地與開著的 TODO，需要注意的排在前面</caption>
              <thead><tr><th scope="col">專案</th><th scope="col"><span className="pj-key"><i className="pj-key-a" />主 session<i className="pj-key-b" />派工</span>花費</th>{HEADS.map((h) => <th key={h} scope="col" className="pj-num">{h}</th>)}</tr></thead>
              {group('需要注意', '有 session 在等你或在跑，或有 Blocked 到期', att)}
              {group('其他', '依花費排', other)}
              <tfoot><tr><th scope="row">合計 <span className="tabular-nums text-muted-foreground">{rows.length} 個專案</span></th>
                <td data-label="花費"><span className="pj-usd"><span className="tabular-nums">{fmtUsd(usd)}</span></span></td><td className="pj-num" data-label="落地" data-total-landed>{landed}</td><td colSpan={6} /></tr></tfoot>
            </table>
          </div>
        </BlockState>
      </section>
    </div>
  );
}
