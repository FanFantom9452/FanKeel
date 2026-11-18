// station-ui/src/components/Mobile.tsx — /m 手機頁（mockup.html screen-phone，412px）：「現在」首屏是 KPI 磚、最逾時一列與
// 卡你｜額度｜進度三個分頁；等你卡片與回答 sheet、總覽、輸入框、停止、配對與底部四個分頁。清單每 5 秒讀 /station/mobile.json，
// 選中的 session 每 2 秒讀 /station/phone.json；props.data 是 App 讀的 station-data.js，配對過的手機也讀得到（lib/remote.js
// policy 'device'），沒配對時是 null，磚上畫「—」。回答走 answer.js 的 sendHeld。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Bot, Check, ChevronRight, CircleAlert, CircleCheck, CircleStop, CirclePause, FileText, Flag, House, Moon, QrCode, Smartphone, SquareTerminal, Sun, TriangleAlert, X } from 'lucide-react';
import { KpiTile } from '@/components/Dash';
import { Composer, ScanQr } from '@/components/MobileMedia';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { getJson, postForm } from '@/lib/fetch';
import { codeIn } from '@/lib/scan';
import overviewFields from '../../../lib/overview-fields.json';
import { clock } from '@/lib/live';
import { isWaiting, stoppedOf, usd } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';
import type { StationData } from '@/lib/route';
import './Mobile.css';

export type MQuestion = { question: string; header?: string; options: { label: string; description?: string }[]; multiSelect?: boolean };
export type MGate = { id: string; root: string; task: string; project: string; stage: string; route: string[]; questions: MQuestion[]; since: number; until: number; machine?: string };
export type MAway = { since: number; minutes: number; preanswered: string[]; stopped: { kind: string; command: string } | null; stuck?: { why: string; run: string | null; more: number } };
export type MRow = { id: string; root: string; task: string; project: string; stage: string; route: string[]; gate: boolean; state: string; updated: number | null; away: MAway | null; machine?: string };
export type MDone = { id: string; task: string; kind: 'stage' | 'end'; stage: string; at: number; usd: number | null };
export type MRc = { id: string; task: string; name: string; machine: string };
export type MobileModel = { host: string; at: number; gates: MGate[]; tasks: MRow[]; stopped: MRow[]; done: MDone[]; rc: { live: MRc[]; ended: MRc[] } };
export type SentState = { g: MGate; short: string; at: number; phase: 'held' | 'sent'; late?: boolean; cancel(): boolean };
export type Tab = 'home' | 'ask' | 'rc' | 'done';
type Polled<T> = { url: string | null; data: T | null; error: { status: number; why: string } | null; at: number | null };
export type Poll<T> = Polled<T> & { loading: boolean; retry(): void };

/** url 每 ms 讀一次；讀不到時留著上一次的資料與時間（mockup m-gates · error：「卡片照 01:22 的樣子留著」）。 */
export function usePoll<T>(url: string | null, ms: number): Poll<T> {
  const [got, setGot] = useState<Polled<T>>({ url: null, data: null, error: null, at: null });
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!url) return undefined;
    let live = true;
    const once = async () => {
      const r = await getJson<T>(url);
      if (!live) return;
      setGot((p) => {
        const keep: Polled<T> = p.url === url ? p : { url, data: null, error: null, at: null };
        return r.ok ? { url, data: r.data, error: null, at: Date.now() } : { ...keep, error: { status: r.status, why: r.why } };
      });
    };
    void once();
    const t = window.setInterval(() => void once(), ms);
    return () => { live = false; window.clearInterval(t); };
  }, [url, ms, round]);
  const mine: Polled<T> = got.url === url ? got : { url, data: null, error: null, at: null };
  return { ...mine, loading: Boolean(url) && mine.data === null && mine.error === null, retry: () => setRound((n) => n + 1) };
}

export const leftOf = (until: number, now: number) => Math.max(0, Math.floor((until - now) / 1000));
export const leftWords = (s: number) => s < 100 ? s.toLocaleString('zh-Hant') + ' 秒' : s < 6000 ? Math.floor(s / 60) + ' 分' : Math.floor(s / 3600) + ' 時';
export function durOf(ms: number) {
  const m = Math.max(0, Math.round(ms / 60e3));
  if (m < 1) return '不到 1 分';
  if (m < 60) return m + ' 分';
  if (m < 1440) return Math.floor(m / 60) + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  const h = Math.floor((m % 1440) / 60);
  return Math.floor(m / 1440) + ' 天' + (h ? ' ' + h + ' 時' : '');
}
export const hhmm = (at: number | null) => (at === null ? '—' : clock(at));
/** 舊 /m 的 answersOf（assets/station/mobile.js:381）：單選是自己寫的字、否則選的那個；複選是選的加上自己寫的，用「, 」接。 */
export function answersOf(qs: MQuestion[], picks: Record<number, string[]>, own: Record<number, string>) {
  const out: Record<string, string> = {};
  for (let i = 0; i < qs.length; i++) {
    const labels = picks[i] ?? [];
    const typed = (own[i] ?? '').trim();
    const a = qs[i].multiSelect ? labels.concat(typed ? [typed] : []).join(', ') : typed || labels[0] || '';
    if (!a) return null;
    out[qs[i].question] = a;
  }
  return qs.length ? out : null;
}
export const stateOf = (r: MRow) => (r.gate || r.state === 'gate' ? 'gate' : r.state === 'idle' ? 'idle' : 'run');
export const tabOf = (hash: string): Tab => (hash === '#/ask' ? 'ask' : hash === '#/rc' ? 'rc' : hash === '#/done' ? 'done' : 'home');
const TABS: { key: Tab; label: string; href: string; Icon: typeof House }[] = [
  { key: 'home', label: '現在', href: '#/', Icon: House }, { key: 'ask', label: '等你', href: '#/ask', Icon: CirclePause },
  { key: 'rc', label: '遠端', href: '#/rc', Icon: Smartphone }, { key: 'done', label: '完成', href: '#/done', Icon: CircleCheck },
];
export type Panel = 'blocked' | 'quota' | 'progress';
/** 「現在」的分頁記在 hash：#/quota、#/progress；其餘（含 #/）是卡你。tabOf 把這兩個都讀成 home。 */
export const panelOf = (hash: string): Panel => (hash === '#/quota' ? 'quota' : hash === '#/progress' ? 'progress' : 'blocked');
const PANELS: { key: Panel; label: string; href: string }[] = [
  { key: 'blocked', label: '卡你', href: '#/' }, { key: 'quota', label: '額度', href: '#/quota' }, { key: 'progress', label: '進度', href: '#/progress' },
];
const STATE_WORD = { gate: '等你', run: '在跑', idle: '停下來' };

export function Problem({ why, next, act, onRetry }: { why: string; next: string; act: string; onRetry(): void }) {
  return <div className="m-problem" role="alert"><p className="sd-p font-medium">{why}</p><p className="sd-p text-muted-foreground">{next}</p><Button variant="outline" className="m-btn" data-action="retry" onClick={onRetry}>{act}</Button></div>;
}

function ReadProblem({ poll }: { poll: Poll<MobileModel> }) {
  if (!poll.error) return null;
  const host = poll.data ? poll.data.host : 'station';
  return poll.error.status === 401
    ? <Problem why="這支手機還沒配對，或配對失效了。" next="到「遠端」分頁掃桌機 設定 › 手機遠端 的 QR，配對好這頁會自己接上。" act="重新連線" onRetry={poll.retry} />
    : <Problem why={'連不到電腦：' + host + ' 上次回應在 ' + hhmm(poll.at) + '。'} next={'電腦睡著了，或 station 關了；電腦醒來後這頁會自己接上，卡片照 ' + hhmm(poll.at) + ' 的樣子留著。'} act="重新連線" onRetry={poll.retry} />;
}

