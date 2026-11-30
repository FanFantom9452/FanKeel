// station-ui/src/v3/pm/Tasks.tsx — 任務 tab（design §3 R12；mockup.html 的 task-pane、task-filters、task-table）：跨專案一列一個任務，
// 篩選 進行中／等你批准／停了沒收／全部 與 專案、站、排序；點一列在右側開 Detail（#/pm/tasks/<stamp>）。640 寬以下表格改卡片（pm.css）。
// 檔尾自己登記成 pm-tasks（main.tsx 的 glob 載它）。第一頁與外框共用 usePoll(tasksPath())；「載入更多」用 fetchTasks(next) 往下接，一頁 100 列。
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePoll } from '../api';
import { registerPage } from '../pages';
import { goPm, hrefPm } from '../route';
import { fetchTasks, tasksPath, tokText } from './api';
import type { TaskRow, TasksPage } from './api';
import { Detail, SEVEN } from './Detail';
import { TASKS_MS } from './Shell';
import './pm.css';

const SEGS: { seg: string; label: string; on: (r: TaskRow) => boolean }[] = [
  { seg: 'run', label: '進行中', on: (r) => r.state === 'running' || r.state === 'gate' },
  { seg: 'wait', label: '等你批准', on: (r) => r.state === 'gate' },
  { seg: 'stop', label: '停了沒收', on: (r) => r.state === 'stopped' },
  { seg: 'all', label: '全部', on: () => true },
];
const STATE: Record<TaskRow['state'], string> = { running: '在跑', gate: '等你批准', stopped: '停了', done: '落地' };
const SORTS: Record<string, string> = { recent: '最近有動靜', tokens: 'token 多到少', gaps: '缺最多' };

// station-123：列的 updatedAt 是 lib/station-v3-tasks.js taskRow 帶的 ms（最新一個 session 的 updated）。
// api.ts 的 TaskRow 不歸這組，在這裡加寬，與 Shell.tsx 的 Counted 同一個做法；舊 server 沒送就不寫時間。
type Aged = TaskRow & { updatedAt?: number };

// 「N 分前」：不到 1 分是剛剛，60 分起換小時，24 小時起換天；本機鐘比 updatedAt 早（兩台機器鐘差）也算剛剛。
export function ageOf(at: number, now: number): string {
  const m = Math.floor((now - at) / 60e3);
  if (m < 1) return '剛剛';
  if (m < 60) return m + ' 分前';
  const h = Math.floor(m / 60);
  return h < 24 ? h + ' 小時前' : Math.floor(h / 24) + ' 天前';
}

// 每 60 秒換一次 now：輪詢回 304 時資料不變、表不重畫，「N 分前」會停在上一次。
function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60e3);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function pick(rows: TaskRow[], q: URLSearchParams): TaskRow[] {
  const seg = SEGS.find((s) => s.seg === q.get('seg')) ?? SEGS[0];
  const project = q.get('project');
  const stage = q.get('stage');
  const text = (q.get('q') ?? '').toLowerCase();
  const out = rows.filter((r) => seg.on(r) && (!project || r.project === project) && (!stage || r.stage === stage)
    && (!text || [r.title, r.project, r.stamp, ...r.sessions].join(' ').toLowerCase().includes(text)));
  if (q.get('sort') === 'tokens') out.sort((a, b) => b.tokens - a.tokens);
  if (q.get('sort') === 'gaps') out.sort((a, b) => b.gaps - a.gaps);
  return out;
}

export function Steps({ r }: { r: TaskRow }) {
  const s = r.route.length ? r.route : SEVEN;
  const at = r.stage ? s.indexOf(r.stage) : -1;
  return (
    <span className="pm-stage">
      <span className="pm-steps" aria-hidden="true">{s.map((x, i) => <i key={x} data-s={i < at ? 'd' : i === at ? 'c' : undefined} />)}</span>
      <span>{r.stage || '—'}</span>
    </span>
  );
}

