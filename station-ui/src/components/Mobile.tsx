// station-ui/src/components/Mobile.tsx — /m 手機頁（.fankeel/build/2026-11-19-m-redesign/mockup.html）：只有「現在」「完成」兩個分頁，可以左右滑。
// 現在：gate 卡在最上面、撞檔與停了收成一行、開著的 session 一列一個；點卡或點列進 #/s/<id>，畫 J2 的 MobileSession（對話、回 gate、
// 說一句話、停止都在那一頁）。清單每 5 秒讀 /station/mobile.json；props.data 是 App 讀的 station-data.js，沒配對時是 null。
// 配對與遠端對話清單收在頂列的「遠端與配對」面板（missing-features.md 第 19 列）。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, TouchEvent } from 'react';
import { ChevronRight, CircleAlert, CircleCheck, CircleDashed, CirclePause, CirclePlay, Flag, House, Moon, QrCode, Smartphone, Sun, Timer, X } from 'lucide-react';
import { MobileSession } from '@/components/MobileSession';
import { ScanQr } from '@/components/MobileMedia';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { getJson, postForm } from '@/lib/fetch';
import { codeIn } from '@/lib/scan';
import overviewFields from '../../../lib/overview-fields.json';
import { clock } from '@/lib/live';
import { dur, median } from '@/lib/format';
import { isWaiting, stoppedOf, usd } from '@/lib/model.js';
import { sayRefusal, stopWhy } from '@/lib/phoneWhy';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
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
export type Tab = 'home' | 'done' | 'session';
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
type St = 'gate' | 'run' | 'idle' | 'stuck';
/** 卡住：離開中被停在某個指令，或 away 說它卡住了。 */
export const stateOf = (r: MRow): St => (r.gate || r.state === 'gate' ? 'gate' : r.away?.stuck || r.away?.stopped ? 'stuck' : r.state === 'idle' ? 'idle' : 'run');
/** #/done 是完成；#/s/<id> 與 #/s/<id>/gate（lib/render.js:299 印給手機的 gate 連結）都是那個 session 的頁；其餘（含舊的 #/ask、#/rc、#/quota、#/progress、#/pair/<碼>）都是現在。 */
const SESSION_HASH = /^#\/s\/([^/]+)(?:\/gate)?$/;
export const tabOf = (hash: string): Tab => (hash === '#/done' ? 'done' : SESSION_HASH.test(hash) ? 'session' : 'home');
export const sessionOf = (hash: string): string | null => { const m = SESSION_HASH.exec(hash); return m ? decodeURIComponent(m[1]) : null; };
export const sessionHref = (id: string) => '#/s/' + encodeURIComponent(id);
const TABS: { key: 'home' | 'done'; label: string; href: string; Icon: typeof House }[] = [
  { key: 'home', label: '現在', href: '#/', Icon: House }, { key: 'done', label: '完成', href: '#/done', Icon: CircleCheck },
];
const STATE_WORD: Record<St, string> = { gate: '等你', run: '在跑', idle: '停下來', stuck: '卡住' };
const ST_ICON: Record<St, typeof House> = { gate: CirclePause, run: CirclePlay, idle: CircleDashed, stuck: Flag };
/** route 上每一站：走過的 done、現在這站 cur、還沒到的 next；stage 不在 route 上時全部是 next。 */
export const dotsOf = (route: string[], stage: string): Array<'done' | 'cur' | 'next'> => {
  const at = route.indexOf(stage);
  return route.map((_, i) => (at < 0 || i > at ? 'next' : i === at ? 'cur' : 'done'));
};
export const whereOf = (route: string[], stage: string) => {
  const at = route.indexOf(stage);
  return at < 0 ? stage || '—' : stage + ' 第 ' + (at + 1) + ' 站，共 ' + route.length + ' 站';
};
function Dots({ route, stage }: { route: string[]; stage: string }) {
  return <span className="msx-dots" aria-hidden="true">{dotsOf(route, stage).map((d, i) => <span key={i} data-d={d} />)}</span>;
}
function StateIcon({ st }: { st: St }) {
  const Icon = ST_ICON[st];
  return <span className="msx-st" data-state={st} title={STATE_WORD[st]}><Icon aria-hidden="true" /></span>;
}
/** 左右滑換分頁（design.md 版面原則：分頁之間可以左右滑）：橫向至少 SWIPE_PX，且至少是直向的兩倍才算。 */
export const SWIPE_PX = 64;
export const swipeOf = (dx: number, dy: number): 'next' | 'prev' | null => (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 2 * Math.abs(dy) ? null : dx < 0 ? 'next' : 'prev');