function GateCard({ g, now, sent, onOpen, onUndo }: { g: MGate; now: number; sent?: SentState; onOpen(): void; onUndo(): void }) {
  const [open, setOpen] = useState(false);
  const q = g.questions[0];
  const route = q?.header ?? g.stage;
  if (sent) {
    const secs = Math.ceil((sent.at + HOLD_MS - Math.max(now, sent.at)) / 1000);
    const held = sent.phase === 'held' && secs > 0 && !sent.late;
    const said = held ? secs + ' 秒內可以復原' : sent.phase === 'held' ? '來不及復原，答案已經在送了。' : 'session 收到了，正從下一站接著跑。';
    return (
      <article className="sd-gate m-card" data-gate={g.id} data-gate-state="sent" aria-labelledby={'gq-' + g.id}>
        <div className="m-card-meta"><span className="sd-badge sd-badge-ok"><Check aria-hidden="true" />已送出</span><span className="sd-gate-route">{route}</span><span className="m-card-wait text-muted-foreground tabular-nums">{hhmm(sent.at)}</span></div>
        <p className="m-card-task" dir="auto">{g.task}</p>
        <h3 id={'gq-' + g.id} className="m-card-q" dir="auto" tabIndex={-1}>已送出「{sent.short}」</h3>
        <div className="m-sent" role="status"><span className="text-muted-foreground">{said}</span>{held && <Button variant="outline" className="m-btn" data-action="undo" onClick={onUndo}>復原</Button>}</div>
      </article>
    );
  }
  const left = leftOf(g.until, now);
  const many = g.questions.length > 1;
  const opts = many ? g.questions.length + ' 題，每題選一個' : (q?.options.length ?? 0) + ' 個選項：' + (q?.options ?? []).map((o) => o.label).join(' · ');
  const said = many ? g.questions.length + ' 個問題要答：' + q.question : (q?.question ?? '這個關卡沒有問題可答');
  return (
    <article className="sd-gate m-card" data-gate={g.id} aria-labelledby={'gq-' + g.id}>
      <div className="m-card-meta">
        {left <= 0 ? <span className="sd-badge m-badge-muted"><CircleAlert aria-hidden="true" />交回終端</span> : <span className="sd-badge sd-badge-wait"><CirclePause aria-hidden="true" />等你回答</span>}
        <span className="sd-gate-route">{route}</span>
        <span className="m-card-wait text-muted-foreground">等 <span className="tabular-nums">{durOf(now - g.since)}</span></span>
      </div>
      <p className="m-card-task" dir="auto">{g.task}</p>
      <h3 id={'gq-' + g.id} className="m-card-q" data-open={open ? '' : undefined} dir="auto">{said}</h3>
      {said.length > 90 && <button type="button" className="m-expand sd-link" data-action="expand-q" aria-controls={'gq-' + g.id} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '收起題目' : '看完整題目'}</button>}
      <p className="m-card-opts text-muted-foreground" dir="auto" title={opts}>{opts}</p>
      <div className="m-card-foot">
        {left <= 0
          ? <span className="m-hold" id={'gx-' + g.id}>hook 已把這題交回終端，要在電腦上答。</span>
          : <span className="m-hold text-muted-foreground">還 <span className="tabular-nums">{leftWords(left)}</span> 可以從手機答</span>}
        <Button variant="outline" className="m-btn m-open" data-action="open-gate" aria-disabled={left <= 0 || undefined} aria-describedby={left <= 0 ? 'gx-' + g.id : undefined} aria-label={left > 0 ? '打開關卡：' + g.task : undefined} onClick={() => { if (left > 0) onOpen(); }}>打開關卡<ChevronRight aria-hidden="true" /></Button>
      </div>
    </article>
  );
}

