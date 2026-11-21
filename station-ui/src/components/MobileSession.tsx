// station-ui/src/components/MobileSession.tsx — /m 的 session 頁（mockup.html screen-session）：頂部返回、任務、route 點點；中間對話
// （/station/phone.json 每 2 秒）；gate 開著時釘在底部（screen-session-gate）；底下一排圖示：接上遠端（接上後多一顆交還電腦）、改過的檔（角上檔數）、停止（按兩次）；說一句話用 MobileMedia 的 Composer（含麥克風）。
// 「改過的檔」整頁換成 MobileFiles。不 import Mobile.tsx：它 import 這裡。
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, CirclePause, CircleStop, Files, Laptop, Moon, Play, Smartphone, Wrench } from 'lucide-react';
import { Composer } from '@/components/MobileMedia';
import { MobileFiles, useChanged } from '@/components/MobileFiles';
import type { Changed } from '@/components/MobileFiles';
import { fetchTree } from '@/lib/files';
import type { TreeEntry } from '@/lib/files';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { sayRefusal, stopWhy } from '@/lib/phoneWhy';
import type { StationData } from '@/lib/route';

export type Line = { role: 'desktop' | 'phone' | 'assistant' | 'tool' | 'tool-end'; text?: string; tool?: string; label?: string; at?: number };
export type PQuestion = { question: string; header?: string; options: { label: string; description?: string }[]; multiSelect?: boolean };
export type PhoneView = { id: string; root: string; task: string; stage: string; route: string[]; state: string; attached: boolean; chat: Line[]; gate: { questions: PQuestion[]; since: number; until: number } | null; at?: number };
export type Item = { kind: 'say'; who: 'user' | 'ai'; text: string; key: number } | { kind: 'tools'; tools: { tool: string; label: string }[]; key: number };
type Row = { id: string; root?: string; pkey?: string; task?: string | null };
const ARM_MS = 4000;
const STATE = { gate: { word: '等你', Icon: CirclePause }, run: { word: '在跑', Icon: Play }, idle: { word: '停下來', Icon: Moon } };

/** 對話列：連著的 tool 收成一列（tool-end 不畫、不打斷）；desktop 與 phone 都是「你」。 */
export function itemsOf(chat: Line[]): Item[] {
  const out: Item[] = [];
  chat.forEach((l, i) => {
    if (l.role === 'tool-end') return;
    if (l.role === 'tool') {
      const t = { tool: l.tool || '?', label: l.label || '' };
      const last = out[out.length - 1];
      if (last && last.kind === 'tools') last.tools.push(t);
      else out.push({ kind: 'tools', tools: [t], key: i });
      return;
    }
    out.push({ kind: 'say', who: l.role === 'assistant' ? 'ai' : 'user', text: String(l.text ?? ''), key: i });
  });
  return out;
}
/** 「Read ×2 · Grep」：同名的工具合起來。 */
export function toolSum(tools: string[]) {
  const by = new Map<string, number>();
  for (const t of tools) by.set(t, (by.get(t) ?? 0) + 1);
  return [...by].map(([t, n]) => (n > 1 ? t + ' ×' + n : t)).join(' · ');
}
export const posOf = (stage: string, route: string[]) => (route.length && stage ? stage + ' ' + (route.indexOf(stage) + 1) + '/' + route.length : stage || '—');
/** /phone/say、/phone/attach 被拒的原因：這一頁的鈕叫「接上遠端」、斷線說「電腦」，其餘照 phoneWhy 的表。 */
export function sayWhy(status: number, why: string) {
  if (status === 0) return '送不到電腦：確認電腦醒著，再送一次。';
  if (why === 'the phone has not attached this session') return '這支手機還沒接上這個 session，所以沒送出。先按「接上遠端」再送。';
  return sayRefusal(status, why);
}
const reasonOf = (why: string) => {
  try { return (JSON.parse(why) as { reason?: string }).reason ?? why; } catch { return why; }
};

