// station-ui/src/components/Session.tsx — session 詳情 #/s/<id>（design F2；mockup-session.html 的 session-ask、session-head、session-kpi、session-cards）。
// 關卡不在這頁回答（F1 在關卡頁）；這頁說這個任務做到哪、為什麼停、花多少，並可停掉它（POST /station/stop）。#/s/<id>/<tab> 畫分頁全文。
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Bot, ChevronRight, CircleAlert, CircleCheck, History, MessagesSquare, RefreshCw, Square, TriangleAlert, X } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { DispatchRows, SessionCost, SessionDispatch, SessionTalk, SessionTimeline, TalkRecent, TimelineRows } from '@/components/SessionTabs';
import '@/components/GatePage';
import { registerWorkTab } from '@/lib/worktabs';
import { costByStage, detailOf, detailUrl, dollars, talkOutline, type Detail, type TalkPage } from '@/lib/detail';
import { getJson, getText, type Got } from '@/lib/fetch';
import { isWaiting, usd, waitedLabel, type Session as Row } from '@/lib/model.js';
import { dur, median } from '@/lib/format';
import { hrefOf, type PageProps } from '@/lib/route';
import { stopWhy } from '@/lib/phoneWhy';
import './Session.css';

type StageWin = { stage: string; from: number; to: number; usd?: number | null; waited?: number | null };
// card.md 的做到了沒、還欠（handoff-sweep R15，lib/gatepage.js parseCardMd）；舊卡沒有這兩節，是 undefined 或 null。
type CardPromise = { r: string; state: 'run' | 'commit' | 'none' | 'cut'; text: string; evidence: string };
type CardOwe = { who: 'you' | 'agent'; text: string; link: string | null };
type TaskRecord = { dir: string; files: string[]; error: string | null; answers: Record<string, { head: string; answer: string; more: number }>;
  card: { ask: string; decide: string; stops: { stage: string; mins: number | null; usd: number | null; report: string | null }[]; commits: { sha: string; subject: string }[]; files: string[];
    promises?: CardPromise[] | null; promisesError?: string | null; owed?: CardOwe[] | null } | null };
const PROMISE_WORD: Record<CardPromise['state'], string> = { run: '有實跑', commit: '只有 commit', none: '沒做', cut: '劃掉' };
type Intercepts = { total?: number; error?: string; byRule?: { hook: string; rule: string; n: number }[]; recent?: { at: string; hook: string; rule: string; digest: string; decision: string }[] };
type SessionRow = Row & {
  route?: string[]; started?: string | null; model?: string | null; effort?: string | null; account?: string | null;
  usd?: number; agentUsd?: number; agents?: number; stages?: StageWin[]; hasDetail?: boolean;
  taskRecord?: TaskRecord | null; intercepts?: Intercepts | null;
};
const AT_WORD = { done: '走完', now: '目前', todo: '還沒到' } as const;
const pad = (n: number) => String(n).padStart(2, '0');
const hm = (ms: number) => pad(new Date(ms).getHours()) + ':' + pad(new Date(ms).getMinutes());
const stagesOf = (s: SessionRow): StageWin[] =>
  (Array.isArray(s.stages) ? s.stages : []).filter((g) => Number.isFinite(g.from) && Number.isFinite(g.to) && g.to >= g.from);
