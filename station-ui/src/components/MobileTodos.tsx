// station-ui/src/components/MobileTodos.tsx — /m 的 TODO 清單（prototype.html m-todo、m-task-todo）：底部列的 TODO 分頁和
// session 頁的 TODO 分頁共用。資料是 GET /station/todos.json（lib/phonetodos.js），只有開著的條目；依 Ready、待決定、
// Blocked、Watch 分段，每列標題、狀態、id。root 是 null（範圍「全部專案」）：先讀 mobile.json，列裡每個專案各讀一次再合併，
// 別台電腦的走 /station/peer/<machine>（lib/peers.js 放行）；machine 有給就只讀那台的。列只帶登記處 root 和專案名
// （lib/mobile.js:57），設了 project 的 session 在 root/<project>（lib/station.js:839-841），所以讀那個目錄。
// 只能看：作答待決定、開成任務不在這裡。
import { useEffect, useState } from 'react';
import { getJson } from '@/lib/fetch';

export type Todo = { id: string; title: string; state: string; task: string | null };
export type TodoRow = Todo & { root: string; machine: string | null };
type Place = { root?: string; machine?: string; project?: string };
type MobileJson = { host?: string; gates?: Place[]; tasks?: Place[]; stopped?: Place[]; done?: Place[] };
type Source = { prefix: string; root: string; machine: string | null };
// 一次沒讀到的：哪個專案（單一 root 和 mobile.json 是 ''）、status（0 是網路錯，沒有回應）、回應的理由（fetch.ts 的 why），
// peer 是經 /station/peer/<machine> 讀的那台（沒有是 null）。
type Miss = { name: string; status: number; why: string; peer: string | null };
type Loaded = { rows: TodoRow[] | null; missed: number; why?: Miss[] };
type Props = { base?: string; root: string | null; machine?: string; task?: string; empty: string };

const WORD: Record<string, string> = { ready: 'Ready', decision: '待決定', blocked: 'Blocked', watch: 'Watch' };
const ORDER = Object.keys(WORD);
// scripts/station.js 的 peer 路由只認這種名字（/station/peer/([a-z0-9-]+)）。
const PEER = /^[a-z0-9-]+$/;
const VIA = /\/station\/peer\/([a-z0-9-]+)$/;
const NOT_TODOS = '回的不是 TODO 資料';
const NOT_MOBILE = '這台 station 沒有回 mobile.json';

export const stateWord = (s: string) => WORD[s] || s;
export const projectName = (root: string) => root.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || root;
/** 列的專案目錄：專案名等於 root 最後一段（沒設 project）就是 root，否則 root/<project>，分隔符照 root 的。 */
export const projectDir = (root: string, project?: string) =>
  project && project !== projectName(root) ? root.replace(/[\\/]+$/, '') + (root.includes('\\') ? '\\' : '/') + project : root;
export const todosUrl = (prefix: string, root: string, task?: string) =>
  prefix + '/station/todos.json?root=' + encodeURIComponent(root) + (task ? '&task=' + encodeURIComponent(task) : '');

/** mobile.json 列裡每個不重複的（電腦, 專案目錄）：這台的走 base，別台的走 base + /station/peer/<machine>；名字不合路由的略過；machine 有給只留那台。 */
export function sourcesOf(m: MobileJson, base: string, machine?: string): Source[] {
  const host = m.host || '';
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const r of [...(m.gates || []), ...(m.tasks || []), ...(m.stopped || []), ...(m.done || [])]) {
    if (!r || !r.root) continue;
    const other = r.machine && r.machine !== host ? r.machine : null;
    if (machine && (other || host) !== machine) continue;
    if (other !== null && !PEER.test(other)) continue;
    const dir = projectDir(r.root, r.project);
    const k = (other || '') + '\n' + dir;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ prefix: other ? base + '/station/peer/' + other : base, root: dir, machine: other });
  }
  return out;
}

/** Ready、待決定、Blocked、Watch、其他；同一個狀態裡照讀回來的順序（sort 是穩定的）。 */
export function sortRows(rows: TodoRow[]): TodoRow[] {
  const rank = (s: string) => (ORDER.includes(s) ? ORDER.indexOf(s) : ORDER.length);
  return [...rows].sort((a, b) => rank(a.state) - rank(b.state));
}

/** 一個 root：讀它，失敗就是 rows null。root null：每個專案各讀，全部失敗才算失敗，部分失敗記在 missed。 */
export async function loadTodos(base: string, root: string | null, task?: string, machine?: string): Promise<Loaded> {
  const one = async (s: Source, name: string): Promise<TodoRow[] | Miss> => {
    const r = await getJson<{ todos: Todo[] }>(todosUrl(s.prefix, s.root, task));
    const peer = s.machine || VIA.exec(s.prefix)?.[1] || null;
    if (!r.ok) return { name, status: r.status, why: r.why === 'not json' ? NOT_TODOS : r.why, peer };
    if (!Array.isArray(r.data?.todos)) return { name, status: 200, why: NOT_TODOS, peer };
    return r.data.todos.map((t) => ({ ...t, root: s.root, machine: s.machine }));
  };
  if (root !== null) {
    const rows = await one({ prefix: base, root, machine: null }, '');
    return Array.isArray(rows) ? { rows: sortRows(rows), missed: 0 } : { rows: null, missed: 0, why: [rows] };
  }
  const m = await getJson<MobileJson>(base + '/station/mobile.json');
  if (!m.ok) return { rows: null, missed: 0, why: [{ name: '', status: m.status, why: m.why === 'not json' ? NOT_MOBILE : m.why, peer: null }] };
  if (!m.data) return { rows: null, missed: 0, why: [{ name: '', status: 200, why: NOT_MOBILE, peer: null }] };
  const src = sourcesOf(m.data, base, machine);
  const got = await Promise.all(src.map((s) => one(s, projectName(s.root) + (s.machine ? ' · ' + s.machine : ''))));
  const rows = got.filter((g): g is TodoRow[] => Array.isArray(g));
  const why = got.filter((g): g is Miss => !Array.isArray(g));
  if (src.length && !rows.length) return { rows: null, missed: 0, why };
  return { rows: sortRows(rows.flat()), missed: why.length, ...(why.length ? { why } : {}) };
}

