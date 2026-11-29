// station-ui/src/v3/pm/Detail.tsx — 任務右側詳情（design §3 R13；mockup.html 的 detail-head、detail-gate、gate-actions、detail-thread、detail-code、detail-spend）。
// 選到一列才讀 /station/v3/s/<session id>/thread（R20，D 組的 route 只收 session id）：用這個任務第一個 session；列還沒載到時，網址上的 id 不是 stamp 才拿來用。
// 一站的報告全文（R22）在它的 <details> 打開時才讀 /station/v3/s/<session id>/report?stage=，用手機 gate 報告同一份 reportBlocks（@/lib/mreport）拆塊畫出：表格是 table、圍欄是 pre，結尾的 json gate 圍欄不畫（station-ui-32）。
// 花費（R13）是需求線回的 spend：各站 token 旁邊放同專案已落地任務的中位數，沒有可比的任務時放「—」。
// 去批准送 gate 的 (Recommended) 選項，走 ../api.ts 的 postForm('/answer')，與 GateAnswer 送的欄位相同。640 寬以下整頁蓋上、批准列釘在底部（pm.css）。
import { useState } from 'react';
import { postForm, usePoll } from '../api';
import { hrefPm, hrefV3 } from '../route';
import { fetchReport, threadPath, tokText } from './api';
import type { Plain, Spend, TaskRow, ThreadPayload, ThreadReq } from './api';
import { reportBlocks } from '@/lib/mreport';
import type { Block } from '@/lib/mreport';
import './pm.css';

export const SEVEN = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const PLAIN: [keyof Plain, string][] = [['done', '做了'], ['result', '結果'], ['decide', '要你決定'], ['risk', '風險']];
const EMPTY = { 'before-design': 'design 站之後才有需求線', 'no-ids': 'spec 沒有 R 編號', legacy: '舊格式，沒有需求線' } as const;
const bare = (o: string) => o.replace(/\s*\(Recommended\)\s*$/i, '');
// 沒有標 (Recommended) 就沒有去批准：替使用者挑第一個選項等於幫他答。
const recOf = (opts: string[]) => opts.find((o) => bare(o) !== o) ?? null;
const Miss = () => <span className="pm-miss">缺</span>;
// 只捲詳情窗格自己（station-ui-29）：scrollIntoView 會連 overflow:hidden 的外殼（shell.css .pm）一起捲，1280 寬整頁上移約 177px、露出黑帶。
const jump = (id: string) => {
  const el = document.getElementById(id);
  const pane = el?.closest<HTMLElement>('.pm-detail');
  if (el && pane) pane.scrollTop += el.getBoundingClientRect().top - pane.getBoundingClientRect().top;
};
const STAMP = /^\d{8}T\d{6}$/;
const whyOf = (status: number, text: string) =>
  status === 409 ? '這關已經不在等了' : status === 0 ? 'station 沒回應，再按一次' : 'station 回了 ' + status + (text.trim() ? '：' + text.trim().split('\n')[0] : '');

