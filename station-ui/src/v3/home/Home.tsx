// station-ui/src/v3/home/Home.tsx — v3 首頁（spec §4、mockup.html?frame=home）：等你決定｜在跑＋最近結束｜右欄。輪詢只讀 /station/v3/now.json（清掉另走 /station/v3/sessions 與 /clear-stale），一屏放完，放不下的收成「再 N 個」。
// Shell 由 main.tsx 包在外面：這頁的根是 screen 的第一個子元素，「再 N 個」用 useGateDrawer 開 Shell 的答題框。
import { CircleCheck, CircleX, Hand, LoaderCircle, Maximize2 } from 'lucide-react';
import { getJson, postForm, usePoll } from '../api';
import { useGateDrawer } from '../Shell';
import { askable } from '../gates';
import { GateAnswer } from '../task/GateAnswer';
import type { GateSummary, NowPayload, Row, SessionsPage } from '../types';
import { Cost, Dots, dur, endLabel, hhmm, Name, tip } from './bits';
import { Landed, QuotaBars, SpendBox, Stopped } from './Rail';
import './home.css';

export const CAPS = { waiting: 2, running: 8 };
const PL: [keyof NonNullable<GateSummary['plain']>, string][] = [['done', '做了什麼'], ['result', '結果'], ['decide', '要你決定'], ['risk', '風險']];