export function Problem({ why, next, act, onRetry }: { why: string; next: string; act: string; onRetry(): void }) {
  return <div className="m-problem" role="alert"><p className="sd-p font-medium">{why}</p><p className="sd-p text-muted-foreground">{next}</p><Button variant="outline" className="m-btn" data-action="retry" onClick={onRetry}>{act}</Button></div>;
}

function ReadProblem({ poll }: { poll: Poll<MobileModel> }) {
  if (!poll.error) return null;
  const host = poll.data ? poll.data.host : 'station';
  return poll.error.status === 401
    ? <Problem why="這支手機還沒配對，或配對失效了。" next="在「現在」或右上角的「遠端與配對」掃桌機 設定 › 手機遠端 的 QR，或打 8 位配對碼；配對好這頁會自己接上。" act="重新連到電腦" onRetry={poll.retry} />
    : <Problem why={'連不到電腦：' + host + ' 上次回應在 ' + hhmm(poll.at) + '。'} next={'電腦睡著了，或 station 關了；醒來後這頁會自己接上，卡片照 ' + hhmm(poll.at) + ' 的樣子留著。'} act="重新連到電腦" onRetry={poll.retry} />;
}

function GateCard({ g, now }: { g: MGate; now: number }) {
  const left = leftOf(g.until, now);
  const n = g.questions.length;
  const said = g.questions[0]?.question ?? '這個關卡沒有問題可答';
  const when = left > 0 ? '還 ' + leftWords(left) + ' 可以從手機答' : '已交回終端，要在電腦上答';
  return (
    <li><a className="sd-gate m-card mg-card" href={sessionHref(g.id)} data-action="open-session" data-gate={g.id}
      aria-label={'打開「' + g.task + '」的對話：' + said + '（' + whereOf(g.route, g.stage) + (n > 1 ? '，' + n + ' 題' : '') + '，' + when + '）'}>
      <span className="mg-top"><StateIcon st="gate" /><span className="mg-task" dir="auto">{g.task}</span>
        <span className="mg-left">{left > 0 ? <Timer aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}<span className="tabular-nums">{left > 0 ? leftWords(left) : '交回終端'}</span></span></span>
      <span className="m-card-q mg-q" dir="auto">{said}</span>
      <span className="mg-foot"><Dots route={g.route} stage={g.stage} /><span className="mg-stage">{g.stage}</span>{n > 1 && <span className="mg-n">{n} 題</span>}<ChevronRight className="ic-flip mg-go" aria-hidden="true" /></span>
    </a></li>
  );
}

const FIRST_CARDS = 3;
/** 現在最上面：等你的 gate 卡，點了進那個 session 的頁回答（mockup m-gates）。 */
function Gates({ poll, now }: { poll: Poll<MobileModel>; now: number }) {
  const [all, setAll] = useState(false);
  const gates = poll.data ? poll.data.gates : [];
  const head = poll.loading ? <h2 id="mg-h" className="sr-only">等你：讀取中…</h2>
    : !poll.data ? <h2 id="mg-h" className="sr-only">等你</h2>
    : gates.length ? <h2 id="mg-h" className="mg-count">{gates.length} 個 session 在等你</h2>
    : <h2 id="mg-h" className="mg-none"><CircleCheck aria-hidden="true" />沒有人在等你</h2>;
  return (
    <section data-block="m-gates" className="m-sec" aria-labelledby="mg-h" aria-busy={poll.loading || undefined}>
      {head}
      <ReadProblem poll={poll} />
      {poll.loading && <><span className="m-sk m-sk-q" /><span className="m-sk m-sk-card" /></>}
      {gates.length > 0 && <ul className="mg-list">{(all ? gates : gates.slice(0, FIRST_CARDS)).map((g) => <GateCard key={g.id} g={g} now={now} />)}</ul>}
      {gates.length > FIRST_CARDS && <Button variant="outline" className="m-btn m-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '收起' : '再顯示 ' + (gates.length - FIRST_CARDS) + ' 張'}</Button>}
    </section>
  );
}

const MAX_ROWS = 8;
/** 開著的 session：一列一個連結，整列點進 session 頁；不原地展開、沒有 ⋮（mockup m-sessions）。 */
function Sessions({ poll, rows, now }: { poll: Poll<MobileModel>; rows: MRow[]; now: number }) {
  const [all, setAll] = useState(false);
  return (
    <section data-block="m-sessions" className="m-sec" aria-labelledby="ms-h" aria-busy={poll.loading || undefined}>
      <div className="m-sec-head"><h2 id="ms-h" className="sd-h2">開著的 session</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{rows.length} 個</span>}</div>
      {poll.loading && <><span className="m-sk" /><span className="m-sk m-sk-short" /><span className="m-sk" /></>}
      {poll.data && rows.length === 0 && <><p className="sd-p">沒有 session 開著。</p><p className="sd-p text-muted-foreground">在電腦開 Claude Code、打 /fankeel 開一個任務，這裡就會列出來。</p></>}
      {rows.length > 0 && <ul className="msx-list">{(all ? rows : rows.slice(0, MAX_ROWS)).map((r) => {
        const st = stateOf(r);
        const name = r.task || '未命名的任務';
        const ago = r.updated === null ? '' : '，' + dur(now - r.updated) + '前有動靜';
        return <li key={r.id} className="msx-item" data-state={st}><a className="msx-row" href={sessionHref(r.id)} data-action="open-session" aria-label={name + '：' + STATE_WORD[st] + '，' + whereOf(r.route, r.stage) + ago + '。點開看對話'}>
          <StateIcon st={st} /><span className="msx-main"><span className="ms-name" dir="auto">{name}</span><Dots route={r.route} stage={r.stage} /></span><ChevronRight className="ic-flip msx-go" aria-hidden="true" />
        </a></li>;
      })}</ul>}
      {rows.length > MAX_ROWS && <Button variant="outline" className="m-btn msx-more" data-action="all-sessions" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '只看前 ' + MAX_ROWS + ' 個' : '再顯示 ' + (rows.length - MAX_ROWS) + ' 個'}</Button>}
    </section>
  );
}