// 這個專案每一站的中位耗時：同專案其他 session 在那一站的窗加總（mockup-session.html step-med）。
export function stageMedians(rows: SessionRow[], s: SessionRow): Map<string, number> {
  const by = new Map<string, number[]>();
  for (const r of rows) {
    if (r.id === s.id || r.project !== s.project) continue;
    const per = new Map<string, number>();
    for (const g of stagesOf(r)) per.set(g.stage, (per.get(g.stage) ?? 0) + g.to - g.from);
    for (const [k, v] of per) by.set(k, [...(by.get(k) ?? []), v]);
  }
  return new Map([...by].map(([k, v]) => [k, median(v) ?? 0]));
}
export type StepView = { name: string; at: keyof typeof AT_WORD; took: number | null; med: number | null; usd: number | null; over: boolean };
export function stepViews(s: SessionRow, med: Map<string, number>): StepView[] {
  const route = Array.isArray(s.route) ? s.route : [];
  const cur = s.stage ? route.indexOf(s.stage) : -1;
  const wins = stagesOf(s);
  return route.map((name, i) => {
    const mine = wins.filter((g) => g.stage === name);
    const took = mine.length ? mine.reduce((n, g) => n + g.to - g.from, 0) : null;
    const cost = mine.some((g) => typeof g.usd === 'number') ? mine.reduce((n, g) => n + (g.usd ?? 0), 0) : null;
    const m = med.get(name) ?? null;
    return { name, at: i < cur ? 'done' : i === cur ? 'now' : 'todo', took, med: m, usd: cost, over: took !== null && m !== null && took > m };
  });
}
const whereOf = (s: SessionRow) => {
  const route = Array.isArray(s.route) ? s.route : [];
  const cur = s.stage ? route.indexOf(s.stage) : -1;
  return (s.stage ?? '') + (cur >= 0 ? ' ' + (cur + 1) + '/' + route.length : '');
};
// 手機（≤ 640px）一次只給一塊（design §1；mockup-session.html session-tabs），其餘帶 hidden。
const PHONE = '(max-width: 640px)';
function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const m = window.matchMedia(PHONE);
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}
const waitedText = (w: string | null) => (w ? w.replace(/^等了/, '已等') : null);
const Sk = ({ w, h }: { w: string; h: number }) => <span className="sd-sk" style={{ inlineSize: w, blockSize: h }} />;
function Err({ title, why, next, retry, onRetry }: { title: string; why: string; next: string; retry: string; onRetry(): void }) {
  return (
    <div role="alert" className="sd-err">
      <CircleAlert className="size-4 sd-err-ic" aria-hidden="true" />
      <div className="sd-err-body"><p><b>{title}</b>{why}</p>{next && <p className="sd-muted">{next}</p>}</div>
      <Button variant="outline" size="sm" data-action="retry" onClick={onRetry}><RefreshCw className="size-4" aria-hidden="true" />{retry}</Button>
    </div>
  );
}

type Ask = { items: { text: string; href?: string; action?: string }[]; empty?: string };
function askOf(s: SessionRow, now: number, step: StepView | undefined, stoppedAt: number | null): Ask {
  if (isWaiting(s)) {
    const w = typeof s.gateAt === 'number' ? waitedLabel(now - s.gateAt) : null;
    return { items: [{ text: (s.stage ?? '') + ' 關卡等你回答' + (w ? '，' + w : ''), href: hrefOf('work', s.id, 'gate'), action: 'answer' }] };
  }
  if (s.state === 'live' && !stoppedAt && step && step.over && step.took !== null && step.med !== null) {
    return { items: [{ text: step.name + ' 已 ' + dur(step.took) + '（中位 ' + dur(step.med) + '）：看經過，決定要不要停它', href: hrefOf('work', s.id, 'trail'), action: 'see-why' }] };
  }
  if (stoppedAt || s.state === 'down') return { items: [], empty: '沒有要你處理的：這個 session 已停止，任務留在 ' + whereOf(s) };
  return { items: [] };
}