function GateSheet({ g, error, onClose, onAnswer }: { g: MGate | null; error: string | null; onClose(): void; onAnswer(answers: Record<string, string>, short: string): void }) {
  const [picks, setPicks] = useState<Record<number, string[]>>({});
  const [own, setOwn] = useState<Record<number, string>>({});
  // Reset when another gate opens or after a plain close: a refused send or an undo reopens the same gate with what was picked and typed.
  const shown = useRef<string | null>(null);
  const close = () => { shown.current = null; onClose(); };
  useEffect(() => {
    if (!g || g.id === shown.current) return;
    shown.current = g.id;
    const only = g && g.questions.length === 1 && !g.questions[0].multiSelect ? optionsOf(g.questions[0])[0] : null;
    setPicks(only ? { 0: [only.label] } : {}); setOwn({});
  }, [g?.id]);
  if (!g) return null;
  const one = g.questions.length === 1;
  const answers = answersOf(g.questions, picks, own);
  const first = answers && one ? answers[g.questions[0].question] : '';
  const short = one ? (optionsOf(g.questions[0]).find((o) => o.label === first)?.short ?? first) : g.questions.length + ' 個答案';
  const pick = (qi: number, label: string, multi: boolean, on: boolean) =>
    setPicks((p) => ({ ...p, [qi]: multi ? (on ? [...(p[qi] ?? []), label] : (p[qi] ?? []).filter((l) => l !== label)) : [label] }));
  return (
    <Drawer open onOpenChange={(o) => { if (!o) close(); }}>
      <DrawerContent data-block="m-gate-sheet" className="m-sheet max-h-[92dvh]">
        <DrawerHeader className="m-sheet-head text-start">
          <div className="m-sheet-top">
            <div className="m-card-meta"><span className="sd-badge sd-badge-wait"><CirclePause aria-hidden="true" />等你回答</span><span className="sd-gate-route">{g.questions[0]?.header ?? g.stage}</span></div>
            <Button variant="outline" className="m-icon-btn" data-action="close-sheet" aria-label="關閉，不送出" onClick={close}><X aria-hidden="true" /></Button>
          </div>
          <DrawerDescription className="m-card-task" dir="auto">{g.task}</DrawerDescription>
          <DrawerTitle className="sd-gate-q" dir="auto">{one ? g.questions[0].question : g.questions.length + ' 個問題，每題選一個答案'}</DrawerTitle>
        </DrawerHeader>
        <div className="m-sheet-body"><div className="sd-gate-form">
          {g.questions.map((q, qi) => (
            <fieldset key={q.question} className="sd-q">
              <legend className={one ? 'sr-only' : 'sd-q-legend'} dir="auto">{one ? (q.multiSelect ? '可以選幾個' : '選一個答案') : q.question}</legend>
              <div className="sd-opts">
                {optionsOf(q).map((o) => (
                  <label key={o.label} className="sd-opt m-opt">
                    <input type={q.multiSelect ? 'checkbox' : 'radio'} name={'q' + qi} value={o.label} checked={(picks[qi] ?? []).includes(o.label)} onChange={(e) => pick(qi, o.label, Boolean(q.multiSelect), e.target.checked)} />
                    <span className="sd-opt-body"><span className="sd-opt-label" dir="auto">{o.label}</span>{o.description && <span className="sd-opt-desc" dir="auto">{o.description}</span>}</span>
                  </label>
                ))}
              </div>
              <textarea className="m-own" aria-label={'自己寫答案：' + q.question} placeholder="自己寫答案…" value={own[qi] ?? ''} onChange={(e) => setOwn((p) => ({ ...p, [qi]: e.target.value }))} />
            </fieldset>
          ))}
        </div></div>
        <DrawerFooter className="m-sheet-foot">
          {error && <p className="m-field-err" role="alert"><CircleAlert aria-hidden="true" />{error}</p>}
          <div className="m-sheet-acts">
            <a className="sd-link" href={'/f/' + encodeURIComponent(g.id) + '/gate'}>看完整報告</a>
            <Button className="m-send" data-action="answer" disabled={!answers} title={answers ? undefined : '每一題都要有答案'} onClick={() => answers && onAnswer(answers, short)}>
              {!answers ? '每一題都要有答案' : one ? '送出「' + short + '」' : '送出 ' + g.questions.length + ' 個答案'}
            </Button>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

type Card = { g: MGate; s?: SentState };
const FIRST_CARDS = 3;
function Gates({ poll, rows, now, cards, onOpen, onUndo }: { poll: Poll<MobileModel>; rows: number; now: number; cards: Card[]; onOpen(id: string): void; onUndo(id: string): void }) {
  const [all, setAll] = useState(false);
  // A sent card stays drawn wherever it sits: its 復原 button has a clock on it.
  const shown = all ? cards : cards.filter((c, i) => i < FIRST_CARDS || c.s);
  const hidden = cards.length - shown.length;
  return (
    <section data-block="m-gates" className="m-sec" aria-labelledby="m-gates-h" aria-busy={poll.loading || undefined}>
      <div className="m-sec-head"><h2 id="m-gates-h" className="sd-h2">等你</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{cards.filter((c) => !c.s).length} 個關卡</span>}</div>
      <ReadProblem poll={poll} />
      {poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}
      {poll.data && cards.length === 0 && <><p className="sd-p">沒有在等你答的關卡。</p><p className="sd-p text-muted-foreground">有 session 停在 gate 時，卡片會排在這裡，下面的「等你」分頁也會掛數字。</p>{rows > 0 && <a className="sd-link" href="#/progress">看 {rows} 個開著的 session</a>}</>}
      {cards.length > 0 && <div className="m-cards">{shown.map(({ g, s }) => <GateCard key={g.id} g={g} now={now} sent={s} onOpen={() => onOpen(g.id)} onUndo={() => onUndo(g.id)} />)}
        {(hidden > 0 || (all && cards.length > FIRST_CARDS)) && <Button variant="outline" className="m-btn m-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '收起' : '再顯示 ' + hidden + ' 張'}</Button>}</div>}
    </section>
  );
}

function Sessions({ poll, rows, selected, now, onPick }: { poll: Poll<MobileModel>; rows: MRow[]; selected: string | null; now: number; onPick(id: string): void }) {
  const [all, setAll] = useState(false);   const MAX = 8;
  return (
    <section data-block="m-sessions" className="m-sec" aria-labelledby="m-sessions-h" aria-busy={poll.loading || undefined}>
      <div className="m-sec-head"><h2 id="m-sessions-h" className="sd-h2">開著的 session</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{rows.length} 個</span>}</div>
      {poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}
      {poll.data && rows.length === 0 && <p className="sd-p text-muted-foreground">電腦上沒有開著的 session。在電腦開 Claude Code、打 /fankeel 開一個任務，這裡就會列出來。</p>}
      <ul className="m-rows">
        {(all ? rows : rows.slice(0, MAX)).map((r) => {
          const st = stateOf(r);
          const cur = r.id === selected;
          return <li key={r.id}><button type="button" className="m-row" data-action="show-overview" aria-current={cur ? 'true' : undefined} onClick={() => onPick(r.id)}>
            <span className="m-row-1"><span className="m-row-name" dir="auto" title={r.task}>{r.task || '未命名的任務'}</span><span className="m-state" data-state={st}>{STATE_WORD[st]}</span></span>
            <span className="m-row-2"><span dir="auto">{r.project}</span> · <span className="sd-stage">{r.stage || '—'}</span>{r.updated !== null && <> · {durOf(now - r.updated)}前有動靜</>}{cur && <span className="m-cur">總覽中</span>}</span>
          </button></li>;
        })}
      </ul>
      {rows.length > MAX && <Button variant="outline" className="m-btn" data-action="all-sessions" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '只看前 ' + MAX + ' 個' : '再顯示 ' + (rows.length - MAX) + ' 個'}</Button>}
    </section>
  );
}

const toneOf = (left: number | null, out: number | null) => (left === null ? undefined : left <= 10 ? 'bad' : out !== null ? 'warn' : 'ok');
const ROUTE_POS = (r: Progress) => r.stage + ' ' + (r.route.indexOf(r.stage) + 1) + '/' + r.route.length;
const SPENT = (r: Progress) => '本站 ' + (r.spent === null ? '—' : durOf(r.spent)) + ' / 中位 ' + (r.median === null ? '—' : durOf(r.median));
/** 首屏：四塊磚兩欄兩列，加最逾時的一個任務（沒有逾時的就是本站最久的那個，不帶 ⚠）；點它切到進度並選它。 */
function NowHead({ k, top, has, now, onOpen }: { k: Kpis; top: Progress | null; has: boolean; now: number; onOpen(id: string): void }) {
  const q = k.quota;
  const none = '電腦連上後才有';
  const unread = has ? '還沒有額度讀數' : none;
  return (
    <div data-block="now-kpi" className="m-kpis" role="group" aria-label="現在的四個數字：等你、5h 額度、7d 額度、今日落地">
      <KpiTile label="等你" value={k.gates + ' 個關卡'} sub={(k.oldest === null ? '沒有在等的' : '最久 ' + durOf(k.oldest)) + (k.stopped ? ' · 另有 ' + k.stopped + ' 個停了' : '')} tone={k.gates ? 'warn' : 'ok'} emphasis={k.gates > 0} />
      <KpiTile label="5h 額度" value={q?.left5 == null ? '—' : '剩 ' + q.left5 + '%'} sub={q ? outWords(q.out5, now) : unread} tone={toneOf(q?.left5 ?? null, q?.out5 ?? null)} />
      <KpiTile label="7d 額度" value={q?.left7 == null ? '—' : '剩 ' + q.left7 + '%'} sub={q ? outWords(q.out7, now) : unread} tone={toneOf(q?.left7 ?? null, q?.out7 ?? null)} />
      <KpiTile label="今日落地" value={k.landed === null ? '—' : k.landed + ' 件'} sub={has ? '每件 ' + (k.each === null ? '—' : usd(k.each)) : none} spark={k.spark} />
      {top && (
        <a data-block="now-overdue" className="m-row m-over" href="#/progress" title={top.task} onClick={(e) => { e.preventDefault(); onOpen(top.id); }}>
          <span className="m-over-l">{top.over && <TriangleAlert aria-hidden="true" />}{top.over ? '最逾時' : '本站最久'}{top.over && <span className="sr-only">：本站比中位久</span>}</span>
          <span className="m-row-name" dir="auto">{top.task || '未命名的任務'}</span>
          <span className="m-row-2 tabular-nums"><span className="sd-stage">{ROUTE_POS(top)}</span> · {SPENT(top)}</span>
        </a>
      )}
    </div>
  );
}
function NowTabs({ panel, counts, onPick }: { panel: Panel; counts: Record<Panel, number>; onPick(p: Panel, focus: boolean): void }) {
  const keys: Record<string, (i: number) => number> = { ArrowRight: (i) => (i + 1) % PANELS.length, ArrowLeft: (i) => (i - 1 + PANELS.length) % PANELS.length, Home: () => 0, End: () => PANELS.length - 1 };
  return (
    <div data-block="now-tabs" className="m-seg" role="tablist" aria-label="現在的三張卡">
      {PANELS.map((p, i) => (
        <button key={p.key} type="button" role="tab" id={'m-tab-' + p.key} className="m-seg-tab" aria-controls={'m-panel-' + p.key} aria-selected={panel === p.key} tabIndex={panel === p.key ? 0 : -1}
          onClick={() => onPick(p.key, false)} onKeyDown={(e) => { const to = keys[e.key]; if (!to) return; e.preventDefault(); onPick(PANELS[to(i)].key, true); }}>
          {p.label}{counts[p.key] > 0 && <span className="m-seg-n tabular-nums">{counts[p.key]}</span>}
        </button>
      ))}
    </div>
  );
}
/** 卡你的後兩類：撞檔，再來停了沒收（清掉在 Sessions 頁，F3）。關卡在它上面的 Gates。 */
function Blocked({ clashes, stale }: { clashes: { file: string; tasks: string[] }[]; stale: { count: number; last: string | null } }) {
  if (!clashes.length && !stale.count) return null;
  return (
    <section data-block="now-card-blocked" className="m-sec" aria-labelledby="m-blocked-h">
      <div className="m-sec-head"><h2 id="m-blocked-h" className="sd-h2">撞檔與停了</h2><span className="text-muted-foreground tabular-nums">{clashes.length + (stale.count ? 1 : 0)} 件</span></div>
      <ul className="m-rows">
        {clashes.map((c) => <li key={c.file} className="m-row" data-kind="clash"><span className="m-row-1"><Flag className="m-bad-ink m-over-i" aria-hidden="true" /><code className="m-row-name sd-code" title={c.file}>{c.file}</code></span><span className="m-row-2" dir="auto">{c.tasks.join('、')} 都在改</span></li>)}
        {stale.count > 0 && <li className="m-row" data-kind="stop"><span className="m-row-1"><span className="m-row-name">{stale.count} 個 session 停了沒收</span></span><span className="m-row-2">最久的 {stale.last ?? '—'} · <a className="sd-link" href="/?full=1#/sessions">到 Sessions 清掉</a></span></li>}
      </ul>
    </section>
  );
}
function QuotaCard({ rows, has, now }: { rows: Left[]; has: boolean; now: number }) {
  return (
    <section data-block="now-card-quota" className="m-sec" aria-labelledby="m-quota-h">
      <div className="m-sec-head"><h2 id="m-quota-h" className="sd-h2">額度</h2><span className="text-muted-foreground tabular-nums">{rows.length} 個帳號</span></div>
      {!rows.length && <p className="sd-p text-muted-foreground">{has ? '還沒有額度讀數：電腦上的 session 跑過一輪就有。' : '手機讀不到額度：配對好這支手機才看得到。'}</p>}
      <ul className="m-rows">{rows.map((r) => (
        <li key={r.key} className="m-row" data-account={r.key}>
          <span className="m-row-1"><span className="m-row-name">{r.name}</span>{r.inUse && <span className="m-state" data-state="run">使用中</span>}</span>
          <span className="m-row-2 tabular-nums">5h 剩 {r.left5 ?? '—'}% · 7d 剩 {r.left7 ?? '—'}% · {outWords(r.out5, now)}</span>
        </li>))}</ul>
      {has && <a className="sd-link" href="/?full=1#/spend">到花費看各帳號</a>}
    </section>
  );
}
function ProgressCard({ rows, selected, onPick }: { rows: Progress[]; selected: string | null; onPick(id: string): void }) {
  return (
    <section data-block="now-card-progress" className="m-sec" aria-labelledby="m-progress-h">
      <div className="m-sec-head"><h2 id="m-progress-h" className="sd-h2">任務進度</h2><span className="text-muted-foreground tabular-nums">{rows.length} 個任務</span></div>
      <ul className="m-rows">{rows.map((r) => (
        <li key={r.id}><button type="button" className="m-row" data-action="show-overview" data-over={r.over ? '' : undefined} aria-current={r.id === selected ? 'true' : undefined} onClick={() => onPick(r.id)}>
          <span className="m-row-1">{r.over && <><TriangleAlert className="m-over-i" aria-hidden="true" /><span className="sr-only">本站比中位久：</span></>}<span className="m-row-name" dir="auto" title={r.task}>{r.task || '未命名的任務'}</span><span className="m-state" data-state={r.wait ? 'gate' : 'run'}>{r.wait ? '等你' : '在跑'}</span></span>
          <span className="m-row-2 tabular-nums"><span className="sd-stage">{ROUTE_POS(r)}</span> · {SPENT(r)} · {usd(r.usd) ?? '—'}</span>
        </button></li>))}</ul>
    </section>
  );
}

function RcList({ poll }: { poll: Poll<MobileModel> }) {
  const m = poll.data;
  const items = m ? [...m.rc.live.map((x) => ({ x, on: true })), ...m.rc.ended.map((x) => ({ x, on: false }))] : [];
  return (
    <section data-block="m-rc" className="m-sec" aria-labelledby="m-rc-h" aria-busy={poll.loading || undefined}>
      <div className="m-sec-head"><h2 id="m-rc-h" className="sd-h2">RC 對話</h2>{m && <span className="text-muted-foreground tabular-nums">{m.rc.live.length} 個連著</span>}</div>
      <ReadProblem poll={poll} />
      {poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}
      {m && <p className="sd-p text-muted-foreground">{items.length ? '每台電腦上開過 Remote Control 的 session，含已結束的。' : '沒有開過 Remote Control 的 session'}</p>}
      <ul className="m-rows">{items.map(({ x, on }) => (
        <li key={x.id + on} className="m-row"><span className="m-row-1"><span className="m-row-name" dir="auto" title={x.task || x.name}>{x.task || x.name || x.id.slice(0, 8)}</span><span className="m-state" data-state={on ? 'run' : 'idle'}>{on ? '連著' : '已結束'}</span></span><span className="m-row-2">{x.machine}</span></li>
      ))}</ul>
    </section>
  );
}

function DoneList({ poll }: { poll: Poll<MobileModel> }) {
  const done = poll.data ? poll.data.done : [];
  return (
    <section data-block="m-done" className="m-sec" aria-labelledby="m-done-h" aria-busy={poll.loading || undefined}>
      <div className="m-sec-head"><h2 id="m-done-h" className="sd-h2">48 小時內完成的</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{done.length} 筆</span>}</div>
      <ReadProblem poll={poll} />
      {poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}
      {poll.data && done.length === 0 && <p className="sd-p text-muted-foreground">48 小時內沒有完成的</p>}
      <ul className="m-rows">{done.map((d) => (
        <li key={d.id + d.kind + d.stage + d.at} className="m-row"><span className="m-row-1"><span className="m-row-name" dir="auto" title={d.task}>{d.task || '未命名的任務'}</span><span className="m-state">{d.kind === 'end' ? '任務結束' : d.stage + ' 完成'}</span></span><span className="m-row-2 tabular-nums">{hhmm(d.at)} · {usd(d.usd) ?? '—'}</span></li>
      ))}</ul>
    </section>
  );
}