// scripts/station.js（todos.json、peer 路由、配對閘）與 lib/peers.js forward 回的理由各換成一句中文；認不出的只講誰回了哪個狀態碼，英文原句不上手機。
// 經 peer 讀時，那台電腦睡著是這台 station 回的 502（lib/peers.js:197），不會是 status 0；status 0 是這台 station 自己沒回。
const CAUSE: [RegExp, (who: string, m: Miss) => string][] = [
  [/^cannot reach /, (who) => '連不到 ' + who + '，那台電腦睡著了，或它的 station 關了'],
  [/ refused this station's token/, (who) => who + ' 不認這台 station 的配對了，到測站重新配對'],
  [/^only a paired phone reads another computer/, (who) => '只有配對過的手機能經這台讀 ' + who],
  [/^no paired computer named /, (who) => '這台 station 沒和 ' + who + ' 配對'],
  [/^no such project on this station/, (who, m) => (m.peer ? who : '這台 station') + ' 沒有登記這個專案'],
  [/^cannot read the TODO entries/, () => '讀不到（TODO 檔讀不出來）'],
  [/^pair this phone first/, () => '這支手機還沒配對'],
];
const missWord = (m: Miss) => {
  const who = m.peer || '那台電腦';
  const cause = CAUSE.find(([re]) => re.test(m.why));
  return (m.name ? m.name + ' ' : '') + (
    m.peer && m.status === 0 ? '讀不到：這台 station 沒回應，還沒問到 ' + m.peer
    : m.status === 0 ? '那台電腦沒回應'
    : m.why === NOT_TODOS || m.why === NOT_MOBILE ? '讀不到（' + m.why + '）'
    : cause ? cause[1](who, m)
    : '讀不到（' + (m.peer || '這台 station') + ' 回 ' + m.status + '）');
};

export function MobileTodos(p: Props) {
  const base = p.base || '';
  // 結果記著是哪個 base/root/machine/task 的：換了，舊清單在新的讀回來之前就不算數。
  const key = base + '\n' + (p.root === null ? '' : 'root:' + p.root) + '\n' + (p.machine || '') + '\n' + (p.task || '');
  const [got, setGot] = useState<(Loaded & { key: string }) | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    void loadTodos(base, p.root, p.task, p.machine).then((r) => { if (live) setGot({ ...r, key }); });
    return () => { live = false; };
  }, [base, p.root, p.machine, p.task, key, round]);
  const mine = got && got.key === key ? got : null;
  if (!mine) return <p className="m-row-2 p-4" role="status" data-block="m-todo-loading">讀取 TODO…</p>;
  const rows = mine.rows;
  if (!rows) {
    return (
      <div className="m-problem p-4" role="alert" data-block="m-todo-error">
        <p className="font-medium">{'看不到 TODO：' + (mine.why || []).map(missWord).join('；') + '。'}</p>
        <button type="button" className="m-btn min-h-11" data-action="retry" onClick={() => { setGot(null); setRound((n) => n + 1); }}>再讀一次</button>
      </div>
    );
  }
  const many = p.root === null;
  const missed = mine.missed > 0 && <p className="m-row-2 px-4" role="note" data-block="m-todo-missed">{mine.missed + ' 個專案的 TODO 沒讀到：' + (mine.why || []).map(missWord).join('；') + '。'}</p>;
  if (!rows.length) return <div data-block="m-todo-none">{missed}<p className="m-row-2 p-4" data-block="m-todo-empty">{p.empty}</p></div>;
  const groups = [...new Set(rows.map((r) => r.state))];
  return (
    <div data-block="m-todo">
      {missed}
      {groups.map((g) => {
        const mineRows = rows.filter((r) => r.state === g);
        return (
          <section key={g} className="m-sec" aria-label={stateWord(g)} data-group={g}>
            <div className="m-sec-head"><h2>{stateWord(g)}</h2><span>{mineRows.length + ' 條'}</span></div>
            <ul className="m-rows">
              {mineRows.map((r) => (
                <li key={(r.machine || '') + '\n' + r.root + '\n' + r.id} className="m-row" data-todo={r.id}>
                  <div className="m-row-1">
                    <p className="m-row-name" dir="auto" title={r.title}>{r.title}</p>
                    <span className="m-state" data-state={r.state}>{stateWord(r.state)}</span>
                  </div>
                  <p className="m-row-2"><code>{r.id}</code>{many && <span dir="auto">{' · ' + projectName(r.root) + (r.machine ? ' · ' + r.machine : '')}</span>}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