type Stop = { kind: 'idle' } | { kind: 'open' } | { kind: 'busy' } | { kind: 'refused'; why: string };
function StopControl({ s, nonce, onStopped }: { s: SessionRow; nonce?: string; onStopped(at: number): void }) {
  const [st, setSt] = useState<Stop>({ kind: 'idle' });
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const open = st.kind !== 'idle';
  useEffect(() => {
    if (st.kind === 'open') cancel.current?.focus();
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setSt((x) => (x.kind === 'busy' ? x : { kind: 'idle' })); };
    document.addEventListener('click', away);
    return () => document.removeEventListener('click', away);
  }, [st.kind, open]);
  const close = () => (setSt({ kind: 'idle' }), btn.current?.focus());
  const confirm = async () => {
    setSt({ kind: 'busy' });
    const r = await fetch('/station/stop', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({ session: s.id, nonce: nonce ?? '' }) }).catch(() => null);
    const body = r ? ((await r.json().catch(() => null)) as { ok?: boolean; reason?: string } | null) : null;
    if (r && r.ok && body && body.ok) return void (setSt({ kind: 'idle' }), onStopped(Date.now()));
    setSt({ kind: 'refused', why: stopWhy(r ? r.status : 0, body?.reason ?? '') });
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open && st.kind !== 'busy') (e.preventDefault(), close()); };
  return (
    <div ref={wrap} className="sd-stop" data-block="session-stop" onKeyDown={onKey}>
      <Button ref={btn} variant="outline" data-action="stop-session" aria-haspopup="dialog" aria-expanded={open} aria-controls="sd-stop-pop"
        onClick={() => (open ? close() : setSt({ kind: 'open' }))}><Square className="size-4" aria-hidden="true" />停止 session</Button>
      {open && (
        <div className="sd-stop-pop" id="sd-stop-pop" role="dialog" aria-labelledby="sd-stop-h">
          <p className="sd-stop-h" id="sd-stop-h">停止「<span dir="auto">{s.task || '（未命名）'}</span>」？</p>
          <p className="sd-muted">正在跑的指令會被中斷，派出去的 agent 一起停。任務卡與已經 commit 的東西留著，任務停在 {whereOf(s)}；停了就收不回來，要接著做得在專案裡再打 /fankeel。</p>
          {st.kind === 'refused' && <p role="alert" className="sd-stop-err"><CircleAlert className="size-4" aria-hidden="true" />沒停下來：{st.why}</p>}
          <div className="sd-stop-acts">
            <Button ref={cancel} variant="outline" data-action="stop-cancel" disabled={st.kind === 'busy'} onClick={close}>不要停</Button>
            <Button variant="outline" className="sd-stop-go" data-action="stop-confirm" disabled={st.kind === 'busy'} aria-busy={st.kind === 'busy' || undefined}
              onClick={() => void confirm()}><Square className="size-4" aria-hidden="true" />{st.kind === 'busy' ? '停止中…' : '停止這個 session'}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Head({ s, steps, stoppedAt, nonce, onStopped }: { s: SessionRow; steps: StepView[]; stoppedAt: number | null; nonce?: string; onStopped(at: number): void }) {
  const started = s.started ? Date.parse(s.started) : NaN;
  const down = stoppedAt !== null || s.state === 'down';
  const now = steps.find((x) => x.at === 'now');
  const said = 'route：' + (now ? '第 ' + (steps.indexOf(now) + 1) + ' 站 ' + now.name + '，共 ' + steps.length + ' 站' : '不在 route 上');
  return (
    <section data-block="session-head" className="sd-head" aria-labelledby="sd-title">
      <div className="sd-head-main">
        <div className="sd-head-title">
          <nav aria-label="位置" className="sd-crumbs">
            <a className="sd-link-quiet" data-action="back-now" href={hrefOf('now')}>現在</a>
            <ChevronRight className="size-4 sd-crumb-sep" aria-hidden="true" /><span aria-current="page">session 詳情</span>
          </nav>
          <h1 id="sd-title" tabIndex={-1} className="sd-h1" dir="auto">{s.task || '（未命名）'}</h1>
          <p className="sd-meta">
            {s.project && <span className="sd-chip" dir="auto">{s.project}</span>}
            <code className="sd-code">{s.id.slice(0, 8)}</code>
            {s.model && <span>{s.model + (s.effort ? ' · ' + s.effort : '')}</span>}
            {s.account && <span className="sd-chip">{s.account}</span>}
            {Number.isFinite(started) && <span>開始於 <span className="tabular-nums">{hm(started)}</span></span>}
            <span>route 各站：耗時 / 這個專案這站的中位 · 花費</span>
          </p>
        </div>
        {down ? <span className="sd-chip" data-tone="stop"><Square className="size-4" aria-hidden="true" />已停止{stoppedAt ? ' · ' + hm(stoppedAt) : ''}</span>
          : s.state === 'live' ? <StopControl s={s} nonce={nonce} onStopped={onStopped} /> : null}
      </div>
      {steps.length > 0 && (
        <ol data-block="session-route" className="sd-route" aria-label={said}>
          {steps.map((st) => (
            <li key={st.name} className="sd-step" data-at={st.at} data-over={st.over ? '' : undefined}>
              <span className="sd-step-name">{st.name}<span className="sr-only">（{AT_WORD[st.at]}）</span></span>
              <span className="sd-step-t tabular-nums">
                {st.over && <><TriangleAlert className="size-3 sd-warn-ic" aria-hidden="true" /><span className="sr-only">超過中位，</span></>}
                <b>{st.took === null ? '—' : dur(st.took)}</b>
                {st.med !== null && <span className="sd-muted">{' / ' + dur(st.med)}</span>}
                {st.usd !== null && <span className="sd-muted">{' · ' + usd(st.usd)}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Kpis({ s, now, step, down }: { s: SessionRow; now: number; step: StepView | undefined; down: boolean }) {
  const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);
  const upd = Number(s.updated);
  const quiet = Number.isFinite(upd) ? now - upd : null;
  let run = 0;
  const spark = stagesOf(s).map((g) => (run += g.usd ?? 0));
  const state = down ? { value: '已停止', sub: '任務留在 ' + whereOf(s) }
    : isWaiting(s) ? { value: '等你回答', sub: waitedText(typeof s.gateAt === 'number' ? waitedLabel(now - s.gateAt) : null) ?? '' }
    : { value: quiet !== null ? dur(quiet) : '—', sub: '沒動靜' + (Number.isFinite(upd) ? '：最後一次更新在 ' + hm(upd) : '') };
  return (
    <div data-block="session-kpi" className="sd-kpis" aria-label="這個 session 的四個數字：狀態、本站耗時、花費、派工">
      <KpiTile label="狀態" value={state.value} sub={state.sub} tone={!down && isWaiting(s) ? 'warn' : undefined} />
      <KpiTile label="本站耗時" value={step && step.took !== null ? dur(step.took) : '—'} tone={step?.over ? 'warn' : undefined} emphasis={step?.over}
        sub={step && step.med !== null ? '中位 ' + dur(step.med) + (step.over && step.took !== null ? '，多 ' + dur(step.took - step.med) : '') : '這個專案還沒有這站的中位'} />
      <KpiTile label="花費" value={(cost > 0 && usd(cost)) || '—'} sub={'主 session ' + usd(s.usd ?? 0) + ' · 派工 ' + usd(s.agentUsd ?? 0)} spark={spark.length > 1 ? spark : undefined} />
      <KpiTile label="派工" value={typeof s.agents === 'number' ? s.agents + ' 個 agent' : '—'} sub={(s.running ?? 0) + ' 在跑'} />
    </div>
  );
}

function Cards({ s, detail, retry, now, off }: { s: SessionRow; detail: Got<Detail> | null; retry(): void; now: number; off(k: string): boolean }) {
  const d = detail && detail.ok ? detail.data : null;
  const body = (draw: (x: Detail) => ReactNode) => needDetail(s, detail, retry, draw);
  return (
    <div data-block="session-cards" className="sd-cards">
      <div data-pane="timeline" id="sd-pane-timeline" hidden={off('timeline')}>
        <ToolCard title="經過" block="session-timeline" count={d ? (d.events || []).length : undefined} more={hrefOf('work', s.id, 'trail')} scroll>
          {body((x) => <TimelineRows detail={x} now={now} />)}
        </ToolCard>
      </div>
      <div data-pane="talk" id="sd-pane-talk" hidden={off('talk')}>
        <ToolCard title="對話" block="session-talk" count={d ? talkOutline(d).length : undefined} more={hrefOf('work', s.id, 'chat')} scroll>
          {body((x) => <TalkRecent detail={x} />)}
        </ToolCard>
      </div>
      <div data-pane="dispatch" id="sd-pane-dispatch" hidden={off('dispatch')}>
        <ToolCard title="派工" block="session-dispatch" count={d ? (d.rows || []).length : undefined} more={hrefOf('work', s.id, 'dispatch')}>
          {body((x) => <DispatchRows detail={x} now={now} />)}
        </ToolCard>
      </div>
    </div>
  );
}

function NotFound({ id }: { id: string }) {
  return (
    <section data-block="session-head" data-state="empty" className="sd-head" aria-labelledby="sd-title">
      <h1 id="sd-title" className="sd-h1">找不到這個 session</h1>
      <p className="sd-muted sd-p">registry 裡沒有 <code className="sd-code">{id.slice(0, 8)}</code>：可能在 30 天前就結束、紀錄已清掉。到工作頁的 Sessions 用任務名稱找。</p>
      <a className="sd-link" href={hrefOf('work')}>到工作頁找</a>
    </section>
  );
}

function NoData({ load, reload }: Pick<PageProps, 'load' | 'reload'>) {
  if (!load.error) {
    return (
        <section data-block="session-head" data-state="loading" aria-busy="true" className="sd-head">
          <div className="sd-sk-col">
            <Sk w="120px" h={12} /><Sk w="360px" h={24} /><Sk w="280px" h={16} />
            <div className="sd-sk-row">{[0, 1, 2, 3, 4, 5].map((i) => <Sk key={i} w="64px" h={16} />)}</div>
          </div>
          <span className="sr-only">讀取中</span>
        </section>
    );
  }
  return (
    <section data-block="session-head" data-state="error" className="sd-head">
      <Err title="讀不到 session 資料：" why={load.error.why} next={load.error.next} retry="重新讀取 session" onRetry={reload} />
    </section>
  );
}

const TABS = [['timeline', '經過'], ['cost', '花費'], ['dispatch', '派工'], ['talk', '對話'], ['card', '任務卡']] as const;
type TabKey = (typeof TABS)[number][0];
const tabOf = (p: string | undefined): TabKey => TABS.find(([k]) => k === p)?.[0] ?? 'timeline';
const NO_ROW = '細節檔裡沒有這個 session';
const when = (at: string) => (Number.isFinite(Date.parse(at)) ? hm(Date.parse(at)) : '—');

// 細節檔是兩句（lib/station.js:1280-1281），不能用 getScript：先拿文字，再由 B2 的 detailOf 取出這個 id 那一筆。
function useDetail(id: string, has: boolean, updated: unknown) {
  const [got, setGot] = useState<{ id: string; got: Got<Detail> } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let alive = has;
    if (has) {
      void getText(detailUrl(id)).then((r) => {
        const d = r.ok ? detailOf(r.data, id) : null;
        const g: Got<Detail> = !r.ok ? r : d ? { ok: true, data: d } : { ok: false, status: 200, why: NO_ROW };
        if (alive) setGot({ id, got: g });
      });
    }
    return () => { alive = false; };
  }, [id, has, String(updated), round]);
  return [has && got && got.id === id ? got.got : null, () => setRound((n) => n + 1)] as const;
}
type TalkFail = { from: number; status: number; why: string };
// 對話的每一輪不在細節檔裡：第一次開對話分頁時讀 /station/talk/<id>?from=0（scripts/station.js:751,804），
// onMore 從已有的輪數接著讀、接在後面。404 是沒有 transcript：留 null，SessionTalk 改從 detail.events 列；
// 其他失敗記在 fail（已讀到的輪數照留著），由對話分頁的警示重讀。
function useTalk(id: string, on: boolean) {
  const [held, setHeld] = useState<{ id: string; page: TalkPage | null; fail: TalkFail | null } | null>(null);
  // The id whose read is out: a read still out for the session left behind must not block or overwrite this one.
  const busy = useRef<string | null>(null);
  const mine = held && held.id === id ? held : null;
  const page = mine ? mine.page : null;
  const load = (from: number) => {
    if (busy.current === id) return;
    busy.current = id;
    void getJson<TalkPage>('/station/talk/' + encodeURIComponent(id) + '?from=' + from).then((r) => {
      if (busy.current !== id) return;
      busy.current = null;
      setHeld((h) => {
        const had = h && h.id === id ? h.page : null;
        if (!r.ok) return { id, page: had, fail: r.status === 404 ? null : { from, status: r.status, why: r.why } };
        return { id, page: had && from > 0 ? { ...r.data, turns: had.turns.concat(r.data.turns) } : r.data, fail: null };
      });
    });
  };
  useEffect(() => {
    if (on && !page) load(0);
  }, [id, on]);
  const fail = mine ? mine.fail : null;
  return [page, page && page.turns.length < page.total ? () => load(page.turns.length) : undefined, fail, fail ? () => load(fail.from) : undefined] as const;
}
/** 對話的全文與讀取失敗的警示：舊頁的對話分頁與工作頁的對話分頁共用。 */
function TalkPanel({ s, d, now, talk, onMore, talkFail, reTalk }: { s: SessionRow; d: Detail; now: number; talk: TalkPage | null; onMore?(): void; talkFail: TalkFail | null; reTalk?(): void }) {
  return (
    <>
      {talkFail && reTalk && (
        <Err title="對話讀不到：" why={'/station/talk/' + s.id.slice(0, 8) + '?from=' + talkFail.from + ' ' + (talkFail.status ? '回 ' + talkFail.status : '沒有回應') + '（' + talkFail.why + '）。'}
          next={talkFail.from > 0 ? '已讀到的輪數照留著，可以現在重讀。' : '先列細節檔裡的提示與關卡，可以現在重讀。'} retry="重新讀取對話" onRetry={reTalk} />
      )}
      <SessionTalk detail={d} now={now} talk={talk} onMore={onMore} />
    </>
  );
}
function InterceptsBlock({ m }: { m: Intercepts | null | undefined }) {
  return (
    <section data-block="intercepts" className="sd-sec" aria-labelledby="ic-h">
      <h3 id="ic-h" className="sd-h3">攔截 <span className="sd-muted tabular-nums">{m && !m.error ? String(m.total ?? 0) : '—'}</span></h3>
      {!m ? <p className="sd-muted">這份資料還沒帶攔截紀錄。</p>
        : m.error ? <p role="alert">攔截日誌讀不到（<code className="sd-code">{m.error}</code>）；這段時間的攔截沒有算進來，其他內容照常。</p>
        : !m.total ? <p className="sd-muted">沒有攔截：hook 每攔下一次 tool call 就記一行，這個 session 到現在一行也沒有。</p>
        : (
          <>
            <div className="sd-scroll">
              <table className="sd-table">
                <caption className="sr-only">依 hook 與 rule 的攔截次數</caption>
                <thead><tr><th scope="col">hook</th><th scope="col">rule</th><th scope="col" className="sd-num">次數</th></tr></thead>
                <tbody>{(m.byRule ?? []).map((r) => <tr key={r.hook + r.rule}><td>{r.hook}</td><td><code className="sd-code">{r.rule}</code></td><td className="sd-num tabular-nums">{r.n}</td></tr>)}</tbody>
              </table>
            </div>
            <ol className="sd-list" aria-label="最近 10 條，新的在上">
              {(m.recent ?? []).slice(0, 10).map((r, i) => <li key={i} title={r.digest}><span className="tabular-nums">{when(r.at)}</span> {r.hook} · {r.rule} <code className="sd-code">{r.digest}</code> {r.decision}</li>)}
            </ol>
          </>
        )}
    </section>
  );
}

function CardTab({ s }: { s: SessionRow }) {
  const rec = s.taskRecord ?? null;
  if (rec && rec.error) return <p role="alert" className="sd-empty">讀不到這個任務的紀錄（<code className="sd-code">{rec.dir}</code>：{rec.error}）。頁面 3 秒後會自己再讀。</p>;
  const c = rec ? rec.card : null;
  const stops = c && c.stops.length ? c.stops.map((x) => ({ ...x, run: false })) : stagesOf(s).map((g) => {
    const run = s.state === 'live' && g.stage === s.stage;
    return { stage: g.stage, mins: run ? null : Math.round((g.to - g.from) / 60e3), usd: typeof g.usd === 'number' ? g.usd : null,
      report: rec && rec.files.includes(g.stage + '.md') ? g.stage + '.md' : null, run };
  });
  const href = (f: string | null) => (rec && f ? '/station/page/' + encodeURIComponent(s.id) + '/' + rec.dir + '/' + encodeURIComponent(f) : null);
  return (
    <div className="sd-card-tab">
      <dl className="sd-kv-col">
        <div><dt>要求</dt><dd dir="auto">{(c && c.ask) || s.task || '（未命名）'}</dd></div>
        <div><dt>決定</dt><dd>{c && c.decide ? <span dir="auto">{c.decide}</span> : <><Missing /> <span className="sd-muted">design 關卡回答後寫在這裡</span></>}</dd></div>
      </dl>
      {c && (c.promises || c.promisesError) && (
        <section data-block="card-promises" aria-label="做到了沒">
          <h3 className="text-sm font-semibold">做到了沒</h3>
          {c.promisesError ? <p className="sd-muted" dir="auto">讀不到承諾的證據：{c.promisesError}</p>
            : c.promises && c.promises.length ? <ol className="sd-list">{c.promises.map((x) => <li key={x.r}><span className="sd-stage">{PROMISE_WORD[x.state]}</span> <code className="sd-code">{x.r}</code> <span dir="auto">{x.text}</span> <span className="sd-muted">{x.evidence}</span></li>)}</ol>
            : <p className="sd-muted">這個任務沒有列出承諾</p>}
        </section>
      )}
      {c && c.owed && (
        <section data-block="card-owed" aria-label="還欠">
          <h3 className="text-sm font-semibold">還欠</h3>
          {c.owed.length ? <ol className="sd-list">{c.owed.map((o, i) => <li key={i}><b>{o.who === 'you' ? '你' : 'agent'}</b> <span dir="auto">{o.text}</span>{o.link && <> <span className="sd-muted">{o.link}</span></>}</li>)}</ol>
            : <p className="sd-muted">沒有還欠</p>}
        </section>
      )}
      <div className="sd-scroll">
        <table className="sd-table">
          <caption className="sr-only">每一站</caption>
          <thead><tr><th scope="col">stage</th><th scope="col" className="sd-num">耗時</th><th scope="col">關卡回答</th><th scope="col" className="sd-num">花費</th><th scope="col">報告</th></tr></thead>
          <tbody>
            {stops.map((x) => {
              const a = rec ? rec.answers[x.stage] : undefined;
              const h = href(x.report);
              return (
                <tr key={x.stage}>
                  <td><span className="sd-stage">{x.stage}</span></td>
                  <td className="sd-num tabular-nums">{x.run ? '進行中' : x.mins === null ? <Missing /> : dur(x.mins * 60e3)}</td>
                  <td dir="auto">{a ? a.answer : x.run && isWaiting(s) ? <span className="sd-muted">等你回答</span> : <Missing />}</td>
                  <td className="sd-num tabular-nums">{x.usd === null ? <Missing /> : usd(x.usd)}</td>
                  <td>{h ? <a className="sd-link" href={h}>{x.report}</a> : <Missing />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="sd-muted">commit {c ? c.commits.length : 0} · 改了的檔 {c ? c.files.length : 0}{c && c.commits.length ? '' : '：build 開始提交後，這裡由新到舊列出。'}</p>
      {c && c.commits.length > 0 && <ol className="sd-list">{c.commits.map((x) => <li key={x.sha}><code className="sd-code">{x.sha.slice(0, 7)}</code> <span dir="auto">{x.subject}</span></li>)}</ol>}
    </div>
  );
}

type BodyProps = { s: SessionRow; tab: TabKey; detail: Got<Detail> | null; retry(): void; talk: TalkPage | null; onMore?(): void;
  talkFail: TalkFail | null; reTalk?(): void; now: number; go(hash: string): void };

// mockup.html:429-432: each detail tab carries its count once the detail is read.
function countOf(k: TabKey, d: Detail, talk: TalkPage | null): ReactNode {
  if (k === 'timeline') return (d.events || []).length;
  if (k === 'dispatch') return (d.rows || []).length;
  if (k === 'talk') return talk ? talk.total : talkOutline(d).length;
  const c = costByStage(d);
  return c.priced ? dollars(c.total) : <Missing />;
}

function needDetail(s: SessionRow, detail: Got<Detail> | null, retry: () => void, draw: (d: Detail) => ReactNode): ReactNode {
  if (!s.hasDetail) return <p className="sd-empty">這台機器上沒有這個 session 的 transcript，經過、派工、花費與對話讀不到。到跑它的那台機器開測站就看得到。</p>;
  if (!detail) return <p className="sd-empty" role="status" aria-busy="true">讀取細節…</p>;
  if (!detail.ok) {
    return (
      <div role="alert" className="sd-empty">
        <p>細節讀不到（{detail.why}）。</p>
        <Button variant="outline" size="sm" data-action="retry-detail" onClick={retry}>重新讀取細節</Button>
      </div>
    );
  }
  return draw(detail.data);
}

function SessionBody({ s, tab, detail, retry, talk, onMore, talkFail, reTalk, now, go }: BodyProps) {
  const tabs = useRef<(HTMLAnchorElement | null)[]>([]);
  const open = (i: number) => (go(hrefOf('session', s.id, TABS[i][0])), tabs.current[i]?.focus());
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = TABS.length;
    const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j >= 0) (e.preventDefault(), open(j));
  };
  const busy = Boolean(s.hasDetail && !detail);
  const failed = Boolean(s.hasDetail && detail && !detail.ok);
  const need = (draw: (d: Detail) => ReactNode) => needDetail(s, detail, retry, draw);
  const panel = tab === 'cost' ? need((d) => <SessionCost detail={d} />)
    : tab === 'dispatch' ? need((d) => <SessionDispatch detail={d} now={now} />)
    : tab === 'talk' ? need((d) => <TalkPanel s={s} d={d} now={now} talk={talk} onMore={onMore} talkFail={talkFail} reTalk={reTalk} />)
    : tab === 'card' ? <CardTab s={s} />
    : <>{need((d) => <SessionTimeline detail={d} now={now} />)}<InterceptsBlock m={s.intercepts} /></>;
  return (
    <section data-block="session-tabs" className="sd-tabs" aria-label="session 的紀錄">
      <div role="tablist" aria-label="session 的分頁" className="sd-tablist">
        {TABS.map(([k, label], i) => (
          <a key={k} ref={(el) => { tabs.current[i] = el; }} role="tab" id={'tab-' + k} aria-controls={'panel-' + k}
            aria-selected={k === tab} tabIndex={k === tab ? 0 : -1} href={hrefOf('session', s.id, k)} className="sd-tab"
            aria-busy={(k !== 'card' && busy) || undefined} data-error={k !== 'card' && failed ? '' : undefined}
            onClick={(e) => (e.preventDefault(), open(i))} onKeyDown={(e) => onKey(e, i)}>
            {label}{k !== 'card' && failed && <span className="sd-tab-n">讀取失敗</span>}
            {k !== 'card' && detail && detail.ok && <span className="sd-tab-n tabular-nums">{countOf(k, detail.data, talk)}</span>}
          </a>
        ))}
      </div>
      <div role="tabpanel" id={'panel-' + tab} aria-labelledby={'tab-' + tab} data-block={'session-' + tab} className="sd-panel">{panel}</div>
    </section>
  );
}

export function Session({ data, load, now, route, go, reload }: PageProps) {
  const id = route.parts[0] ?? '';
  const sessions = (data?.sessions ?? []) as SessionRow[];
  const s = sessions.find((x) => x.id === id) ?? null;
  const tab = route.parts[1] ? tabOf(route.parts[1]) : null;
  const [stopped, setStopped] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const phone = usePhone();
  const [pane, setPane] = useState('kpi');
  const off = (k: string) => phone && pane !== k;
  const [detail, retry] = useDetail(id, Boolean(s && s.hasDetail), s ? s.updated : null);
  const [talk, more, talkFail, reTalk] = useTalk(id, Boolean(s && s.hasDetail) && tab === 'talk');
  if (!s) {
    return (
      <div data-block="session-detail" className="sd-detail">
        {load.hasData && !load.error ? <NotFound id={id} /> : <NoData load={load} reload={reload} />}
      </div>
    );
  }
  const steps = stepViews(s, stageMedians(sessions, s));
  const step = steps.find((x) => x.at === 'now');
  const at = stopped[s.id] ?? null;
  const ask = askOf(s, now, step, at);
  const onStopped = (t: number) => {
    setStopped((m) => ({ ...m, [s.id]: t }));
    setToast(s.id);
    reload();
    window.setTimeout(() => document.getElementById('sd-title')?.focus(), 0);
  };
  return (
    <div data-block="session-detail" className="sd-detail">
      <div data-block="session-ask"><AskBanner items={ask.items} empty={ask.empty} /></div>
      <Head s={s} steps={steps} stoppedAt={at} nonce={data?.nonce} onStopped={onStopped} />
      {tab ? (
        <SessionBody s={s} tab={tab} detail={detail} retry={retry} talk={talk} onMore={more} talkFail={talkFail} reTalk={reTalk} now={now} go={go} />
      ) : (
        <>
          {phone && (
            <SegTabs block="session-tabs" active={pane} onPick={setPane}
              tabs={[{ key: 'kpi', label: '概要' }, { key: 'timeline', label: '經過' }, { key: 'talk', label: '對話' }, { key: 'dispatch', label: '派工', count: s.agents }]} />
          )}
          <div data-pane="kpi" id="sd-pane-kpi" hidden={off('kpi')}>
            <Kpis s={s} now={now} step={step} down={at !== null || s.state === 'down'} />
          </div>
          <Cards s={s} detail={detail} retry={retry} now={now} off={off} />
        </>
      )}
      {toast === s.id && at !== null && (
        <div data-block="toast-stop" className="sd-toast" role="status" aria-live="polite">
          <CircleCheck className="size-4" aria-hidden="true" />
          <p className="sd-toast-t"><span>已停止「{s.task || '（未命名）'}」</span><span className="sd-muted">任務留在 {whereOf(s)}；要接著做，在專案裡再打 /fankeel。</span></p>
          <button type="button" className="sd-toast-x" data-toast-close aria-label="關閉通知" onClick={() => setToast(null)}><X className="size-4" aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}

type TabArgs = { s: Row; p: PageProps };

/** 工作 › 經過（spec §3）：時間軸，下面是攔截。 */
export function TrailTab({ s, p }: TabArgs) {
  const r = s as SessionRow;
  const [detail, retry] = useDetail(r.id, Boolean(r.hasDetail), r.updated);
  return (
    <div data-block="work-trail" className="sd-panel max-sm:px-4">
      {needDetail(r, detail, retry, (d) => <SessionTimeline detail={d} now={p.now} />)}
      <InterceptsBlock m={r.intercepts} />
    </div>
  );
}

/** 工作 › 派工：依花費排、最貴標亮，點一列看 prompt 與步驟（SessionDispatch）。 */
export function DispatchTab({ s, p }: TabArgs) {
  const r = s as SessionRow;
  const [detail, retry] = useDetail(r.id, Boolean(r.hasDetail), r.updated);
  return <div data-block="work-dispatch" className="sd-panel max-sm:px-4">{needDetail(r, detail, retry, (d) => <SessionDispatch detail={d} now={p.now} />)}</div>;
}

/** 工作 › 對話：分頁開了才讀 /station/talk/<id>；404（沒有 transcript 的全文）就從細節檔列提示與關卡。 */
export function ChatTab({ s, p }: TabArgs) {
  const r = s as SessionRow;
  const has = Boolean(r.hasDetail);
  const [detail, retry] = useDetail(r.id, has, r.updated);
  const [talk, more, talkFail, reTalk] = useTalk(r.id, has);
  return (
    <div data-block="work-chat" className="sd-panel">
      {needDetail(r, detail, retry, (d) => <TalkPanel s={r} d={d} now={p.now} talk={talk} onMore={more} talkFail={talkFail} reTalk={reTalk} />)}
    </div>
  );
}

// 工作頁中央分頁照註冊的順序排（spec §3：diff、Gate、派工、經過、對話）；Gate 由上面的 GatePage import 先註冊。
registerWorkTab({ key: 'dispatch', icon: Bot, label: '派工', render: (s, p) => <DispatchTab s={s} p={p} /> });
registerWorkTab({ key: 'trail', icon: History, label: '經過', render: (s, p) => <TrailTab s={s} p={p} /> });
registerWorkTab({ key: 'chat', icon: MessagesSquare, label: '對話', render: (s, p) => <ChatTab s={s} p={p} /> });