/** 總覽欄位的唯一清單：lib/overview-fields.json，Pane（hooks/pane-status.ts）與 /m 共用。 */
export const FIELDS: readonly string[] = overviewFields.fields;
export type MPhone = {
  id: string; root: string; task: string; project: string; stage: string; route: string[]; state: string; attached: boolean;
  gate: { questions: MQuestion[]; since: number; until: number } | null;
  background: { id: string; type: string; status: string; description: string; command: string; since: number }[];
  context: { tokens: number; at: number | null; window: number | null } | null;
  limits: { at: number; five: number | null; fiveResets: number | null; seven: number | null; sevenResets: number | null } | null;
};
/** station-data.js 一個 session 裡總覽用得到的欄位（lib/station.js:1191-1225）；手機上沒有這份。 */
type Extra = { id: string; state?: string; task?: string | null; stage?: string | null; claims?: string[]; notes?: string[]; next?: string | null; model?: string | null; effort?: string | null; bridge?: boolean; version?: string | null; usd?: number; agentUsd?: number };
const FIVE_MS = 5 * 3600e3;
const SEVEN_MS = 7 * 864e5;
/** 一個在 resets 重置、長 span 的窗已經過了幾 %（舊 /m paceOf，assets/station/mobile.js:330）。 */
export const paceOf = (resets: number | null, span: number, now: number) => (resets === null ? null : Math.max(0, Math.min(100, Math.round((1 - (resets - now) / span) * 100))));
export const kilo = (n: number) => (n >= 1e6 ? Math.round(n / 1e5) / 10 + 'M' : Math.round(n / 1e3) + 'k');
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%';
const clamp = (n: number) => Math.max(0, Math.min(100, n)).toFixed(1) + '%';
const money = (n: number | undefined) => usd(n ?? 0) ?? '—';
/** 撞檔：這個 session 認領的檔也被別的在跑的 session 認領。 */
export function clashOf(me: Extra | null, all: Extra[]) {
  if (!me) return [];
  return (me.claims ?? []).map((file) => ({ file, holders: all.filter((s) => s.id !== me.id && s.state === 'live' && (s.claims ?? []).includes(file)) })).filter((c) => c.holders.length > 0);
}
export { codeIn };
export const deviceName = (ua: string) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : '手機');
const SAY: Record<string, string> = {
  'the message is empty': '訊息是空的，所以沒送出。打幾個字再送。',
  'the phone has not attached this session': '這支手機還沒接手這個 session，所以沒送出。按上面的「接上這個 session」（有的話）；沒有這個鈕的 session 要先在電腦上交出來。',
  'a message is already waiting for this turn to end': '上一則還在等這一輪結束才會送進去，所以這則沒收下。等它送進去再送，不用重按。',
  'no such session': '測站找不到這個 session（可能已結束），所以沒送出。回清單重新選一個。',
};
/** lib/phone.js 用英文回的原因，換成發生什麼、為什麼、下一步（舊 /m refusal，assets/station/mobile.js:292）。 */
export function sayRefusal(status: number, why: string) {
  const m = /^a message is at most (\d+) characters$/.exec(why);
  if (m) return '訊息超過 ' + m[1] + ' 個字，所以沒送出。刪短或拆成兩則再送。';
  return status === 0 ? '送不到 station serve：確認電腦醒著，再送一次。' : (SAY[why] ?? '測站沒收下（' + status + '）：' + why);
}
/** /station/stop（scripts/station.js:1307-1328）用英文回的原因，換成發生什麼、為什麼、下一步；認不得的寫通用句，不把英文原樣搬上畫面。 */
export function stopWhy(status: number, reason: string): string {
  if (status === 0) return '送不到 station serve：確認電腦醒著、station 還開著，再按一次。';
  if (status === 403) return '測站不收這一頁的要求（403）：這一頁帶的通行碼（nonce）對不上，多半是 station 重開過。重新整理再按一次。';
  if (reason === 'no such session on this page') return '測站這一頁找不到這個 session，可能已經結束。重新整理看它還在不在。';
  if (/^that session is not running/.test(reason)) return '這個 session 已經沒在跑了，不用再停。重新整理看它現在的狀態。';
  if (reason === 'that process is the station itself') return '這個 session 的程序就是 station 本身，停了測站也會關，所以沒停。到那個終端自己結束它。';
  if (/^could not end process \d+$/.test(reason)) return '測站結束不了這個 session 的程序，可能權限不夠。到那個終端按 Ctrl+C 或關掉視窗。';
  if (/ended but its entry could not be marked stopped$/.test(reason)) return '程序已經停了，但紀錄沒改成已停止，頁面可能還顯示在跑。重新整理；還在的話到 Sessions 清掉。';
  return '測站沒停下它（' + status + '）。重新整理再試一次；一直這樣，到那個終端自己結束它。';
}