/** 撞檔與停了沒收收成一行（missing-features.md 第 1、2、19 列）；點開看哪些檔、誰在改，停了的到桌機 工作 清掉。 */
function Blocked({ clashes, stale }: { clashes: { file: string; tasks: string[] }[]; stale: { count: number; last: string | null } }) {
  if (!clashes.length && !stale.count) return null;
  const said = [clashes.length ? clashes.length + ' 個檔撞了' : '', stale.count ? stale.count + ' 個停了沒收' : ''].filter(Boolean).join(' · ');
  return (
    <details data-block="m-blocked" className="m-fold m-blocked">
      <summary className="m-fold-h" data-action="blocked"><Flag className="m-bad-ink" aria-hidden="true" /><span className="m-fold-n">{said}</span><ChevronRight className="m-fold-i" aria-hidden="true" /></summary>
      <ul className="m-rows m-fold-b">
        {clashes.map((c) => <li key={c.file} className="m-row" data-kind="clash"><code className="m-row-name sd-code" title={c.file}>{c.file}</code><span className="m-row-2" dir="auto">{c.tasks.join('、')} 都在改</span></li>)}
        {stale.count > 0 && <li className="m-row" data-kind="stop"><span className="m-row-name">{stale.count} 個 session 停了沒收</span><span className="m-row-2">最久的 {stale.last ?? '—'} · <a className="sd-link" href={'/?full=1' + hrefOf('work')}>到桌機 工作 清掉</a></span></li>}
      </ul>
    </details>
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
/** 一個在 resets 重置、長 span 的窗已經過了幾 %（舊 /m paceOf，assets/station/mobile.js:330）。 */
export const paceOf = (resets: number | null, span: number, now: number) => (resets === null ? null : Math.max(0, Math.min(100, Math.round((1 - (resets - now) / span) * 100))));
export const kilo = (n: number) => (n >= 1e6 ? Math.round(n / 1e5) / 10 + 'M' : Math.round(n / 1e3) + 'k');
/** 撞檔：這個 session 認領的檔也被別的在跑的 session 認領。 */
export function clashOf(me: Extra | null, all: Extra[]) {
  if (!me) return [];
  return (me.claims ?? []).map((file) => ({ file, holders: all.filter((s) => s.id !== me.id && s.state === 'live' && (s.claims ?? []).includes(file)) })).filter((c) => c.holders.length > 0);
}
export { codeIn };
export const deviceName = (ua: string) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : '手機');
export { sayRefusal, stopWhy };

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
  return Object.fromEntries(Object.entries(by).map(([k, xs]) => [k, median(xs) ?? 0]));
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

/** 頂列「遠端與配對」：遠端對話清單與配對這支手機，收在底部面板（missing-features.md 第 19 列）。 */
function RemoteSheet({ poll, onClose, onPaired }: { poll: Poll<MobileModel>; onClose(): void; onPaired(): void }) {
  return (
    <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent data-block="m-remote-sheet" className="m-sheet">
        <DrawerHeader className="m-sheet-head text-start">
          <div className="m-sheet-top"><Smartphone aria-hidden="true" /><DrawerTitle className="sd-h2 m-sheet-h">遠端與配對</DrawerTitle>
            <Button variant="outline" className="m-icon-btn" data-action="close-sheet" aria-label="關閉" onClick={onClose}><X aria-hidden="true" /></Button></div>
          <DrawerDescription className="sr-only">每台電腦上開過 Remote Control 的 session，與配對這支手機</DrawerDescription>
        </DrawerHeader>
        <div className="m-sheet-body m-remote"><RcList poll={poll} /><Pair auto={null} onPaired={onPaired} /></div>
      </DrawerContent>
    </Drawer>
  );
}

export function Mobile({ data, load, now, reload }: { data: StationData | null; load: Load; now: number; reload(): void }): ReactNode {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const tab = tabOf(hash);
  const sid = sessionOf(hash);
  const go = (h: string) => { window.location.hash = h; };
  // session 頁的資料由 MobileSession 自己讀；回到現在時 usePoll 還留著上一次的清單，不會閃讀取中。
  const list = usePoll<MobileModel>(tab === 'session' ? null : '/station/mobile.json', 5000);
  const [remote, setRemote] = useState(false);
  // 網址帶的配對碼只在 mobile.json 回 401 時送一次（舊 /m，assets/station/mobile.js:2071），送過就丟；pairOk 讓「配對好了」留到離開現在為止。
  const [pairCode, setPairCode] = useState(() => codeIn(window.location.hash));
  const [pairOk, setPairOk] = useState(false);
  useEffect(() => setPairOk(false), [tab]);
  const unpaired = list.error?.status === 401;
  const paired = () => {
    if (tabOf(window.location.hash) === 'home') setPairOk(true);
    if (/^#\/pair\//.test(window.location.hash)) go('#/');
    list.retry();
    reload();
  };
  const m = list.data;
  const rows = m ? [...m.stopped, ...m.tasks] : [];
  const waiting = m ? m.gates.length : 0;
  const clashes = clashesOf(data);
  const stale: { count: number; last: string | null } = data ? stoppedOf(data.sessions, now) : { count: 0, last: null };
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onStart = (e: TouchEvent) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null; };
  const onEnd = (e: TouchEvent) => {
    const s = touch.current;
    const t = e.changedTouches[0];
    touch.current = null;
    const to = s && t ? swipeOf(t.clientX - s.x, t.clientY - s.y) : null;
    if (to === 'next' && tab === 'home') go('#/done');
    if (to === 'prev' && tab === 'done') go('#/');
  };
  // Inside .m-phone: the shared sd-link, m-top and m-btn rules that give MobileSession its 44px targets are scoped to it.
  if (tab === 'session' && sid) return (
    <div className="m-frame">
      <div data-block="m-phone" className="m-phone">
        {data ? <MobileSession id={sid} data={data} back={() => go('#/')} /> : (
          <main className="m-main">
            <p className="sd-p text-muted-foreground" role="status">{load.error ? '讀不到這個 session：電腦連不上，或這支手機還沒配對。' : '讀取中…'}</p>
            <a className="sd-link" href="#/">回到現在</a>
          </main>
        )}
      </div>
    </div>
  );
  return (
    <div className="m-frame">
      <div data-block="m-phone" className="m-phone">
        <header data-block="m-topbar" className="m-top">
          <h1>{tab === 'done' ? '完成' : '現在'}</h1>
          <span className="m-live" role="status">{list.error ? <><span className="m-live-dot" data-off="" aria-hidden="true" />連不到電腦</> : <><span className="m-live-dot" aria-hidden="true" />電腦連著</>}</span>
          <Button variant="ghost" className="m-icon-btn" data-action="remote" aria-label="遠端與配對" title="遠端與配對" onClick={() => setRemote(true)}><Smartphone aria-hidden="true" /></Button>
          <Button variant="ghost" className="m-icon-btn" data-action="theme" aria-label="切換深淺色" onClick={() => document.documentElement.classList.toggle('dark')}><Sun className="m-theme-light" aria-hidden="true" /><Moon className="m-theme-dark" aria-hidden="true" /></Button>
        </header>
        <main className="m-main m-swipe" onTouchStart={onStart} onTouchEnd={onEnd}>
          {tab === 'home' && <>
            <Gates poll={list} now={now} />
            {(unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}
            <Blocked clashes={clashes} stale={stale} />
            <Sessions poll={list} rows={rows} now={now} />
          </>}
          {tab === 'done' && <DoneList poll={list} />}
        </main>
        <nav data-block="m-tabbar" className="m-tabs" aria-label="分頁">
          {TABS.map(({ key, label, href, Icon }) => <a key={key} className="m-tab" href={href} data-action={'tab-' + key} aria-current={tab === key ? 'page' : undefined} aria-label={key === 'home' && waiting ? '現在：' + waiting + ' 個在等你' : undefined}>
            <Icon aria-hidden="true" />{label}{key === 'home' && waiting > 0 && <span className="m-tab-n" aria-hidden="true">{waiting}</span>}</a>)}
        </nav>
        {remote && <RemoteSheet poll={list} onClose={() => setRemote(false)} onPaired={() => { list.retry(); reload(); }} />}
      </div>
    </div>
  );
}
