// station-ui/src/v3/pm-tabs/CrossTab.tsx — 需求、Commit、證據 三個跨任務 tab（spec §3 第 6 條）：每個任務的 R 列、commit、證據列，各帶所屬任務與專案；
// 讀 fetchThreads(kind, cursor, project) 一頁 100 列。專案篩選送給 server；「只看缺」在瀏覽器裡篩已載入的列（需求看 gaps、Commit 看空的 why、證據看空的 proof），
// 「再載 100 列」照舊在；空的一頁若帶 next 只給「再載」，第一頁讀不到給「重試」。需求列不帶 commit、證據清單，那兩格照 gaps 寫「有」或「缺」。沒有的那一段寫「缺」，不留白。
import { useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { fetchThreads } from '../pm/api';
import { files3, taskHref, usePages } from './model';
import type { KindRow, Owner, Page, ThreadKind } from './model';
import './tabs.css';
import './cross.css';

const PAGE = 100;
type AnyRow = KindRow[ThreadKind];
const TITLE: Record<ThreadKind, string> = { req: '需求', commit: 'Commit', evidence: '證據' };
const BLOCK: Record<ThreadKind, string> = { req: 'tab-reqs', commit: 'tab-commits', evidence: 'tab-evidence' };
const COLS: Record<ThreadKind, string[]> = { req: ['需求', '元件', '任務', 'commit', '證據'], commit: ['commit', '做了什麼', '為什麼', '檔案'], evidence: ['主張', '證據'] };
const EMPTY: Record<ThreadKind, string> = { req: '還沒有需求：design 站之後才有需求線。', commit: '還沒有帶需求編號的 commit。', evidence: '還沒有證據列。' };
const Miss = () => <span className="pj-miss"><CircleAlert aria-hidden="true" />缺</span>;
/** 只看缺留下哪些列：R 有缺的一段、commit 所屬 plan 任務沒寫目的（lib/thread.js 給空的 why）、證據沒有出處。 */
const GAP: { [K in ThreadKind]: (r: KindRow[K]) => boolean } = { req: (r) => r.gaps.length > 0, commit: (r) => !r.why, evidence: (r) => !r.proof };
const hasGap = (kind: ThreadKind, r: AnyRow): boolean => (GAP[kind] as (x: AnyRow) => boolean)(r);

function Owned({ o }: { o: Owner }) {
  return <td className="pj-own"><a href={taskHref(o.stamp)} data-action="open-task"><b dir="auto" title={o.title}>{o.title}</b></a><small dir="auto">{o.project}</small></td>;
}
function ReqCells({ r }: { r: KindRow['req'] }) {
  const g = new Set(r.gaps);
  return <>
    <th scope="row"><span className="pj-id">{r.id}</span> <span dir="auto">{r.text}</span></th>
    <td>{r.components.length ? r.components.map((c) => <span key={c} className="pj-tag">{c}</span>) : r.tasks.length ? <span className="pj-note">未列檔案</span> : '—'}</td>
    <td>{g.has('task') || !r.tasks.length ? <Miss /> : r.tasks.map((t) => 'T' + t.n).join(', ')}</td>
    <td>{g.has('commit') ? <Miss /> : '有'}</td>
    <td>{g.has('evidence') ? <Miss /> : '有'}</td>
  </>;
}
function CommitCells({ r }: { r: KindRow['commit'] }) {
  const f = files3(r.files);
  return <>
    <th scope="row"><code className="pj-sha" title={r.sha}>{r.sha.slice(0, 7)}</code></th>
    <td dir="auto">{r.subject}</td>
    <td dir="auto">{r.why || <Miss />}</td>
    <td>{f.shown.map((x, i) => <code key={i} className="pj-path">{x}</code>)}{f.rest > 0 && <small>還有 {f.rest} 個</small>}</td>
  </>;
}
function EvidenceCells({ r }: { r: KindRow['evidence'] }) {
  return <><th scope="row" dir="auto">{r.claim}</th><td dir="auto">{r.proof || <Miss />}</td></>;
}

// project：外框網址的 ?project=（從專案連進來時帶著），當專案篩選的起點。
export function CrossTab({ kind, project: first = '' }: { kind: ThreadKind; project?: string }) {
  const [project, setProject] = useState(first), [onlyGaps, setOnlyGaps] = useState(false);
  const p = usePages<AnyRow>((c) => fetchThreads(kind, c, project || undefined) as Promise<Page<AnyRow>>, kind + '|' + project, PAGE);
  // 選了一個專案後 server 只回那個專案的列：已看過的專案留在選單裡，才換得回去。
  const seen = useRef(new Set<string>());
  if (project) seen.current.add(project);
  for (const r of p.rows) seen.current.add(r.project);
  const projects = [...seen.current].sort();
  const rows = onlyGaps ? p.rows.filter((r) => hasGap(kind, r)) : p.rows;
  const state = rows.length ? undefined : p.loading ? 'loading' : p.error ? 'error' : p.next ? undefined : p.rows.length ? 'filtered-empty' : 'empty';
  return (
    <section className="pj-tab" data-block={BLOCK[kind]} data-kind={kind} data-state={state} aria-labelledby="pj-cross-h" aria-busy={p.loading || undefined}>
      <div className="pj-head"><h1 id="pj-cross-h">{TITLE[kind]}</h1>{p.rows.length > 0 && <p>已載入 <b>{p.rows.length}</b> 列{p.next ? '，還有更多' : ''}</p>}</div>
      <div className="pj-bar" role="group" aria-label="篩選">
        <label className="pj-lab" htmlFor="pj-cross-project">專案</label>
        <select id="pj-cross-project" data-action="set-project" value={project} title={project || '全部專案'} onChange={(e) => setProject(e.target.value)}>
          <option value="">全部專案</option>{projects.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <button type="button" className="pj-gap" data-action="only-gaps" aria-pressed={onlyGaps} onClick={() => setOnlyGaps(!onlyGaps)}>只看缺</button>
      </div>
      {p.error && <p className="pj-err" role="alert"><CircleAlert aria-hidden="true" />讀不到{TITLE[kind]}：{p.error}。{!p.next && <button type="button" className="pj-more" data-action="retry" onClick={p.reload}>重試</button>}</p>}
      {state === 'loading' && <span className="pj-sk" />}
      {state === 'empty' && <p className="pj-note">{EMPTY[kind]}</p>}
      {state === 'filtered-empty' && <p className="pj-note">已載入的列裡沒有缺的。</p>}
      {rows.length > 0 && <div className="pj-tw" tabIndex={0} aria-label={TITLE[kind] + '，可捲動'}><table className="pj-t">
        <caption className="sr-only">{TITLE[kind]}，每列帶所屬任務與專案</caption>
        <thead><tr>{COLS[kind].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col">所屬任務</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.stamp + ':' + i} className="pj-row">
            {kind === 'req' ? <ReqCells r={r as KindRow['req']} /> : kind === 'commit' ? <CommitCells r={r as KindRow['commit']} /> : <EvidenceCells r={r as KindRow['evidence']} />}
            <Owned o={r} />
          </tr>))}</tbody>
      </table></div>}
      {p.next && <button type="button" className="pj-more" data-action="more" disabled={p.loading} onClick={p.more}>{p.loading ? '讀取中…' : '再載 100 列'}</button>}
    </section>
  );
}