/** 現在頁（mockup.html screen-phone）讀 station-data 的部分：各站中位、進度列、各帳號剩多少、KPI 磚、撞檔。手機沒配對時 data 是 null。 */
type Stage = { stage: string; from: number; to: number };
type Live = {
  id: string; task?: string | null; project?: string | null; stage?: string | null; route?: string[] | null; state?: string; updated?: string | number | null;
  usd?: number; agentUsd?: number; account?: string | null; claims?: string[]; stages?: Stage[] | null; gateAt?: number | null;
};
type QAcc = { key: string; windows?: { end: number; steps?: { v: number }[] }[]; forecast?: { at?: number; pct: number | null; out: number | null } | null; out5?: number | null };
type Series = { days: string[]; landed: number[]; usd: number[]; sessions: number[] };
export type Progress = { id: string; task: string; project: string; stage: string; route: string[]; spent: number | null; median: number | null; over: boolean; usd: number; wait: boolean };
export type Left = { key: string; name: string; inUse: boolean; left5: number | null; left7: number | null; out5: number | null; out7: number | null };
export type Kpis = { gates: number; oldest: number | null; stopped: number; quota: Left | null; landed: number | null; each: number | null; spark: number[] };
const livesOf = (data: StationData | null) => (data?.sessions ?? []) as unknown as Live[];
const msAt = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const mid = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const remain = (used: number | null | undefined) => (typeof used === 'number' ? Math.max(0, Math.round(100 - used)) : null);
/** 各站中位（ms）：每個 session 走完的站；在跑的 session 最後一筆、正是它目前那一站的不算。 */
export function stageMedians(lives: Live[]): Record<string, number> {
  const by: Record<string, number[]> = {};
  for (const s of lives) {
    const list = Array.isArray(s.stages) ? s.stages : [];
    list.forEach((w, i) => {
      const open = s.state === 'live' && i === list.length - 1 && w.stage === s.stage;
      if (open || !Number.isFinite(w.from) || !Number.isFinite(w.to) || w.to < w.from) return;
      (by[w.stage] ??= []).push(w.to - w.from);
    });
  }
  return Object.fromEntries(Object.entries(by).map(([k, xs]) => [k, mid(xs)]));
}
/** 進度卡：在跑或等你的任務一列；本站耗時超過該站中位的是 over，排最上面（超出越多越上面），其餘照本站耗時長到短。 */
export function progressOf(data: StationData | null, now: number): Progress[] {
  const lives = livesOf(data);
  const med = stageMedians(lives);
  const rows = lives.filter((s) => (s.state === 'live' || isWaiting(s)) && Array.isArray(s.route) && s.route.length > 0).map((s): Progress => {
    const stage = s.stage || '';
    const cur = [...(s.stages ?? [])].reverse().find((w) => w.stage === stage);
    const spent = cur && Number.isFinite(cur.from) ? Math.max(0, now - cur.from) : null;
    const median = med[stage] ?? null;
    return { id: s.id, task: s.task || '', project: s.project || '', stage, route: s.route as string[], spent, median,
      over: spent !== null && median !== null && spent > median, usd: (s.usd ?? 0) + (s.agentUsd ?? 0), wait: isWaiting(s) };
  });
  const ratio = (r: Progress) => (r.over ? r.spent! / r.median! : 0);
  return rows.sort((a, b) => Number(b.over) - Number(a.over) || ratio(b) - ratio(a) || (b.spent ?? -1) - (a.spent ?? -1));
}
/** 各帳號 5h／7d 剩多少與照現在速度的用完時刻；使用中的是最近有動靜、在跑的 session 用的那個（sessions[].account），排第一。 */
export function quotaLeft(data: StationData | null, now: number): Left[] {
  const accs = (data?.quota as { accounts?: QAcc[] } | undefined)?.accounts ?? [];
  const live = livesOf(data).filter((s) => s.state === 'live' && s.account).sort((a, b) => (msAt(b.updated) || 0) - (msAt(a.updated) || 0))[0];
  return accs.map((a, i): Left => {
    const w = (a.windows ?? []).at(-1);
    const used5 = !w ? null : w.end <= now ? 0 : ((w.steps ?? []).at(-1)?.v ?? null);
    return { key: a.key, name: '帳號 ' + (i + 1), inUse: a.key === live?.account, left5: remain(used5), left7: remain(a.forecast?.pct), out5: a.out5 ?? null, out7: a.forecast?.out ?? null };
  }).sort((x, y) => Number(y.inUse) - Number(x.inUse));
}
/** 首屏四塊磚：等你（最久等多久、另有幾個停了）、使用中帳號的 5h／7d、今日落地與每件花費（series 的最後一天）。 */
export function kpisOf(data: StationData | null, gates: MGate[], now: number): Kpis {
  const series = data?.series as Series | undefined;
  const n = series && series.days.length ? series.days.length - 1 : -1;
  const landed = n >= 0 ? series!.landed[n] : null;
  const spent = n >= 0 ? series!.usd[n] : null;
  return {
    gates: gates.length,
    oldest: gates.length ? now - Math.min(...gates.map((g) => g.since)) : null,
    stopped: data ? stoppedOf(data.sessions, now).count : 0,
    quota: quotaLeft(data, now)[0] ?? null,
    landed, each: landed && spent !== null ? spent / landed : null,
    spark: series ? series.landed : [],
  };
}
/** 撞檔：兩個以上在跑的 session 認領的檔，跟著是誰在改。 */
export function clashesOf(data: StationData | null): { file: string; tasks: string[] }[] {
  const by = new Map<string, string[]>();
  for (const s of livesOf(data)) if (s.state === 'live') for (const f of s.claims ?? []) by.set(f, [...(by.get(f) ?? []), s.task || s.id.slice(0, 8)]);
  return [...by].filter(([, t]) => t.length > 1).map(([file, tasks]) => ({ file, tasks }));
}
const WEEK = '日一二三四五六';
/** 用完時刻：今天寫 HH:MM，不是今天加週幾；null 是照現在速度重設前用不完。 */
export const outWords = (at: number | null, now: number) =>
  at === null ? '重設前用不完' : '約 ' + (new Date(at).toDateString() === new Date(now).toDateString() ? '' : '週' + WEEK[new Date(at).getDay()] + ' ') + clock(at) + ' 用完';
/** POST /station/stop（N 組）：200 是停了；其餘（409 帶 reason、403 是 nonce 不對、0 是斷線）都由 stopWhy 說成中文。 */
export async function stopSession(id: string, nonce: string | undefined): Promise<{ ok: true } | { ok: false; why: string }> {
  const r = await postForm('/station/stop', { session: id, nonce: nonce ?? '' });
  if (r.ok) return { ok: true };
  let reason = r.why;
  try { reason = (JSON.parse(r.why) as { reason?: string }).reason ?? r.why; } catch { /* 純文字的回應照原樣 */ }
  return { ok: false, why: stopWhy(r.status, reason) };
}

/** 停止這個 session：按一次問「確定停止」，第二次才送；停不了的原因寫在下面。 */
function Stop({ row, nonce, onStopped }: { row: MRow; nonce?: string; onStopped(): void }) {
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  useEffect(() => { setAsk(false); setWhy(null); }, [row.id]);
  const go = async () => {
    setBusy(true);
    const r = await stopSession(row.id, nonce);
    setBusy(false);
    setAsk(false);
    if (r.ok) { setWhy(null); onStopped(); } else setWhy(r.why);
  };
  return (
    <section data-block="m-stop" className="m-sec" aria-label="停止 session">
      {ask
        ? <div className="m-sheet-acts"><span className="m-hold" dir="auto">停掉「{row.task || row.id.slice(0, 8)}」？</span>
            <Button variant="outline" className="m-btn" data-action="stop-cancel" onClick={() => setAsk(false)}>取消</Button>
            <Button variant="destructive" className="m-btn" data-action="stop" disabled={busy} onClick={() => void go()}>確定停止</Button></div>
        : <Button variant="outline" className="m-btn" data-action="stop-ask" onClick={() => setAsk(true)}><CircleStop aria-hidden="true" />停止這個 session</Button>}
      {why && <p className="m-field-err" role="alert">{why}</p>}
    </section>
  );
}