// 報告結尾的 json gate 圍欄是給 hook 讀的（lib/handoff.js readGate），server 的 reportHtml 也不畫它（lib/mdhtml.js bodyLines）。
const GATE_TAIL = /\n?```json gate\n[\s\S]*?\n```\s*$/;
// reportBlocks 不認圍欄：先把圍欄切出來放 pre，其餘才拆塊。
function partsOf(text: string): { code: boolean; text: string }[] {
  const out: { code: boolean; text: string }[] = [];
  let buf: string[] = [];
  let code = false;
  for (const l of text.replace(/\r\n?/g, '\n').replace(GATE_TAIL, '').split('\n')) {
    if (/^\s*```/.test(l)) {
      out.push({ code, text: buf.join('\n') });
      buf = [];
      code = !code;
    } else buf.push(l);
  }
  out.push({ code, text: buf.join('\n') });
  return out.filter((p) => p.code || p.text.trim());
}

// 行內只認 `code` 與 **粗體**（粗體去掉記號）；其餘照字放，React 會跳脫，不注入 html。
function Inline({ s }: { s: string }) {
  return <>{s.split(/(`[^`]+`)/).map((p, i) => (/^`[^`]+`$/.test(p) ? <code key={i}>{p.slice(1, -1)}</code> : p.replace(/\*\*([^*]+)\*\*/g, '$1')))}</>;
}

function Blocks({ bs }: { bs: Block[] }) {
  return (
    <>
      {bs.map((b, i) => {
        if (b.kind === 'section') return <section key={i}><h4 dir="auto"><Inline s={b.title} /></h4><Blocks bs={b.body} /></section>;
        if (b.kind === 'table') {
          return (
            <div key={i} className="pm-md-tw" style={{ overflowX: 'auto' }}>
              <table className="pm-mx">
                <thead><tr>{b.head.map((h, j) => <th key={j} scope="col" dir="auto"><Inline s={h} /></th>)}</tr></thead>
                <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} dir="auto"><Inline s={c} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        if (b.kind === 'list') {
          const items = b.items.map((t, j) => <li key={j} dir="auto" style={{ whiteSpace: 'pre-wrap' }}><Inline s={t} /></li>);
          return b.ordered ? <ol key={i} start={b.start}>{items}</ol> : <ul key={i}>{items}</ul>;
        }
        return <p key={i} dir="auto" style={{ whiteSpace: 'pre-wrap' }}><Inline s={b.text} /></p>;
      })}
    </>
  );
}

function ReportBody({ text, path }: { text: string; path: string }) {
  return (
    <div className="pm-md" title={path} style={{ maxHeight: 320, overflow: 'auto', fontSize: 13 }}>
      {partsOf(text).map((p, i) => (p.code ? <pre key={i} dir="auto"><code>{p.text}</code></pre> : <Blocks key={i} bs={reportBlocks(p.text)} />))}
    </div>
  );
}

type Got = { kind: 'note'; text: string } | { kind: 'md'; text: string } | null;

function Report({ sid, stage, path }: { sid: string; stage: string; path: string }) {
  const [got, setGot] = useState<Got>(null);
  const load = (open: boolean) => {
    if (!open || got !== null) return;
    setGot({ kind: 'note', text: '讀取中…' });
    fetchReport(sid, stage).then(
      (f) => setGot(f.tooBig || f.text === null ? { kind: 'note', text: '報告超過 2 MB，這裡不顯示' } : { kind: 'md', text: f.text }),
      (e) => setGot({ kind: 'note', text: '讀不到報告：' + (e instanceof Error ? e.message : String(e)) }),
    );
  };
  return (
    <details className="pm-rep" onToggle={(e) => load(e.currentTarget.open)}>
      <summary>看這站的全文</summary>
      {got && (got.kind === 'note' ? <p className="pm-empty" role="status">{got.text}</p> : <ReportBody text={got.text} path={path} />)}
    </details>
  );
}

export function Chain({ route, stage }: { route: string[]; stage: string | null }) {
  const steps = route.length ? route : SEVEN;
  const at = stage ? steps.indexOf(stage) : -1;
  return (
    <span className="pm-chain" aria-label={'七站，現在在 ' + (stage ?? '—')}>
      {steps.map((s, i) => <span key={s} className="sd-step" data-done={i < at || undefined} data-at={i === at ? 'cur' : undefined}>{s}</span>)}
    </span>
  );
}

type Send = { kind: 'idle' | 'busy' } | { kind: 'sent'; label: string } | { kind: 'fail'; why: string };

function GateBox({ row, sid, thread, stale }: { row: TaskRow | null; sid: string; thread: ThreadPayload; stale: boolean }) {
  const [st, setSt] = useState<Send>({ kind: 'idle' });
  const g = thread.gate;
  const said = thread.stages.filter((s) => s.plain || s.path);
  if (!g && said.length === 0) return null;
  const rec = g ? recOf(g.options) : null;
  const send = async (label: string) => {
    if (!g || !row || st.kind === 'busy' || st.kind === 'sent') return;
    setSt({ kind: 'busy' });
    const r = await postForm('/answer', { id: sid, root: row.root, answers: JSON.stringify({ [g.question]: label }) });
    setSt(r.ok ? { kind: 'sent', label: bare(label) } : { kind: 'fail', why: whyOf(r.status, r.text) });
  };
  const off = !row || stale || st.kind === 'sent';
  const note = !row ? '這個任務還沒載到，載到才能批准' : st.kind === 'sent' ? '已送出「' + st.label + '」' : st.kind === 'fail' ? '沒送出：' + st.why
    : stale ? '畫面是舊的，讀到新的才能批准' : rec ? '去批准送出「' + bare(rec) + '」' : '沒有建議的選項，選一個送出';
  return (
    <section className="pm-sec" data-block="detail-gate" aria-labelledby="pm-g-h">
      <h3 id="pm-g-h">{g ? '這個 gate 要你批准' : '前幾站說過什麼'} {row?.stage && <small>{row.stage}</small>}</h3>
      {g && (g.question ? <p className="pm-ask" dir="auto">{g.question}</p> : <p className="pm-empty">這題在終端機問，回終端機答</p>)}
      {g && g.question && g.options.length > 0 && (
        <div className="pm-act" data-block="gate-actions">
          {rec && <button type="button" className="pm-btn" data-primary="" data-action="approve" disabled={off} aria-busy={st.kind === 'busy' || undefined} aria-describedby="pm-g-st" onClick={() => void send(rec)}>{st.kind === 'busy' ? '批准中' : '去批准'}</button>}
          {g.options.filter((o) => o !== rec).map((o) => <button key={o} type="button" className="pm-btn" data-action="answer-other" disabled={off} onClick={() => void send(o)}>{bare(o)}</button>)}
          <p id="pm-g-st" role="status" className="pm-gst" data-state={st.kind}>{note}</p>
        </div>
      )}
      {said.length > 0 && (
        <details className="pm-prev" open>
          <summary>{g ? '前幾站說過什麼' : '各站摘要'} <small>{said.length} 站</small></summary>
          <ol>{said.map((s) => (
            <li key={s.stage}><b>{s.stage}</b>
              {s.plain && PLAIN.map(([k, l]) => <span key={k}><em>{l}</em>{s.plain?.[k]}</span>)}
              {s.path && <Report sid={sid} stage={s.stage} path={s.path} />}
            </li>
          ))}</ol>
        </details>
      )}
    </section>
  );
}

function ReqRow({ r }: { r: ThreadReq }) {
  return (
    <tr data-req={r.id}>
      <th scope="row"><b>{r.id}</b> <span dir="auto">{r.text}</span></th>
      <td>{r.components.length ? r.components.map((c) => <span key={c} className="pm-tag">{c}</span>) : <span className="pm-dim">{r.tasks.length ? '未列檔案' : '—'}</span>}</td>
      <td>{r.tasks.length ? r.tasks.map((t) => <span key={t.n} title={t.name}>T{t.n} </span>) : <Miss />}</td>
      <td className="num">{r.commits.length ? r.commits.length + r.more.commits : <Miss />}</td>
      <td>{r.evidence.length ? <span className="pm-ok">verify {r.evidence.length + r.more.evidence} 行</span> : <Miss />}</td>
    </tr>
  );
}

function ThreadBox({ thread }: { thread: ThreadPayload }) {
  if (thread.state === 'before-design' || thread.state === 'legacy') {
    return <section className="pm-sec" data-block="detail-thread" data-state="empty" id="pm-th"><h3>需求線</h3><p className="pm-empty">{EMPTY[thread.state]}</p></section>;
  }
  const rs = thread.reqs;
  const gaps = thread.state === 'no-ids' ? 1 : rs.filter((r) => r.gaps.length > 0).length;
  // no-ids 的那一列是 lib/thread.js 的佔位（id '-'），不是編號：標題只寫缺幾段。
  const span = rs.length && thread.state === 'ok' ? rs[0].id + (rs.length > 1 ? '–' + rs[rs.length - 1].id : '') + ' · ' : '';
  return (
    <section className="pm-sec" data-block="detail-thread" id="pm-th" aria-labelledby="pm-t-h">
      <h3 id="pm-t-h">需求線 <small>{span}{gaps ? '缺 ' + gaps : '都對上了'}</small><a href={hrefPm('reqs')}>在需求表看</a></h3>
      <table className="pm-mx">
        <thead><tr><th scope="col">需求</th><th scope="col">元件</th><th scope="col">任務</th><th scope="col" className="num">commit</th><th scope="col">證據</th></tr></thead>
        <tbody>{thread.state === 'no-ids' ? <tr><th scope="row">{EMPTY['no-ids']}</th><td colSpan={4}><Miss /></td></tr> : rs.map((r) => <ReqRow key={r.id} r={r} />)}</tbody>
      </table>
    </section>
  );
}

function CodeBox({ thread }: { thread: ThreadPayload }) {
  const seen = new Map<string, ThreadReq['commits'][number]>();
  for (const r of thread.reqs) for (const c of r.commits) if (!seen.has(c.sha)) seen.set(c.sha, c);
  const list = [...seen.values()];
  const more = thread.reqs.reduce((n, r) => n + r.more.commits, 0) + Math.max(0, list.length - 6);
  return (
    <section className="pm-sec" data-block="detail-code" id="pm-dc" aria-labelledby="pm-c-h">
      <h3 id="pm-c-h">程式做了什麼 <small>{list.length + more} commit</small><a href={hrefPm('commits')}>在 Commit 表看</a></h3>
      {list.length === 0 ? <p className="pm-empty">還沒有帶需求編號的 commit</p> : (
        <ul className="pm-cm">{list.slice(0, 6).map((c) => (
          <li key={c.sha}>
            <code>{c.sha.slice(0, 7)}</code><span dir="auto">{c.subject}</span>
            <span className="pm-why">{c.why ? '為什麼：' + c.why : <span className="pm-dim">為什麼：plan 任務沒寫</span>}</span>
            {c.files[0] && <span className="pm-at" title={c.files.join('\n')}>{c.files[0]}</span>}
          </li>
        ))}</ul>
      )}
      {more > 0 && <a className="pm-more" href={hrefPm('commits')}>另外 {more} 個 commit</a>}
    </section>
  );
}

export function SpendBox({ row, spend }: { row: TaskRow | null; spend: Spend | null }) {
  return (
    <section className="pm-sec" data-block="detail-spend" id="pm-ds" aria-labelledby="pm-s-h">
      <h3 id="pm-s-h">花費 <small>到目前</small><a href={hrefPm('spend')}>在花費表看</a></h3>
      <p><span className="pm-big">{tokText(row?.tokens)}</span> token</p>
      {!spend ? <span className="sk" /> : spend.stages.length === 0 ? <p className="pm-empty">還沒有各站的 token</p> : (
        <table className="pm-mx pm-sp">
          <caption className="sr-only">各站 token 與同專案已落地任務的中位數</caption>
          <thead><tr><th scope="col">站</th><th scope="col" className="num">token</th><th scope="col" className="num">同類中位數</th></tr></thead>
          <tbody>{spend.stages.map((s) => {
            // 沒有已落地任務在這站花過 token 時 lib/spend.js 的中位數是 0：0 不是可比的數字，照「沒有中位數」放 —。
            const m = spend.median?.[s.stage] || null;
            return (
              <tr key={s.stage} data-stage={s.stage} data-over={(m != null && s.tokens > m) || undefined}>
                <th scope="row">{s.stage}</th><td className="num">{tokText(s.tokens)}</td>
                <td className="num">{m == null ? <span className="pm-dim" title="還沒有已落地的同類任務">—</span> : tokText(m)}</td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
    </section>
  );
}

// absent：任務表讀到了卻沒有這一列（第 100 列之後，或從專案 tab 連進來）；more 是任務表的載入更多，沒有下一頁時是 null。
// err 在這裡也放一份：640 寬以下詳情整頁蓋住任務表，表尾那份看不到。
type Absent = { loaded: number; more: (() => void) | null; busy: boolean; err: string | null };

export function Detail({ id, row, onClose, absent }: { id: string; row: TaskRow | null; onClose(): void; absent?: Absent }) {
  const sid = row?.sessions[0] ?? (STAMP.test(id) ? null : id);
  const { data, error } = usePoll<ThreadPayload>(sid ? threadPath(sid) : null, 15000);
  const title = row?.title || id;
  return (
    <aside className="pm-detail" data-block="detail" aria-label="任務詳情">
      <div className="pm-dhead" data-block="detail-head">
        <nav aria-label="位置" className="pm-crumb">
          <button type="button" onClick={onClose}>任務</button><span aria-hidden="true">&gt;</span>
          <span aria-current="page" className="truncate" title={title}>{title}</span>
        </nav>
        <button type="button" className="pm-x" aria-label="關閉詳情" data-action="close-detail" onClick={onClose}>×</button>
        <h2 dir="auto">{title}</h2>
        {/* project 空（單 repo 任務）時連同它後面的 · 一起略過（station-122）；plan 與 stage 一定有字。 */}
        {row && <p className="pm-dim">{[row.project, 'plan ' + (row.planTotal ? row.planDone + '/' + row.planTotal : '—'), row.stage || '—'].filter(Boolean).join(' · ')}</p>}
        <Chain route={row?.route ?? []} stage={row?.stage || null} />
        <p className="pm-jump">
          <button type="button" onClick={() => jump('pm-th')}>需求線</button>
          <button type="button" onClick={() => jump('pm-dc')}>程式</button>
          <button type="button" onClick={() => jump('pm-ds')}>花費</button>
          {sid && <a href={hrefV3('task', sid, { tab: 'files' })} data-action="open-task-page">檔案、diff、對話、派工 ›</a>}
        </p>
      </div>
      {!row && absent && (
        <section className="pm-sec" data-block="detail-absent" role="status">
          <p className="pm-empty">{absent.more ? '這個任務不在已載入的 ' + absent.loaded + ' 列裡' : '任務表裡沒有這個任務'}</p>
          {absent.more && <button type="button" className="pm-btn" data-action="load-more" disabled={absent.busy} aria-busy={absent.busy || undefined} onClick={absent.more}>載入更多</button>}
          {absent.more && absent.err && <p role="alert">沒載到下一頁：{absent.err}</p>}
        </section>
      )}
      {!sid && absent ? null : error && !data ? (
        <section className="pm-sec" data-block="detail-thread" data-state="error"><h3>需求線</h3><p role="alert">讀不到需求線：{error}。15 秒後會自己再讀。</p></section>
      ) : !data ? (
        <section className="pm-sec" data-block="detail-thread" data-state="loading" aria-busy="true"><h3>需求線</h3><span className="sk" /><span className="sk" /></section>
      ) : (
        <>
          {error && <p className="pm-stale" role="alert">畫面是舊的：{error}。15 秒後會自己再讀。</p>}
          {sid && <GateBox key={data.gate?.question} row={row} sid={sid} thread={data} stale={!!error} />}<ThreadBox thread={data} /><CodeBox thread={data} />
        </>
      )}
      <SpendBox row={row} spend={data?.spend ?? null} />
    </aside>
  );
}
