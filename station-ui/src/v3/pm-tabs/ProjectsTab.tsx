// station-ui/src/v3/pm-tabs/ProjectsTab.tsx — 專案 tab（spec §3 第 4 條）：任務表依專案分組，每組標題帶任務數、plan n/m 加總與 token 加總，點標題收合；
// 讀 fetchTasks 一頁 100 列，「再載 100 列」接下一頁，加總只算已載入的列；空的一頁若帶 next 只給「再載」，第一頁讀不到給「重試」。點任務進 #/pm/tasks/<stamp>。
import { useState } from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { fetchTasks } from '../pm/api';
import { hrefPm } from '../route';
import { fmtK, groupByProject, planCell, stageSegs, STATE, taskHref, usePages } from './model';
import type { TaskRow } from './model';
import './tabs.css';

export function StageBar({ r }: { r: TaskRow }) {
  return <span className="pj-stage"><span className="pj-steps" aria-hidden="true">{stageSegs(r.route, r.stage, r.state).map((c, i) => <i key={i} className={c || undefined} />)}</span><span>{r.stage || '—'}</span></span>;
}
export function Gaps({ n }: { n: number }) {
  return n > 0 ? <span className="pj-miss"><CircleAlert aria-hidden="true" />缺 {n}</span> : null;
}
function Row({ r }: { r: TaskRow }) {
  const [s, label] = STATE[r.state];
  return (
    <tr className="pj-row">
      <td><span className="pj-st" data-s={s}><i />{label}</span></td>
      <th scope="row"><a href={taskHref(r.stamp)} data-action="open-task"><b dir="auto" title={r.title}>{r.title}</b></a></th>
      <td><StageBar r={r} /></td>
      <td className="num">{planCell(r.planDone, r.planTotal)}</td>
      <td className="num">{fmtK(r.tokens)}</td>
      <td className="num"><Gaps n={r.gaps} /></td>
    </tr>
  );
}

// project：外框網址的 ?project=，有就只列那個專案。
export function ProjectsTab({ project = '' }: { project?: string }) {
  const p = usePages<TaskRow>(fetchTasks, 'tasks');
  const [shut, setShut] = useState<Set<string>>(() => new Set());
  const groups = groupByProject(p.rows).filter((g) => !project || g.project === project);
  const flip = (k: string) => setShut((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const state = p.rows.length ? undefined : p.loading ? 'loading' : p.error ? 'error' : p.next ? undefined : 'empty';
  return (
    <section className="pj-tab" data-block="tab-projects" data-state={state} aria-labelledby="pm-projects-h" aria-busy={p.loading || undefined}>
      <div className="pj-head"><h1 id="pm-projects-h">專案</h1>
        {p.rows.length > 0 && <p><b>{groups.length}</b> 個專案 · <b>{groups.reduce((n, g) => n + g.count, 0)}</b> 個任務{p.next ? '，只算已載入的列' : ''}</p>}
        {project && <p>只看 <b dir="auto">{project}</b> · <a href={hrefPm('projects')}>看全部專案</a></p>}</div>
      {p.error && <p className="pj-err" role="alert"><CircleAlert aria-hidden="true" />讀不到任務：{p.error}。{!p.next && <button type="button" className="pj-more" data-action="retry" onClick={p.reload}>重試</button>}</p>}
      {state === 'loading' && <span className="pj-sk" />}
      {state === 'empty' && <p className="pj-note">還沒有任務。</p>}
      {project && p.rows.length > 0 && groups.length === 0 && <p className="pj-note">已載入的任務裡沒有 {project}。</p>}
      {groups.length > 0 && <div className="pj-tw" tabIndex={0} aria-label="依專案分組的任務，可捲動"><table className="pj-t">
        <caption className="sr-only">依專案分組的任務</caption>
        <thead><tr><th scope="col">狀態</th><th scope="col">任務</th><th scope="col">站</th><th scope="col" className="num">plan n/m</th><th scope="col" className="num">token</th><th scope="col" className="num">需求線</th></tr></thead>
        {groups.map((g) => { const open = !shut.has(g.project); return (
          <tbody key={g.project} data-project={g.project}>
            <tr className="pj-gh"><th scope="rowgroup" colSpan={6}>
              <button type="button" data-action="toggle-project" aria-expanded={open} onClick={() => flip(g.project)}><ChevronDown aria-hidden="true" /><b dir="auto">{g.project}</b><span>{g.count} 個任務 · plan {planCell(g.planDone, g.planTotal)} · {fmtK(g.tokens)}</span></button>
            </th></tr>
            {open && g.rows.map((r) => <Row key={r.stamp} r={r} />)}
          </tbody>); })}
      </table></div>}
      {p.next && <button type="button" className="pj-more" data-action="more" disabled={p.loading} onClick={p.more}>{p.loading ? '讀取中…' : '再載 100 列'}</button>}
    </section>
  );
}