function Meter({ label, title, pct, mark, value, paint }: { label: string; title: string; pct: number; mark: number | null; value: string; paint: string }) {
  return <div className="m-meter" data-paint={paint} title={title}><span>{label}</span>
    <span className="m-meter-bar" role="img" aria-label={title}><span className="m-meter-fill" style={{ inlineSize: clamp(pct) }} />{mark !== null && <span className="m-meter-mark" style={{ insetInlineStart: clamp(mark) }} />}</span>
    <span className="m-meter-v tabular-nums">{value}</span></div>;
}
function Meters({ ctx, limits, now }: { ctx: MPhone['context']; limits: MPhone['limits']; now: number }) {
  const none = (label: string) => <div className="m-meter" data-paint="none"><span>{label}</span><span className="m-meter-bar" aria-hidden="true" /><span className="m-meter-v text-muted-foreground" title="還沒有讀數">—</span></div>;
  const [five, seven] = [limits?.five ?? null, limits?.seven ?? null];
  const [fp, sp] = [paceOf(limits?.fiveResets ?? null, FIVE_MS, now), paceOf(limits?.sevenResets ?? null, SEVEN_MS, now)];
  const dev = seven !== null && sp !== null ? seven - sp : null;
  return (
    <div className="m-meters">
      <h3 className="sr-only">額度</h3>
      {!ctx ? none('ctx') : ctx.at
        ? <Meter label="ctx" title={'context 已用 ' + kilo(ctx.tokens) + '，' + kilo(ctx.at) + ' 時壓縮'} pct={(ctx.tokens / ctx.at) * 100} mark={null} value={kilo(ctx.tokens) + '/' + kilo(ctx.at)} paint={ctx.tokens >= ctx.at ? 'over' : ctx.tokens >= ctx.at / 2 ? 'warn' : 'ok'} />
        : <Meter label="ctx" title={'context 已用 ' + kilo(ctx.tokens) + '，profile 沒設壓縮線'} pct={0} mark={null} value={kilo(ctx.tokens)} paint="ok" />}
      {five === null ? none('5h') : <Meter label="5h" title={'5 小時額度已用 ' + five + '%' + (fp === null ? '' : '，時間過了 ' + fp + '%')} pct={five} mark={fp} value={five + '%'} paint={five >= 95 ? 'over' : five >= 80 ? 'warn' : 'ok'} />}
      {seven === null ? none('7d') : <Meter label="7d" title={'7 天額度已用 ' + seven + '%' + (dev === null ? '' : '，比平均速度 ' + signed(dev))} pct={seven} mark={sp} value={seven + '%' + (dev === null ? '' : ' ' + signed(dev))} paint={seven >= 95 || (dev ?? 0) >= 14 ? 'over' : (dev ?? 0) >= 7 ? 'warn' : 'ok'} />}
    </div>
  );
}
function Counts({ bg, notes }: { bg: MPhone['background'] | null; notes: string[] | null }) {
  const shells = (bg ?? []).filter((b) => /bash|shell/i.test(b.type)).length;
  const last = notes && notes.length ? notes[notes.length - 1] : null;
  return (
    <div className="m-crows">
      <div className="m-crow"><Bot aria-hidden="true" /><span>背景代理</span><span className="m-crow-v tabular-nums">{bg ? bg.length - shells : '—'}</span></div>
      <div className="m-crow"><SquareTerminal aria-hidden="true" /><span>背景終端</span><span className="m-crow-v tabular-nums">{bg ? shells : '—'}</span></div>
      {last && <div className="m-crow"><FileText aria-hidden="true" /><span>筆記</span><span className="m-crow-l" dir="auto" title={last}>{last}</span><span className="m-crow-v tabular-nums">{notes!.length}</span></div>}
    </div>
  );
}
function Fold({ name, count, open, children }: { name: string; count?: string; open?: boolean; children: ReactNode }) {
  return <details className="m-fold" open={open}><summary className="m-fold-h"><ChevronRight className="m-fold-i" aria-hidden="true" /><span className="m-fold-n">{name}</span>{count && <span className="m-fold-c tabular-nums">{count}</span>}</summary><div className="m-fold-b">{children}</div></details>;
}
function Overview({ list, row, gate, phone, extra, all, now, sent }: { list: Poll<MobileModel>; row: MRow | null; gate: MGate | null; phone: Poll<MPhone>; extra: Extra | null; all: Extra[]; now: number; sent: boolean }) {
  const head = <div className="m-sec-head"><h2 id="ov-h" className="sd-h2">總覽</h2>{row && <span className="text-muted-foreground m-ov-of" dir="auto" title={row.task}>{row.task}</span>}</div>;
  const busy = list.loading || (row !== null && phone.loading);
  // Until mobile.json has answered once there is no list to be empty, and a failed first read is told in 等你.
  if (busy || !list.data) return <section data-block="m-overview" className="m-sec m-ov" aria-labelledby="ov-h" aria-busy={busy || undefined}>{head}{busy && <p className="sd-p text-muted-foreground">讀取中…</p>}</section>;
  if (!row) return <section data-block="m-overview" className="m-sec m-ov" aria-labelledby="ov-h">{head}<p className="sd-p">沒有 session 開著遠端。</p>
    <p className="sd-p text-muted-foreground">在電腦的 session 裡打 <code className="sd-code">/remote-control</code>，它的總覽就會出現在這裡；也可以在下面的清單點一個 session 看它的總覽。</p></section>;
  const p = phone.data;
  const g = p?.gate ?? (gate ? { questions: gate.questions, since: gate.since, until: gate.until } : null);
  const left = g ? leftOf(g.until, now) : 0;
  const clash = clashOf(extra, all);
  const a = row.away;
  const cells: Record<string, ReactNode> = {
    gate: !g ? null : sent
      ? <div className="m-need" role="status"><div className="m-need-h"><span className="sd-badge sd-badge-ok"><Check aria-hidden="true" />已送出</span><span className="text-muted-foreground">等 session 接手</span></div></div>
      : <div className="m-need"><div className="m-need-h"><b>{left > 0 ? 'gate 在等' : 'gate 已交回終端'}</b>{left > 0 && <span className="m-gate-left tabular-nums">還 {left.toLocaleString('zh-Hant')} 秒</span>}</div><p className="m-need-p" dir="auto">{g.questions[0]?.question ?? ''}</p></div>,
    clash: !clash.length ? null : (
      <div className="m-need">
        <div className="m-need-h"><Flag className="m-bad-ink" aria-hidden="true" /><b className="m-bad-ink">撞檔</b><span className="m-need-c tabular-nums">{clash.length} 個檔 · {new Set(clash.flatMap((c) => c.holders.map((h) => h.id))).size} 個 session</span></div>
        {clash.map((c) => <div key={c.file}><div className="m-cfile" title={c.file}>{c.file}</div>{c.holders.map((h) => <div key={h.id} className="m-holder"><span className="m-holder-t" dir="auto">{h.task || h.id.slice(0, 8)}</span><span className="m-holder-m">{h.stage || '—'}</span></div>)}</div>)}
      </div>
    ),
    away: !a ? null : (
      <div className="m-need">
        <div className="m-need-h"><Moon className="m-warn-ink" aria-hidden="true" /><b className="m-warn-ink">離開中 <span className="tabular-nums">{a.minutes}</span> 分</b></div>
        <span className="m-away-sum">代答 {a.preanswered.length} 站{a.stopped && <> · <span className="m-bad-ink">停在 {a.stopped.kind}：{a.stopped.command}</span></>}{a.stuck && <> · <span className="m-bad-ink">卡住：{a.stuck.why}{a.stuck.more ? '（另 ' + a.stuck.more + ' 個）' : ''}</span></>}</span>
      </div>
    ),
    task: (
      <Fold name="任務" count={row.stage || '—'} open>
        <p className="m-ov-task" dir="auto">{row.task || '未命名的任務'}</p>
        <p className="m-next"><b>下一步：</b><span dir="auto">{extra?.next ?? '—'}</span></p>
        <p className="m-meta"><span>完成 <b className="tabular-nums">{Math.max(0, row.route.indexOf(row.stage))}/{row.route.length}</b> 站</span><span>{row.route.join(' › ') || '—'}</span></p>
        <p className="m-meta"><span title="主對話的 model 與 effort">{extra?.model ?? '—'} · {extra?.effort ?? '—'}</span><span>遠端 {!extra ? '—' : extra.bridge ? <span className="m-ok-ink">✓ 連著</span> : '✗ 沒連'}</span></p>
      </Fold>
    ),
    limits: <Meters ctx={p?.context ?? null} limits={p?.limits ?? null} now={now} />,
    summary: <Counts bg={p ? p.background : null} notes={extra?.notes ?? null} />,
    spend: (
      <Fold name="花費" count={extra ? '已知 ' + money((extra.usd ?? 0) + (extra.agentUsd ?? 0)) : '—'}>
        {extra ? <p className="m-meta"><span>主對話 {money(extra.usd)}</span><span>agent {money(extra.agentUsd)}</span></p> : <p className="sd-p text-muted-foreground">手機讀不到花費；在電腦上開 station 的「花費」頁看。</p>}
      </Fold>
    ),
    foot: (
      <Fold name={'fankeel v' + (extra?.version ?? '—')}>
        <p className="m-meta"><span>fankeel v{extra?.version ?? '—'}</span><code className="sd-code">{row.id.slice(0, 8)}</code><span>/fankeel-panel 關閉</span></p>
      </Fold>
    ),
  };
  return (
    <section data-block="m-overview" className="m-sec m-ov" aria-labelledby="ov-h">
      {head}
      {phone.error && <Problem why={'讀不到總覽：/station/phone.json 回 ' + (phone.error.status || '不了') + '。'} next={'畫面停在 ' + hhmm(phone.at) + ' 讀到的樣子；ctx、5h、7d 的數字可能已經變了。'} act="重新讀取總覽" onRetry={phone.retry} />}
      {FIELDS.map((k) => (cells[k] ? <div key={k} data-field={k}>{cells[k]}</div> : null))}
    </section>
  );
}