type Status = 'wait' | 'ok' | 'gone' | 'fail' | 'unpaired' | 'refused' | 'unlinked';
/** 別台電腦的 session 經 /station/peer/<machine>/ 讀（scripts/station.js、lib/peers.js forward）：401 是這支手機沒配對這台 station；
 *  403 不是沒配對（沒配對的 tailnet 手機先拿到 401），是這台只在 loopback 時擋下轉送，或那台自己的 403 被原樣轉回來；
 *  「no paired computer」的 404 與被拒的 token（502 refused）是這台沒和那台配對；其餘 502 是那台連不上，照讀不到處理、繼續讀。 */
const peerStatus = (status: number, why: string): Status | null =>
  status === 401 ? 'unpaired' : status === 403 ? 'refused' : (status === 404 && why.startsWith('no paired computer')) || (status === 502 && why.includes('refused this station')) ? 'unlinked' : null;

/** 這個 session 的 phone.json，每 2 秒；讀不到時留著上一次的。wait 是還沒回過，gone 是 404（session 不在了）。base 是別台電腦的轉送前綴。 */
function usePhone(id: string, base: string) {
  // read: this browser's Date.now() when view arrived, so its station-clock at can be carried forward.
  const [got, setGot] = useState<{ view: PhoneView | null; read: number | null; status: Status }>({ view: null, read: null, status: 'wait' });
  const [round, setRound] = useState(0);
  // retry runs from closures made before the end (an answer or stop still out), so it reads this ref, not got.status.
  const ended = useRef(false);
  useEffect(() => {
    let live = true;
    const once = async () => {
      const r = await getJson<PhoneView | null>(base + '/station/phone.json?id=' + encodeURIComponent(id));
      if (!live) return;
      // A 200 that is not JSON comes back !ok with status 200 (fetch.ts getJson); a JSON null is ok but no view.
      if (r.ok && r.data && typeof r.data === 'object') return setGot({ view: r.data, read: Date.now(), status: 'ok' });
      const peer = !r.ok && base ? peerStatus(r.status, r.why) : null;
      const gone = !r.ok && !peer && r.status === 404;
      // An ended session stays ended: a later 200 must not flip the page back to the chat.
      if (gone) { ended.current = true; live = false; window.clearInterval(t); }
      setGot((p) => ({ ...p, status: peer ?? (gone ? 'gone' : 'fail') }));
    };
    const t = window.setInterval(() => void once(), 2000);
    void once();
    return () => { live = false; window.clearInterval(t); };
  }, [id, base, round]);
  return { ...got, retry: () => { if (!ended.current) setRound((n) => n + 1); } };
}

/** 別台電腦的 session 改過的檔：和 MobileFiles 的 useChanged 同一個 changes 查詢（scope session:<id>），經 base（/station/peer/<machine>）轉送
 *  （lib/peers.js FORWARD）。base 或 project 空的就不讀：這台的 session 由 useChanged 讀。project 是那台的 root：phone.json 沒帶 pkey。 */
function usePeerChanged(base: string, project: string, session: string): Changed {
  const key = base + '\n' + project + '\n' + session;
  const [got, setGot] = useState<{ key: string; files: TreeEntry[] | null; error: boolean } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!base || !project) return undefined;
    let live = true;
    void fetchTree({ project, mode: 'changes', scope: 'session:' + session }, (u, i) => fetch(base + String(u), i)).then((r) => {
      if (!live) return;
      setGot(r.ok ? { key, files: r.data.entries.filter((e) => e.kind === 'file'), error: false } : { key, files: null, error: true });
    });
    return () => { live = false; };
  }, [base, project, session, key, round]);
  const mine = got && got.key === key ? got : null;
  return { session, files: mine ? mine.files : null, error: mine ? mine.error : false, retry: () => setRound((n) => n + 1) };
}