function Plain({ gate }: { gate: GateSummary }) {
  if (!gate.plain) return <p className="hm-basis" data-block="gate-basis"><span>依據</span><a href={'#/gate/' + gate.id} data-action="open-basis">{gate.basis[0]?.label ?? '關卡頁的報告'}</a></p>;
  const p = gate.plain;
  return <dl className="hm-plain" data-block="gate-basis">{PL.map(([k, w]) => p[k] && <div key={k}><dt>{w}</dt><dd className="clamp1" dir="auto" title={tip(p[k])}>{p[k]}</dd></div>)}</dl>;
}
function HeadGate({ gate, at }: { gate: GateSummary; at: number }) {
  const name = gate.task || '沒有任務名 · ' + gate.sid8;
  return (
    <article className="hm-gate" data-block="task-gate" aria-labelledby="gq-home">
      <header className="hm-gh">
        <Hand className="hm-hand" aria-label="等你決定" />
        <a className="hm-gate-t clamp2" dir="auto" href={'#/task/' + gate.id} data-action="open-task" title={tip(name)}>{name}</a>
        <a className="hm-ib" href={'#/gate/' + gate.id} data-action="expand-gate" title="展開成關卡頁看全文"><Maximize2 aria-hidden="true" /><span>全文</span></a>
      </header>
      <p className="hm-gmeta"><span>{gate.stage}{gate.next ? ' → ' + gate.next : ''}</span><span className="mono">{gate.sid8}</span><span className="hm-wait">等了 {dur(at - gate.askedAt)}</span></p>
      <h3 id="gq-home" className="hm-q clamp3" dir="auto" title={tip(gate.header + ' | ' + gate.question)}>{gate.question}</h3>
      <Plain gate={gate} />
      <GateAnswer gate={gate} compact />
    </article>
  );
}
function Waiting({ gates, at, onMore }: { gates: GateSummary[]; at: number; onMore(): void }) {
  const [head, ...rest] = gates;
  return (
    <section className="hm-col" data-block="list-waiting" data-job="first" aria-labelledby="h-wait" data-state={head ? undefined : 'empty'}>
      <h2 id="h-wait" className="hm-h"><Hand className="hm-hic wait" aria-hidden="true" /><span>等你決定</span><span className="hm-count">{gates.length}</span><span className="hm-hs">等最久的攤開在這裡答</span></h2>
      {!head ? <p className="hm-only">沒有人在等你。有 session 停在關卡時，等最久的那關會攤開在這裡，頂列鈴鐺也會跳數字。</p> : (
        <div className="hm-wbody">
          <HeadGate gate={head} at={at} />
          {rest.length > 0 && (
            <ul className="hm-rows" aria-label="其他在等你的關卡">
              {rest.slice(0, CAPS.waiting).map((g) => {
                const name = g.task || '沒有任務名 · ' + g.sid8;
                return (
                <li key={g.id}><a className="hm-row" href={'#/gate/' + g.id} data-action="open-task">
                  <Hand className="hm-eic warn" aria-label="等你" />
                  <span className="hm-t"><b className="clamp2" dir="auto" title={tip(name)}>{name}</b>
                    <small dir="auto" title={tip(g.header + ' | ' + g.question)}><span className="hm-stage">{g.stage}{g.next ? ' → ' + g.next : ''}</span><span className="hm-note">{g.question}</span></small></span>
                  <span className="hm-r hm-wait"><span className="sr-only">等了 </span>{dur(at - g.askedAt)}</span>
                </a></li>
              );})}
              {rest.length > CAPS.waiting && <li><button type="button" className="hm-more" data-action="open-gate" onClick={onMore}>再 {rest.length - CAPS.waiting} 個在等，開答題框看全部 ›</button></li>}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
function RunRow({ row }: { row: Row }) {
  const f = row.flags;
  const need = f.gate ? 'gate' : f.stuck ? 'stuck' : f.clash ? 'clash' : undefined;
  const flag = f.gate ? '等你' + (row.waitedMs != null ? ' ' + dur(row.waitedMs) : '') : f.stuck ? '卡住' : f.clash ? '撞檔' : '';
  const Icon = need ? Hand : LoaderCircle;
  return (
    <li><a className="hm-row" href={'#/task/' + row.id} data-action="open-task" data-need={need}>
      <Icon className={'hm-eic' + (need ? ' warn' : '')} aria-label={need ? flag : '在跑'} />
      <span className="hm-t"><Name row={row} />
        <small className={need ? 'warn' : undefined} title={tip([row.stage, flag, row.lastAnswer && '最後答 ' + row.lastAnswer].filter(Boolean).join(' · ') || row.sid8)}>
          {row.route.length > 0 && <Dots route={row.route} stage={row.stage} />}
          {row.stage && <span className="hm-stage">{row.stage}</span>}
          {row.task && <span className="mono hm-id">{row.sid8}</span>}
          {flag && <span className="hm-flag">{flag}</span>}
          {row.lastAnswer && <span className="hm-note">最後答 {row.lastAnswer}</span>}
        </small></span>
      <span className="hm-r"><span className="sr-only">花費 </span><Cost v={row.usd} /></span>
    </a></li>
  );
}
function Recent({ rows, at, ended }: { rows: Row[]; at: number; ended: number }) {
  return (
    <section className="hm-recent" data-block="recent-ended" aria-labelledby="h-recent">
      <h3 id="h-recent" className="hm-rh"><span>最近結束</span><a href="#/list?state=down" data-action="open-ended">已結束 {ended} 個</a></h3>
      <ul className="hm-rows hm-end" aria-label={'最近結束的 ' + rows.length + ' 個任務'}>
        {rows.map((r) => {
          const how = r.stage === 'land' ? '落地' : '停在 ' + (r.stage ?? '—');
          const where = r.project + (r.endedAt != null ? ' · ' + endLabel(r.endedAt, at) + ' 結束' : '');
          return (
            <li key={r.id}><a className="hm-row" href={'#/task/' + r.id} data-action="open-task">
              {r.stage === 'land' ? <CircleCheck className="hm-eic" aria-label="落地結束" /> : <CircleX className="hm-eic warn" aria-label={'停在 ' + (r.stage ?? '—')} />}
              <span className="hm-t"><Name row={r} /><small title={tip(how + ' · ' + where)}><span>{how}</span><span dir="auto">{where}</span></small></span>
              <span className="hm-r"><span className="sr-only">花費 </span><Cost v={r.usd} /></span>
            </a></li>
          );
        })}
      </ul>
    </section>
  );
}
function Running({ now }: { now: NowPayload }) {
  const run = now.running;
  return (
    <section className="hm-col" data-block="list-running" data-job="spot" aria-labelledby="h-run" data-state={run.length ? undefined : 'empty'}>
      <h2 id="h-run" className="hm-h"><LoaderCircle className="hm-hic" aria-hidden="true" /><span>在跑</span><a className="hm-count" href="#/list?state=live" data-action="list-sessions">{run.length}</a><span className="hm-hs">右邊是 session 花費</span></h2>
      <div className="hm-runbody">
        {run.length === 0 ? <p className="hm-only">沒有任務在跑。在任何專案打 /fankeel 開一個任務，它會出現在這裡。</p> : (
          <ul className="hm-rows hm-run" aria-label="在跑的 session">
            {run.slice(0, CAPS.running).map((r) => <RunRow key={r.id} row={r} />)}
            {run.length > CAPS.running && <li><a className="hm-more" href="#/list?state=live" data-action="open-list">再 {run.length - CAPS.running} 個在跑，在任務頁看全部 ›</a></li>}
          </ul>
        )}
        {run.length > 0 && run.length < 4 && now.stopped.n > 0 && <p className="hm-only"><span>只有 {run.length} 個在跑。</span><span>停了沒收的 {now.stopped.n} 個在右欄。</span></p>}
        <Recent rows={now.recent} at={now.at} ended={now.counts.down} />
      </div>
      <p className="hm-foot"><a href="#/list" data-action="open-tasks">在任務頁搜尋全部 {now.counts.all} 個 ›</a></p>
    </section>
  );
}
// 清掉：now.json 只帶停了幾個，所以 state=stale 的列一頁 100 讀完，每個 root POST 一次 /clear-stale（v2 Work.tsx:122 同一條；nonce 由 postForm 帶）
export async function clearStale(): Promise<string> {
  const roots = new Set<string>();
  let cursor: string | null = null;
  do {
    const q = new URLSearchParams({ limit: '100', state: 'stale' });
    if (cursor) q.set('cursor', cursor);
    const p: SessionsPage = await getJson<SessionsPage>('/station/v3/sessions?' + q.toString());
    for (const r of p.rows) roots.add(r.root);
    cursor = p.next;
  } while (cursor);
  const refused: string[] = [];
  for (const root of roots) {
    const r = await postForm('/clear-stale', { root });
    if (!r.ok) refused.push(r.status ? r.text.trim().split('\n')[0] : '連不上 station serve');
  }
  return refused.length ? '沒有全部清掉：' + refused[0] : '清掉了 ' + roots.size + ' 個專案裡停了沒收的 session';
}
export function HomeBody({ now, error, onMore }: { now: NowPayload; error: string | null; onMore(): void }) {
  return (
    <div className="hm" data-block="screen-home">
      <Waiting gates={askable(now.waiting)} at={now.at} onMore={onMore} />
      <Running now={now} />
      <aside className="hm-col hm-rail" data-block="home-rail" aria-label="額度、花費、落地、停了沒收">
        <QuotaBars quota={now.quota} />
        <SpendBox spend={now.spend} />
        <Landed {...now.landedToday} />
        <Stopped stopped={now.stopped} onClear={clearStale} />
        {error
          ? <p className="hm-fresh hm-stale" role="alert">這次沒讀到：{error}。畫面是 {hhmm(now.at)} 的舊的，每 3 秒會再讀一次。</p>
          : <p className="hm-fresh">{now.counts.all} 個 session 由伺服器算好 · {hhmm(now.at)} 更新</p>}
      </aside>
    </div>
  );
}
export default function Home() {
  const { data, error } = usePoll<NowPayload>('/station/v3/now.json');
  const drawer = useGateDrawer();
  if (data) return <HomeBody now={data} error={error} onMore={drawer.open} />;
  if (error) return <div className="hm" data-block="screen-home"><div className="hm-err" role="alert"><p>首頁沒讀到：{error}。</p><p>每 3 秒會自己再讀一次；鈴鐺和聊天裡的關卡連結照樣會出現。</p></div></div>;
  return <div className="hm" data-block="screen-home" aria-busy="true"><p className="hm-only">讀取中…</p></div>;
}