type PairSaid = { text: string; kind: 'busy' | 'ok' | 'note' | 'bad' | 'field' };
function Pair({ auto, onSpent, onPaired }: { auto: string | null; onSpent?(): void; onPaired(): void }) {
  const [scan, setScan] = useState(false);
  const [typed, setTyped] = useState('');
  const [said, setSaid] = useState<PairSaid | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const refocus = useRef(false);
  const okNote = useRef<HTMLParagraphElement>(null);
  // A pairing code is spent on its first use, so a second effect run (StrictMode) must not post it again; onSpent has
  // Mobile drop it too, since changing tabs remounts Pair with a fresh ref.
  const tried = useRef<string | null>(null);
  const pair = async (text: string) => {
    setScan(false);
    const code = codeIn(text);
    if (!code) return setSaid({ text: '配對碼是 8 個英文字母或數字', kind: 'field' });
    setSaid({ text: '配對中…', kind: 'busy' });
    const r = await postForm('/station/remote/pair', { code, name: deviceName(navigator.userAgent) });
    if (!r.ok) return setSaid({ text: r.status === 0 ? '連不到測站：確認電腦醒著，再試一次。' : '配對沒成功（' + r.status + '）：' + r.why + '。到桌機 設定 › 手機遠端 拿新的碼再試。', kind: 'bad' });
    setSaid({ text: '配對好了，這頁會接著讀電腦上的 session', kind: 'ok' });
    onPaired();
  };
  useEffect(() => { if (auto && tried.current !== auto) { tried.current = auto; onSpent?.(); void pair(auto); } }, [auto]);
  // Success unmounts the focused submit, so focus goes to the note that replaces the form.
  useEffect(() => { if (said?.kind === 'ok') okNote.current?.focus(); }, [said?.kind]);
  // ScanQr calls onCancel for 取消 and for a camera or decoder that would not start alike: both land on the typed code.
  useEffect(() => { if (!scan && refocus.current) { refocus.current = false; box.current?.focus(); } }, [scan]);
  const cancel = () => { refocus.current = true; setScan(false); setSaid({ text: '沒用相機：打桌機 設定 › 手機遠端 上的 8 位配對碼', kind: 'note' }); };
  const loud = said?.kind === 'bad' || said?.kind === 'field';
  const note = said && <p id="m-pair-said" ref={okNote} className={loud ? 'm-field-err' : 'sd-p'} role={loud ? 'alert' : 'status'} tabIndex={said.kind === 'ok' ? -1 : undefined}>{said.text}</p>;
  return (
    <section data-block="m-pair" className="m-sec" aria-labelledby="m-pair-h">
      <h2 id="m-pair-h" className="sd-h2">配對這支手機</h2>
      {said?.kind === 'ok' ? note : scan ? <ScanQr onCode={(t) => void pair(t)} onCancel={cancel} /> : <>
        <Button variant="outline" className="m-btn" data-action="scan" onClick={() => setScan(true)}><QrCode aria-hidden="true" />掃桌機測站上的 QR</Button>
        <form className="m-pair-type" onSubmit={(e) => { e.preventDefault(); void pair(typed); }}>
          <input ref={box} className="m-own" aria-label="8 位配對碼" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} placeholder="8 位配對碼" value={typed}
            aria-invalid={said?.kind === 'field' || undefined} aria-describedby={said?.kind === 'field' ? 'm-pair-said' : undefined} onChange={(e) => setTyped(e.target.value)} />
          <Button type="submit" variant="outline" className="m-btn" data-action="pair" disabled={said?.kind === 'busy'}>配對這支手機</Button>
        </form>
        <p className="sd-p text-muted-foreground">QR 與 8 位配對碼在桌機的 設定 › 手機遠端。</p>
        {note}
      </>}
    </section>
  );
}