/** late：按了復原但計時已經到了（cancel 回 false），答案已經在送。 */
type Held = { short: string; at: number; phase: 'held' | 'late' | 'sent' };
/** 一次送出：cancel 在 HOLD_MS 內回 true；done 讓 Composer 知道收下（true）或留字（false）。 */
type Send = { cancel(): boolean; done(ok: boolean): void };
export const leftSecs = (until: number, now: number) => Math.max(0, Math.floor((until - now) / 1000));
/** 答案在按鈕與「已送出」上的短字：太長的切到 20 個字（照碼點切，不把 emoji 切半）。 */
const shortOf = (text: string) => { const cs = [...text]; return cs.length > 20 ? cs.slice(0, 20).join('') + '…' : text; };
const GONE_WHY = '沒送出：這題已經不在等了，可能已經在終端答了。';

/** gate 釘在底部（mockup.html screen-session-gate）：單題單選點選項就送（5 秒內可復原）；多題或複選每題選好再按送出（複選的幾個選項用「, 」接成一個答案）；過期的交回終端。 */
function GatePin({ id, gate, held, now, there, error, local, onAnswer, onUndo }: { id: string; gate: NonNullable<PhoneView['gate']>; held: Held | null; local: boolean; now: number; there: number; error: string | null; onAnswer(answers: Record<string, string>, short: string): void; onUndo(): void }) {
  const [picks, setPicks] = useState<Record<number, string[]>>({});
  const box = 'max-h-[50dvh] overflow-auto border-b p-3';
  if (held) {
    const secs = Math.ceil((held.at + HOLD_MS - Math.max(now, held.at)) / 1000);
    const can = held.phase === 'held' && secs > 0;
    return (
      <div data-block="m-gate-pin" data-state="sent" className={box}>
        <p role="status" dir="auto">已送出「{held.short}」{can ? <> · <span className="tabular-nums">{secs}</span> 秒內可以復原</> : held.phase === 'sent' ? ' · session 收到了' : ' · 來不及復原，答案已經在送了'}</p>
        {can && <div className="mt-2"><button type="button" className="m-btn" data-action="undo" onClick={onUndo}>復原答案</button></div>}
      </div>
    );
  }
  if (leftSecs(gate.until, there) <= 0) return <div data-block="m-gate-pin" data-state="gone" className={box}><p>hook 已把這題交回終端，要在電腦上答。</p></div>;
  const qs = gate.questions;
  const one = qs.length === 1;
  const tap = one && !qs[0].multiSelect;
  const all = qs.every((_, i) => picks[i]?.length);
  const pick = (qi: number, label: string, multi?: boolean) => setPicks((p) => {
    const had = p[qi] ?? [];
    return { ...p, [qi]: !multi ? [label] : had.includes(label) ? had.filter((l) => l !== label) : [...had, label] };
  });
  const send = () => {
    const short = one ? shortOf(optionsOf(qs[0]).filter((o) => picks[0].includes(o.label)).map((o) => o.short).join(', ')) : qs.length + ' 個答案';
    onAnswer(Object.fromEntries(qs.map((q, i) => [q.question, picks[i].join(', ')])), short);
  };
  return (
    <div data-block="m-gate-pin" className={box}>
      {qs.map((q, qi) => (
        <fieldset key={q.question} className="mb-2 min-w-0">
          <legend dir="auto" className="mb-1 font-medium [overflow-wrap:anywhere]">{q.question}</legend>
          {/* gap-2: adjacent 44px targets need 8px between them (Now.css:106 audit). */}
          <div className="flex flex-col gap-2">{optionsOf(q).map((o) => (
            <button key={o.label} type="button" className="m-btn" dir="auto" data-action={tap ? 'send' : 'pick'} aria-pressed={tap ? undefined : Boolean(picks[qi]?.includes(o.label))}
              onClick={() => (tap ? onAnswer({ [q.question]: o.label }, o.short) : pick(qi, o.label, q.multiSelect))}>{o.short}</button>
          ))}</div>
        </fieldset>
      ))}
      {!tap && <button type="button" className="m-btn" data-action="send" disabled={!all} onClick={send}>{all ? (one ? '送出答案' : '送出 ' + qs.length + ' 個答案') : one ? '先選一個以上' : '每一題都要有答案'}</button>}
      {error && <p className="m-field-err" role="alert">{error}</p>}
      {/* /f/ is a redirect into this station's desktop shell (scripts/station.js /f/<id>/<tab>): nothing there to pass on, so another computer's gate is answered here and its report read on that computer. */}
      {local && <a className="sd-link mt-2 inline-flex min-h-11 items-center" href={'/f/' + encodeURIComponent(id) + '/gate'}>看完整報告</a>}
    </div>
  );
}