function Line({ r, on, href, now }: { r: Aged; on: boolean; href: string; now: number }) {
  const early = r.stage === 'survey' || r.stage === 'design';
  const at = r.state === 'running' && typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : null;
  return (
    <tr className="pm-row" data-on={on || undefined}>
      <td><span className="pm-st" data-s={r.state}><i />{STATE[r.state]}{at !== null && <span data-age="" title={new Date(at).toLocaleString()}>{' ' + ageOf(at, now)}</span>}</span></td>
      <th scope="row"><a href={href} aria-current={on ? 'true' : undefined} data-action="open-row"><b dir="auto" className="pm-name" title={r.title}>{r.title || r.stamp}</b></a></th>
      <td><span className="pm-pj truncate" dir="auto" title={r.project}>{r.project}</span></td>
      <td><Steps r={r} /></td>
      <td className="num">{r.planTotal ? r.planDone + '/' + r.planTotal : <span className="pm-dim" title="還沒有 plan">—</span>}</td>
      <td className="num">{tokText(r.tokens)}</td>
      <td className="num">{early ? <span className="pm-dim" title="design 站之後才有需求線">—</span> : r.gaps > 0 ? <span className="pm-miss">缺 {r.gaps}</span> : null}</td>
    </tr>
  );
}

export function TasksTab({ id, query }: { id: string | null; query: URLSearchParams }) {
  const { data, error } = usePoll<TasksPage>(tasksPath(), TASKS_MS);
  const [extra, setExtra] = useState<TasksPage | null>(null);
  const [moreErr, setMoreErr] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const now = useMinute();
  // 第一頁每 15 秒重讀：新任務把列往下推，下一頁就會有第一頁已經有的列。
  const rows = useMemo(() => {
    const have = new Set((data?.rows ?? []).map((r) => r.stamp));
    return [...(data?.rows ?? []), ...(extra?.rows ?? []).filter((r) => !have.has(r.stamp))];
  }, [data, extra]);
  const next = extra ? extra.next : (data?.next ?? null);
  const shown = useMemo(() => pick(rows, query), [rows, query]);
  const sel = id ? (rows.find((r) => r.stamp === id || r.sessions.includes(id)) ?? null) : null;
  const projects = [...new Set(rows.map((r) => r.project))].sort();
  const seg = SEGS.find((s) => s.seg === query.get('seg')) ?? SEGS[0];
  const sort = query.get('sort') ?? 'recent';
  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(query);
    if (v) n.set(k, v);
    else n.delete(k);
    goPm('tasks', id, n);
  };
  // 讀的時候「載入更多」停用：連按兩下會用同一個 cursor 讀兩次，同一頁的列接上兩份。
  const more = async () => {
    setLoadingMore(true);
    try {
      const p = await fetchTasks(next);
      setExtra({ rows: [...(extra?.rows ?? []), ...p.rows], next: p.next });
      setMoreErr(null);
    } catch (e) {
      setMoreErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingMore(false);
    }
  };
  const count = (on: (r: TaskRow) => boolean) => rows.filter(on).length;
  // 關掉詳情後 focus 回到那一列，鍵盤使用者不用從頁首重新 Tab 下來。要等路由把 id 拿掉才 focus：
  // 640 寬以下詳情開著時任務表是 visibility: hidden（pm.css），藏著的列拿不到 focus。
  // 記 id 不記 sel：Escape 的 listener 可能還是列載到之前那次 render 的，那時 sel 是 null。
  const back = useRef<string | null>(null);
  const close = () => {
    back.current = id;
    goPm('tasks', null, query);
  };
  useEffect(() => {
    const was = back.current;
    if (id || !was) return;
    back.current = null;
    const r = rows.find((x) => x.stamp === was || x.sessions.includes(was));
    const href = r ? hrefPm('tasks', r.stamp, query) : null;
    [...document.querySelectorAll<HTMLAnchorElement>('[data-block="task-table"] a[data-action="open-row"]')].find((a) => a.getAttribute('href') === href)?.focus();
  }, [id, query, rows]);
  useEffect(() => {
    if (!id) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="pm-tasks" data-detail={id ? '' : undefined}>
      <section className="pm-pane" data-block="task-pane" aria-labelledby="pm-h">
        <div className="pm-head">
          <h1 id="pm-h">任務</h1>
          <p><b>{count(SEGS[0].on)}</b> 個在動 · <b>{count(SEGS[1].on)}</b> 個等你批准 · <b>{count(SEGS[2].on)}</b> 個停了沒收</p>
        </div>
        <div className="pm-bar" data-block="task-filters">
          <div className="pm-seg" role="group" aria-label="狀態篩選">
            {SEGS.map((s) => <a key={s.seg} href={hrefPm('tasks', id, { ...Object.fromEntries(query), seg: s.seg })} data-seg={s.seg} aria-current={s === seg ? 'page' : undefined}>{s.label} <em>{count(s.on)}</em></a>)}
          </div>
          <label className="pm-dd"><span>專案</span>
            <select data-action="pm-project" value={query.get('project') ?? ''} onChange={(e) => set('project', e.target.value || null)}>
              <option value="">全部 {projects.length} 個</option>{projects.map((p) => <option key={p} value={p}>{p}</option>)}
            </select></label>
          <label className="pm-dd"><span>站</span>
            <select data-action="pm-stage" value={query.get('stage') ?? ''} onChange={(e) => set('stage', e.target.value || null)}>
              <option value="">全部</option>{SEVEN.map((s) => <option key={s} value={s}>{s}</option>)}
            </select></label>
          <label className="pm-dd"><span>排序</span>
            <select data-action="pm-sort" value={sort} onChange={(e) => set('sort', e.target.value === 'recent' ? null : e.target.value)}>
              {Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></label>
        </div>
        {error && !data ? (
          <div className="pm-tw" data-block="task-table" data-state="error" role="alert"><p className="pm-empty-h">讀不到任務表</p><p>{error}。15 秒後會自己再讀。</p></div>
        ) : !data ? (
          <div className="pm-tw" data-block="task-table" data-state="loading" aria-busy="true"><span className="sk" /><span className="sk" /><span className="sk" /></div>
        ) : rows.length === 0 ? (
          <div className="pm-tw" data-block="task-table" data-state="empty"><p className="pm-empty-h">還沒有任務</p><p>在任一個專案的 Claude Code 裡打 <code>/fankeel</code> 開一個任務，它會出現在這張表，帶著站別、plan n/m 和 token。</p></div>
        ) : shown.length === 0 ? (
          <div className="pm-tw" data-block="task-table" data-state="filtered-empty"><p className="pm-empty-h">沒有符合篩選的任務</p><p>換一個狀態，或 <a href={hrefPm('tasks')}>清除篩選</a> 看全部 {rows.length} 個。</p></div>
        ) : (
          <div className="pm-tw" data-block="task-table">
            <table className="pm-t">
              <caption className="sr-only">任務，依{SORTS[sort] ?? SORTS.recent}排序</caption>
              <thead><tr><th scope="col">狀態</th><th scope="col">任務</th><th scope="col">專案</th><th scope="col">站</th><th scope="col" className="num">plan n/m</th><th scope="col" className="num">token</th><th scope="col" className="num">需求線</th></tr></thead>
              <tbody>{shown.map((r) => <Line key={r.stamp} r={r} on={sel?.stamp === r.stamp} href={hrefPm('tasks', r.stamp, query)} now={now} />)}</tbody>
            </table>
            <div className="pm-foot">
              <span>{shown.length} 個任務 · token 合計 {tokText(shown.reduce((n, r) => n + r.tokens, 0))}</span>
              {next && <button type="button" className="pm-btn" data-action="load-more" disabled={loadingMore} aria-busy={loadingMore || undefined} onClick={() => void more()}>載入更多</button>}
              {moreErr && <span role="alert">沒載到下一頁：{moreErr}</span>}
            </div>
          </div>
        )}
      </section>
      {id && <Detail key={id} id={id} row={sel} onClose={close}
        absent={data ? { loaded: rows.length, more: next ? () => void more() : null, busy: loadingMore, err: moreErr } : undefined} />}
    </div>
  );
}

registerPage('pm-tasks', TasksTab);