export function Mobile({ data, now, reload }: { data: StationData | null; load: Load; now: number; reload(): void }): ReactNode {
  const list = usePoll<MobileModel>('/station/mobile.json', 5000);
  const [tab, setTab] = useState<Tab>(() => tabOf(window.location.hash));
  const [panel, setPanel] = useState<Panel>(() => panelOf(window.location.hash));
  useEffect(() => {
    const on = () => { setTab(tabOf(window.location.hash)); setPanel(panelOf(window.location.hash)); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // 分頁鈕換分頁不走 hashchange：replaceState 改網址，焦點跟著方向鍵走（mockup.html pickTab）。
  const pickPanel = (p: Panel, focus: boolean) => {
    setPanel(p);
    history.replaceState(null, '', PANELS.find((x) => x.key === p)!.href);
    if (focus) document.getElementById('m-tab-' + p)?.focus();
  };
  const [sheet, setSheet] = useState<{ id: string; error: string | null } | null>(null);
  const [sent, setSent] = useState<Record<string, SentState>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const m = list.data;
  const gates = m ? m.gates : [];
  const rows = m ? [...m.stopped, ...m.tasks] : [];
  const selected = picked && rows.some((r) => r.id === picked) ? picked : (rows.find((r) => gates.some((g) => g.id === r.id))?.id ?? rows[0]?.id ?? null);
  const open = sheet ? (gates.find((g) => g.id === sheet.id) ?? null) : null;
  // lib/mobile.js drops a gate from mobile.json once it is answered, so a sent card is drawn from its own copy of the
  // gate; delivered ones are cleared when the user opens a gate. A same-id gate with a new `since` is that session's
  // next gate and is drawn open; the old entry is dropped, or it would come back as a delivery once that gate goes.
  // A held one is cancelled first: its POST carries no `since`, so it would land the old answers on the newer gate.
  useEffect(() => {
    const stale = (id: string, s: SentState) => gates.some((g) => g.id === id && g.since !== s.g.since);
    const gone = Object.entries(sent).filter(([id, s]) => stale(id, s));
    if (!gone.length) return;
    for (const [, s] of gone) if (s.phase === 'held') s.cancel();
    setSent((p) => Object.fromEntries(Object.entries(p).filter(([id, s]) => !stale(id, s))));
  }, [m]);
  const sentOf = (g: MGate) => (sent[g.id]?.g.since === g.since ? sent[g.id] : undefined);
  const cards: Card[] = [...gates.map((g) => ({ g, s: sentOf(g) })), ...Object.values(sent).filter((s) => !gates.some((g) => g.id === s.g.id)).map((s) => ({ g: s.g, s }))];
  const waiting = cards.filter((c) => !c.s).length;
  const progress = progressOf(data, now);
  const accounts = quotaLeft(data, now);
  const kpis = kpisOf(data, cards.filter((c) => !c.s).map((c) => c.g), now);
  const clashes = clashesOf(data);
  const stale: { count: number; last: string | null } = data ? stoppedOf(data.sessions, now) : { count: 0, last: null };
  const openTask = (id: string) => { setPicked(id); pickPanel('progress', false); };
  const sel = rows.find((r) => r.id === selected) ?? null;
  const phone = usePoll<MPhone>(tab === 'home' && sel ?'/station/phone.json?id=' + encodeURIComponent(sel.id) : null, 2000);
  const extras = (data?.sessions ?? []) as unknown as Extra[];
  const extra = sel ? (extras.find((s) => s.id === sel.id) ?? null) : null;
  const selGate = sel ? (gates.find((g) => g.id === sel.id) ?? null) : null;
  const selSent = Boolean(sel && sent[sel.id] && (!selGate || sentOf(selGate)));
  const [said, setSaid] = useState<{ id: string; why: string } | null>(null);
  // The URL's pairing code is posted only once mobile.json says 401 (old /m, assets/station/mobile.js:2071), and is
  // dropped once posted. pairOk keeps 首頁's pairing note up after mobile.json turns 200, until 首頁 is left.
  const [pairCode, setPairCode] = useState(() => codeIn(window.location.hash));
  const [pairOk, setPairOk] = useState(false);
  useEffect(() => setPairOk(false), [tab]);
  const unpaired = list.error?.status === 401;
  const paired = () => {
    if (tabOf(window.location.hash) === 'home') setPairOk(true);
    if (/^#\/pair\//.test(window.location.hash)) window.location.hash = '#/';
    list.retry();
  };
  const say = async (r: MRow, text: string) => {
    setSaid(null);
    const got = await postForm('/phone/say', { root: r.root, id: r.id, text, ...(data?.nonce ? { nonce: data.nonce } : {}) });
    if (!got.ok) setSaid({ id: r.id, why: sayRefusal(got.status, got.why) });
    return got.ok;
  };
  // 舊 /m 的「接上這個 session」（assets/station/mobile.js:1441, :2314）：沒接手的 session 送不出話（409）。
  const attach = async (r: MRow) => {
    setSaid(null);
    const got = await postForm('/phone/attach', { root: r.root, id: r.id, ...(data?.nonce ? { nonce: data.nonce } : {}) });
    if (!got.ok) return setSaid({ id: r.id, why: sayRefusal(got.status, got.why) });
    list.retry();
    phone.retry();
  };
  const drop =(id: string) => setSent((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== id)));
  // When the sheet goes, focus returns to its card: the open-gate on a plain close, the heading after a send (mockup-F10:705, :723).
  const back = useRef<string | null>(null);
  useEffect(() => {
    if (sheet || !back.current) return;
    const h = document.getElementById('gq-' + back.current);
    back.current = null;
    (h?.closest('[data-gate-state="sent"]') ? h : h?.closest('article')?.querySelector<HTMLElement>('[data-action="open-gate"]'))?.focus();
  }, [sheet, sent]);
  const openGate = (id: string) => { setSent((p) => Object.fromEntries(Object.entries(p).filter(([, s]) => s.phase === 'held'))); setSheet({ id, error: null }); };
  const answer = (g: MGate, answers: Record<string, string>, short: string) => {
    back.current = g.id;
    setSheet(null);
    sendHeld({ gate: { id: g.id, root: g.root }, answers, short, nonce: data?.nonce }, {
      fetchImpl: (u: string, i: RequestInit) => fetch(u, i),
      setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
      clearTimeout: (t: number) => window.clearTimeout(t),
      notify(kind: string, d: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') setSent((p) => ({ ...p, [g.id]: { g, short, at: Date.now(), phase: 'held', cancel: d.cancel ?? (() => false) } }));
        else if (kind === 'sent') { setSent((p) => (p[g.id] ? { ...p, [g.id]: { ...p[g.id], phase: 'sent' } } : p)); list.retry(); reload(); }
        else { drop(g.id); setSheet({ id: g.id, error: '沒送到：' + d.why + '。' + d.next }); }
      },
    });
  };
  const undo = (id: string) => {
    if (sent[id]?.cancel()) { drop(id); setSheet({ id, error: null }); }
    else setSent((p) => (p[id] ? { ...p, [id]: { ...p[id], late: true } } : p));
  };
  return (
    <div className="m-frame">
      <div data-block="m-phone" className="m-phone">
        <header data-block="m-topbar" className="m-top">
          <h1>{TABS.find((t) => t.key === tab)!.label}</h1>
          <span className="m-live" role="status">{list.error ? <><span className="m-live-dot" data-off="" aria-hidden="true" />連不到電腦</> : <><span className="m-live-dot" aria-hidden="true" />電腦連著</>}</span>
          <Button variant="ghost" className="m-icon-btn" data-action="theme" aria-label="切換深淺色" onClick={() => document.documentElement.classList.toggle('dark')}><Sun className="m-theme-light" aria-hidden="true" /><Moon className="m-theme-dark" aria-hidden="true" /></Button>
        </header>
        <main className="m-main">
          {tab === 'home' && <NowHead k={kpis} top={progress[0] ?? null} has={data !== null} now={now} onOpen={openTask} />}
          {tab === 'home' && (unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}
          {tab === 'home' && <NowTabs panel={panel} counts={{ blocked: waiting + clashes.length + (stale.count ? 1 : 0), quota: 0, progress: progress.length || rows.length }} onPick={pickPanel} />}
          {tab === 'home' && PANELS.map((p) => (
            <div key={p.key} role="tabpanel" id={'m-panel-' + p.key} aria-labelledby={'m-tab-' + p.key} className="m-panel" hidden={p.key !== panel}>
              {p.key === panel && p.key === 'blocked' && <><Gates poll={list} rows={rows.length} now={now} cards={cards} onOpen={openGate} onUndo={undo} /><Blocked clashes={clashes} stale={stale} /></>}
              {p.key === panel && p.key === 'quota' && <QuotaCard rows={accounts} has={data !== null} now={now} />}
              {p.key === panel && p.key === 'progress' && <>
                {progress.length ? <ProgressCard rows={progress} selected={selected} onPick={setPicked} /> : <Sessions poll={list} rows={rows} selected={selected} now={now} onPick={setPicked} />}
                <Overview list={list} row={sel} gate={selGate} phone={phone} extra={extra} all={extras} now={now} sent={selSent} />
                {sel && (
                  <section data-block="m-composer" className="m-sec" aria-label="給 Claude 的下一句">
                    {/* Composer keeps its own draft and photos, so a new session gets a new one. It empties them only once onSend
                        resolves true, so a refused send leaves the words in the box and the reason is shown under it. */}
                    {(sel.state === 'running' || sel.state === 'background') && phone.data && !phone.data.attached && (
                      <div className="m-att">
                        <Button variant="outline" className="m-btn" data-action="attach" onClick={() => void attach(sel)}><Smartphone aria-hidden="true" />接上這個 session</Button>
                        <p className="sd-p text-muted-foreground">{sel.state === 'background' ? '背景跑完、Claude 接著做完那一回合時，改由手機接手。' : '下一回合結束時改由手機接手，電腦會顯示它在手機上。'}</p>
                      </div>
                    )}
                    <Composer key={sel.id} sessionId={sel.id} root={sel.root} nonce={data?.nonce} onSend={(text) => say(sel, text)} />
                    {said?.id === sel.id && <p className="m-field-err m-say-err" role="alert">{said.why}</p>}
                  </section>
                )}
                {sel && <Stop row={sel} nonce={data?.nonce} onStopped={() => { list.retry(); reload(); }} />}
              </>}
            </div>
          ))}
          {tab === 'ask' && <Gates poll={list} rows={rows.length} now={now} cards={cards} onOpen={openGate} onUndo={undo} />}
          {tab === 'rc' && <><RcList poll={list} /><Pair auto={null} onPaired={paired} /></>}
          {tab === 'done' && <DoneList poll={list} />}
        </main>
        <nav data-block="m-tabbar" className="m-tabs" aria-label="分頁">
          {TABS.map(({ key, label, href, Icon }) => <a key={key} className="m-tab" href={href} aria-current={tab === key ? 'page' : undefined} aria-label={key === 'ask' && waiting ? '等你：' + waiting + ' 個關卡' : undefined}>
            <Icon aria-hidden="true" />{label}{key === 'ask' && waiting > 0 && <span className="m-tab-n" aria-hidden="true">{waiting}</span>}</a>)}
        </nav>
        <GateSheet g={open} error={sheet?.error ?? null} onClose={() => { back.current = sheet?.id ?? null; setSheet(null); }} onAnswer={(a, s) => open && answer(open, a, s)} />
      </div>
    </div>
  );
}