function Back({ onBack }: { onBack(): void }) {
  return <button type="button" className="m-icon-btn" data-action="back" aria-label="回到現在" title="回到現在" onClick={onBack}><ChevronLeft aria-hidden="true" /></button>;
}

/** machine：別台電腦的 session（Mobile.tsx 的 #/s/<id>?m=<machine>）；沒給就是這台的。 */
type Props = { id: string; machine?: string; data: StationData; back(): void };
/** 換 session 就整頁重來：上一個的對話、root、按到一半的停止都不帶到新的 id。 */
export function MobileSession(p: Props) {
  return <SessionPage key={p.id + '@' + (p.machine ?? '')} {...p} />;
}

function SessionPage({ id, machine, data, back }: Props) {
  const base = machine ? '/station/peer/' + encodeURIComponent(machine) : '';
  const phone = usePhone(id, base);
  const v = phone.view;
  // station-data is this computer's: another one's session has no row, so its project is the root its phone.json names
  // and its changed files come through /station/peer/<machine>/ (usePeerChanged). Both hooks run every time; one reads.
  const row = machine ? null : ((data?.sessions ?? []) as unknown as Row[]).find((s) => s.id === id) ?? null;
  const project = machine ? (v?.root ?? '') : row?.pkey ?? '';
  const localChanged = useChanged(machine ? '' : project, id);
  const peerChanged = usePeerChanged(base, machine ? project : '', id);
  const changed = machine ? peerChanged : localChanged;
  const [files, setFiles] = useState(false);
  const [armed, setArmed] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const [gateErr, setGateErr] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // gate.until is the station's clock: count from phone.json's at plus the time since that read, as Mobile.tsx Gates does.
  const there = v?.at !== undefined && phone.read !== null ? v.at + Math.max(0, now - phone.read) : now;
  const sending = useRef<Send | null>(null);
  const gateOn = Boolean(v?.gate);
  const since = v?.gate?.since;
  // Restarted on each hold so the ticks land on its whole seconds, not up to 1 s behind them.
  useEffect(() => {
    if (!gateOn && !held) return undefined;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [gateOn, held?.at]);
  // since 變了（下一個 gate，或 gate 不在了）：扣著的答案是給上一個 gate 的，一律收回不送。
  // 下一個 gate 不聽舊答案的回音；gate 只是不在了時，已經送出去的那筆被拒還要看得到。
  useEffect(() => {
    const s = sending.current;
    const stopped = Boolean(s?.cancel());
    if (stopped) s!.done(false);
    if (stopped || since !== undefined) sending.current = null;
    setHeld(null);
    if (since !== undefined) setGateErr(null);
    else if (stopped) setGateErr(GONE_WHY);
  }, [since]);
  // The user left (Back, or another id remounts the page): a held answer is not sent.
  useEffect(() => () => { const s = sending.current; if (s?.cancel()) s.done(false); }, []);
  // The view on screen when the stop went through: only a later one that reads idle confirms it.
  const [stopping, setStopping] = useState<{ from: PhoneView | null } | null>(null);
  const log = useRef<HTMLOListElement>(null);
  const items = itemsOf(v?.chat ?? []);
  useEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [items.length, files]);
  useEffect(() => {
    if (!armed) return undefined;
    const t = window.setTimeout(() => setArmed(false), ARM_MS);
    return () => window.clearTimeout(t);
  }, [armed]);
  useEffect(() => { if (stopping && v && v !== stopping.from && v.state === 'idle') setStopping(null); }, [v, stopping]);
  // This station's nonce stays here: a post passed on to another computer goes with that computer's token.
  const mine = machine ? undefined : data?.nonce;
  const nonce: Record<string, string> = mine ? { nonce: mine } : {};
  const root = v?.root ?? row?.root ?? '';
  const task = v?.task || row?.task || '未命名的任務';
  const say = async (text: string) => {
    setSaid(null);
    const r = await postForm(base + '/phone/say', { root, id, text, ...nonce });
    if (!r.ok) setSaid(sayWhy(r.status, r.why));
    return r.ok;
  };
  /** 送一個答案；回的 Promise 在收下時是 true，被拒、復原或收回時是 false（Composer 靠它留字）。 */
  const answer = (answers: Record<string, string>, short: string) => new Promise<boolean>((done) => {
    setGateErr(null);
    const me: Send = { cancel: () => false, done };
    sending.current = me;
    sendHeld({ gate: { id, root }, answers, short, nonce: mine }, {
      fetchImpl: (u: string, i: RequestInit) => fetch(base + u, i),
      setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
      clearTimeout: (t: number) => window.clearTimeout(t),
      notify(kind: string, d: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') {
          if (d.cancel) me.cancel = d.cancel;
          setHeld({ short, at: Date.now(), phase: 'held' });
          return;
        }
        done(kind === 'sent');
        if (sending.current !== me) return;
        if (kind === 'sent') { setHeld((h) => (h ? { ...h, phase: 'sent' } : h)); phone.retry(); }
        else { setHeld(null); setGateErr('沒送到：' + d.why + '。' + d.next); }
      },
    });
  });
  const undo = () => {
    const s = sending.current;
    if (s?.cancel()) { sending.current = null; s.done(false); setHeld(null); }
    else setHeld((h) => (h && h.phase === 'held' ? { ...h, phase: 'late' } : h));
  };
  const attach = async () => {
    if (v?.attached) return;
    setSaid(null);
    const r = await postForm(base + '/phone/attach', { root, id, ...nonce });
    if (r.ok) phone.retry(); else setSaid(sayWhy(r.status, r.why));
  };
  /** 交還電腦（station-113）：POST /phone/detach，別台電腦的經 base 轉過去；收下就馬上再讀 phone.json，attached 變回 false。 */
  const detach = async () => {
    setSaid(null);
    const r = await postForm(base + '/phone/detach', { root, id, ...nonce });
    if (r.ok) phone.retry(); else setSaid(sayWhy(r.status, r.why));
  };
  const stop = async () => {
    if (!armed) return setArmed(true);
    setArmed(false);
    // Another computer's session stops on that computer, with this station's token for it and no nonce of ours.
    const r = await postForm(base + '/station/stop', { session: id, ...nonce });
    if (r.ok) { setStopping({ from: v }); phone.retry(); } else setSaid(stopWhy(r.status, reasonOf(r.why)));
  };
  if (files) return <MobileFiles changed={changed} project={project} task={task} onBack={() => setFiles(false)} />;
  if (phone.status === 'gone') {
    return (
      <div data-block="m-session" className="flex h-dvh flex-col">
        <header data-block="m-session-head" data-state="empty" className="m-top"><Back onBack={back} />
          <div className="min-w-0 flex-1"><h1>這個 session 已經結束了</h1><a className="sd-link" href="#/done">在「完成」看它做了什麼</a></div></header>
      </div>
    );
  }
  if (phone.status === 'refused') {
    return (
      <div data-block="m-session" data-state="refused" className="flex h-dvh flex-col">
        <header data-block="m-session-head" data-state="empty" className="m-top"><Back onBack={back} />
          <div className="min-w-0 flex-1"><h1>{'連 ' + machine + ' 被拒絕'}</h1></div></header>
        <div className="flex flex-col items-start gap-2 p-4">
          <p className="[overflow-wrap:anywhere]">{'這個 session 在 ' + machine + ' 上。連過去被拒絕了，讀不到對話；可以再試一次，或到 ' + machine + ' 的桌機上看。'}</p>
          <Button type="button" variant="outline" className="m-btn" data-action="retry" onClick={phone.retry}>再試一次</Button>
        </div>
      </div>
    );
  }
  if (phone.status === 'unpaired' || phone.status === 'unlinked') {
    const phoneSide = phone.status === 'unpaired';
    return (
      <div data-block="m-session" data-state={phone.status} className="flex h-dvh flex-col">
        <header data-block="m-session-head" data-state="empty" className="m-top"><Back onBack={back} />
          <div className="min-w-0 flex-1"><h1>{phoneSide ? '這支手機還沒配對' : '這台電腦還沒和 ' + machine + ' 配對'}</h1></div></header>
        <div className="flex flex-col items-start gap-2 p-4">
          <p className="[overflow-wrap:anywhere]">{phoneSide
            ? '這個 session 在 ' + machine + ' 上。別台電腦的 session 由這台轉過去，只有配對過的手機讀得到。'
            : '這個 session 在 ' + machine + ' 上，這台的 station 還沒和它配對，或配對失效了，轉不過去。到桌機 設定 › 另一台電腦的監控站 配對 ' + machine + '。'}</p>
          {phoneSide && <a className="sd-link" href="#/remote">到「遠端與配對」配對這支手機</a>}
        </div>
      </div>
    );
  }
  const route = v?.route ?? [];
  const at = route.indexOf(v?.stage ?? '');
  const st = STATE[v?.gate ? 'gate' : v?.state === 'idle' ? 'idle' : 'run'];
  const count = changed.files ? changed.files.length : null;
  return (
    <div data-block="m-session" className="flex h-dvh flex-col">
      <header data-block="m-session-head" className="m-top" aria-busy={!v || undefined}>
        <Back onBack={back} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate" dir="auto" title={task}>{task}</h1>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex gap-0.5" aria-hidden="true">{route.map((r, i) => <span key={r} data-d={i < at ? 'done' : i === at ? 'cur' : 'next'} className={'size-1.5 rounded-full bg-current' + (i > at ? ' opacity-30' : '')} />)}</span>
            <span>{posOf(v?.stage ?? '', route)}</span>
            {machine && <span className="min-w-0 truncate" title={'在 ' + machine + ' 上'}>{machine}</span>}
          </span>
        </div>
        <span className="inline-flex size-11 items-center justify-center" role="img" aria-label={posOf(v?.stage ?? '', route) + '，' + st.word} title={st.word}><st.Icon aria-hidden="true" /></span>
      </header>
      <ol ref={log} data-block="m-chat" role="log" tabIndex={0} aria-label={'和「' + task + '」的對話'} className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto p-3">
        {phone.status === 'wait' && <li className="text-muted-foreground">讀取中…</li>}
        {phone.status === 'fail' && (
          <li role="alert" className="flex flex-col items-start gap-2"><p className="font-medium">{machine ? '讀不到對話：連不到 ' + machine + '，那台電腦睡著了，或它的 station 關了。' : '讀不到對話：電腦沒回應。'}</p>{v && <p className="text-muted-foreground">上面停在上次讀到的樣子；底下還是可以說話。</p>}<Button type="button" variant="outline" className="m-btn" data-action="retry" onClick={phone.retry}>重新讀取對話</Button></li>
        )}
        {v && !items.length && <li className="text-muted-foreground">還沒有對話</li>}
        {items.map((it) => (it.kind === 'tools'
          ? <li key={it.key} className="text-xs text-muted-foreground"><details><summary className="flex min-h-11 cursor-pointer items-center gap-1" aria-label={it.tools.length + ' 個工具：' + toolSum(it.tools.map((t) => t.tool)) + '。點開看每一個'}><Wrench className="size-4" aria-hidden="true" /><span>{toolSum(it.tools.map((t) => t.tool))}</span></summary>
              <ol className="ps-5">{it.tools.map((t, i) => <li key={i} dir="auto" className="[overflow-wrap:anywhere]">{t.tool} {t.label}</li>)}</ol></details></li>
          : <li key={it.key} data-who={it.who} className={it.who === 'user' ? 'max-w-[85%] self-end rounded-lg bg-muted px-3 py-2' : 'px-1'}><span className="sr-only">{it.who === 'user' ? '你：' : 'Claude：'}</span><p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{it.text}</p></li>))}
      </ol>
      {/* The bar draws the one rule above it; the Composer's own border-t would be a second one. */}
      <div data-block="m-session-bar" data-state={armed ? 'armed' : said ? 'error' : undefined} className="border-t [&>form]:border-t-0">
        {v?.gate && <GatePin key={v.gate.since} id={id} gate={v.gate} held={held} now={now} there={there} error={gateErr} local={!machine} onAnswer={answer} onUndo={undo} />}
        {/* gap-2, not the plan's gap-1: adjacent 44px targets need 8px between them (Now.css:106 audit). pt-2: the chat log ends at
            the bar's 1px rule, so 4px left the log and these buttons 5px apart (render a11y, 412 and 305). */}
        <div className="flex items-center gap-2 px-2 pt-2">
          {/* Attached is aria-disabled, not disabled: it stays in the tab order, so its state is read and its focus ring drawn. */}
          <Button variant="outline" className="m-icon-btn" data-action="remote" aria-pressed={Boolean(v?.attached)} disabled={!v} aria-disabled={v?.attached || undefined} aria-label={v?.attached ? '手機已接上這個 session' : '接上遠端：下一回合結束時改由手機接手'} title="接上遠端" onClick={() => void attach()}><Smartphone aria-hidden="true" /></Button>
          {/* Only while attached: the remote button above is aria-disabled then, and this is the way back to the computer. */}
          {v?.attached && <Button variant="outline" className="m-icon-btn" data-action="detach" aria-label="交還電腦：改回由電腦接手這個 session" title="交還電腦" onClick={() => void detach()}><Laptop aria-hidden="true" /></Button>}
          {/* Stop and the changed-files tree go to the session's own computer: another one's through /station/peer/<machine>/ (lib/peers.js FORWARD). */}
          <Button variant="outline" className="m-icon-btn" data-action="files" disabled={!project} aria-label={'改過的檔：' + (count ?? '—') + ' 個'} title="改過的檔" onClick={() => { changed.retry(); setFiles(true); }}>
            <Files aria-hidden="true" />{count !== null && <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-[10px] text-primary-foreground tabular-nums" aria-hidden="true">{count}</span>}
          </Button>
          <Button variant={armed ? 'destructive' : 'outline'} className={armed ? 'm-btn ms-auto' : 'm-icon-btn ms-auto'} data-action="stop" data-armed={armed || undefined} disabled={Boolean(stopping)} aria-busy={Boolean(stopping) || undefined} aria-label={stopping ? '正在停止「' + task + '」' : armed ? '再按一次停止「' + task + '」' : '停止這個 session：按兩次才停'} title="停止" onClick={() => void stop()}>
            <CircleStop aria-hidden="true" />{armed && <span aria-hidden="true">再按一次停止</span>}
          </Button>
        </div>
        {said && <p className="m-field-err px-3 pt-2" role="alert">{said}</p>}
        {/* With its gate gone there is no pin to carry the refusal. */}
        {gateErr && !v?.gate && <p className="m-field-err px-3 pt-2" role="alert">{gateErr}</p>}
        {stopping && <p className="px-3 pt-2 text-[13px] text-muted-foreground" role="status">已送出停止，等它停下來…</p>}
        {/* One Composer for both: a swapped key would remount it and drop the draft. */}
        <Composer sessionId={id} root={root} nonce={mine} base={base || undefined}
          onSend={v?.gate && v.gate.questions.length === 1 && !held && leftSecs(v.gate.until, there) > 0 ? (text) => answer({ [v.gate!.questions[0].question]: text }, shortOf(text)) : say} />
      </div>
    </div>
  );
}
