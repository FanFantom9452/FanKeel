// station-ui/src/v3/home/TaskList.tsx — v3 任務清單（spec §4、mockup.html?frame=list）：搜尋任務名、session id、專案；全部｜在跑｜停了沒收｜已結束；一頁 50 列，捲到底抓下一頁。表格在自己的框裡捲。
import { useCallback, useEffect, useRef, useState } from 'react';
import { CircleCheck, CircleX, Hourglass, LoaderCircle, Search } from 'lucide-react';
import { getJson } from '../api';
import type { Row, SessionsPage } from '../types';
import { Cost, Dash, endLabel, Name, tip } from './bits';
import './list.css';

const TABS = [['all', '全部'], ['live', '在跑'], ['stale', '停了沒收'], ['down', '已結束']] as const;
type State = (typeof TABS)[number][0];

export function listPath(state: State, q: string, cursor: string | null): string {
  const p = new URLSearchParams({ limit: '50', state });
  if (q) p.set('q', q);
  if (cursor) p.set('cursor', cursor);
  return '/station/v3/sessions?' + p.toString();
}
function StateIcon({ r }: { r: Row }) {
  if (r.state === 'live') return <LoaderCircle className="hm-eic" aria-label="在跑" />;
  if (r.state === 'stale') return <Hourglass className="hm-eic warn" aria-label="停了" />;
  return r.stage === 'land' ? <CircleCheck className="hm-eic" aria-label="落地結束" /> : <CircleX className="hm-eic warn" aria-label={'結束在 ' + (r.stage ?? '—') + '，沒落地'} />;
}
export default function TaskList({ query }: { id: string | null; query: URLSearchParams }) {
  const raw = query.get('state');
  const st: State = TABS.some(([k]) => k === raw) ? (raw as State) : 'all';
  const [typed, setTyped] = useState(query.get('q') ?? '');
  const [q, setQ] = useState(typed.trim());
  const [rows, setRows] = useState<Row[]>([]);
  const [page, setPage] = useState<SessionsPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const box = useRef<HTMLElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const load = useCallback(async (cursor: string | null) => {
    const my = ++seq.current;
    setBusy(true);
    try {
      const p = await getJson<SessionsPage>(listPath(st, q, cursor));
      if (my !== seq.current) return;
      setPage(p);
      setRows((r) => (cursor ? [...r, ...p.rows] : p.rows));
      setError(null);
    } catch (e) {
      if (my === seq.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (my === seq.current) setBusy(false);
    }
  }, [st, q]);
  // 換狀態或搜尋就清掉舊列：讀不到時不能把上一個搜尋的列當成這次的結果
  useEffect(() => { setRows([]); setPage(null); setError(null); void load(null); }, [load]);
  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 250); return () => clearTimeout(t); }, [typed]);
  // 捲到底自動抓下一頁：盯著表格框裡最後面的標記，root 是那個框（框外的東西永遠在畫面上）；
  // 瀏覽器一 observe 就回報一次現況，所以讀錯後不自動重試，等人按「下一頁」。jsdom 沒有 IntersectionObserver，下一頁鈕照樣在
  useEffect(() => {
    const next = page?.next;
    if (typeof IntersectionObserver === 'undefined' || !end.current || !next || busy || error) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) void load(next); }, { root: box.current });
    io.observe(end.current);
    return () => io.disconnect();
  }, [page, busy, error, load]);
  const label = TABS.find(([k]) => k === st)![1];
  const at = Date.now();
  // Shell 由 main.tsx 包在外面：這頁的根是 screen 的第一個子元素
  return (
    <div className="tl" data-block="screen-list">
      <div className="tl-bar" data-block="list-filter">
        <label className="tl-search"><span className="sr-only">搜尋任務名、session id、專案</span><Search aria-hidden="true" />
          <input type="search" placeholder="搜尋任務名、session id、專案" data-action="search" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
        <nav className="tl-f" aria-label="依狀態篩選">
          {TABS.map(([k, w]) => (
            <a key={k} className="tl-tab" href={k === 'all' ? '#/list' : '#/list?state=' + k} data-action="filter" aria-current={k === st ? 'page' : undefined}>
              {w} <span className="tl-n">{page ? page.counts[k] : ''}</span>
            </a>
          ))}
        </nav>
      </div>
      {error && rows.length === 0 ? (
        <section className="tl-list" data-block="task-list" data-state="error"><div className="tl-err" role="alert">
          <p>任務清單沒讀到：{error}。</p><p>首頁的等你和在跑不受影響；重試只重抓這一頁 50 列。</p>
          <button type="button" data-action="retry-list" onClick={() => void load(null)}>重新讀取任務清單</button></div></section>
      ) : page && rows.length === 0 ? (
        <section className="tl-list" data-block="task-list" data-state="empty"><p className="tl-empty">
          {q ? <>沒有任務名、session id 或專案含「{q}」。換個字，或<a href="#/list" data-action="clear-search" onClick={() => setTyped('')}>清掉搜尋看全部 {page.counts.all} 個 ›</a></> : '這一類目前沒有 session。'}</p></section>
      ) : (
        <section className="tl-list" data-block="task-list" data-job="spot" aria-label={label + '的任務，最近有動靜的在上面'} aria-busy={!page || undefined} ref={box}>
          <table className="tl-t">
            <thead><tr><th scope="col"><span className="sr-only">狀態</span></th><th scope="col">任務</th><th scope="col">session</th><th scope="col">專案</th><th scope="col">最後一站</th><th scope="col">花費</th><th scope="col">結束</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><StateIcon r={r} /></td>
                  <th scope="row"><a href={'#/task/' + r.id} data-action="open-task"><Name row={r} /></a>{r.lastAnswer && <small className="tl-last" title={tip(r.lastAnswer)}>最後答 {r.lastAnswer}</small>}</th>
                  <td className="mono">{r.sid8}</td>
                  <td dir="auto" className="tl-proj" title={r.project}>{r.project}</td>
                  <td>{r.stage ?? <Dash label="沒有站" />}</td>
                  <td className="num"><Cost v={r.usd} /></td>
                  <td className="num">{r.endedAt != null ? endLabel(r.endedAt, at) : <Dash label="還沒結束" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="tl-end" ref={end} aria-hidden="true" />
        </section>
      )}
      <p className="tl-page" data-block="list-pager">
        {page && <span>{label} 1–{rows.length}，共 {page.total} 個 · 一次抓 50 列，捲到底自動抓下一頁</span>}
        {error && rows.length > 0 && <span role="alert">下一頁沒讀到：{error}</span>}
        {page?.next && <button type="button" data-action="next-page" disabled={busy} onClick={() => void load(page.next)}>下一頁 ›</button>}
      </p>
    </div>
  );
}
