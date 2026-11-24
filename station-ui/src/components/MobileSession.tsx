// station-ui/src/components/MobileSession.tsx — /m 的 session 頁（prototype.html m-session）：推進去的一層 ← 任務名 •••；分頁 對話 · 進度 · Diff · 派工 · TODO
// （點、方向鍵或在內容上左右滑換）；底部回覆框不用先接上（lib/phone.js say 先接上再送），帶快捷 問判官 · 下一站 · 全部 skill；••• 放交還電腦、停止、複製 session id。
// 不讀 station-data.js：root、專案、任務都從 /station/phone.json（每 2 秒）來。一層 sheet 一筆 history，手機的返回先關 sheet。不 import Mobile.tsx：它 import 這裡。
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, ChevronUp, CirclePause, CircleStop, Copy, Ellipsis, Laptop, Moon, Play, Wrench } from 'lucide-react';
import { Composer } from '@/components/MobileMedia';
import { MobileFiles, useChanged } from '@/components/MobileFiles';
import { AskReport, OTHER, answerOf, answersOf, splitAsk, stemOf } from '@/components/MobileAsk';
import { RECOMMENDED, bareLabel } from '@/lib/model.js';
import { MobileTodos } from '@/components/MobileTodos';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { getJson, postForm } from '@/lib/fetch';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { sayRefusal, stopWhy } from '@/lib/phoneWhy';

export type Line = { role: 'desktop' | 'phone' | 'assistant' | 'tool' | 'tool-end'; text?: string; tool?: string; label?: string; at?: number };
export type PQuestion = { question: string; header?: string; options: { label: string; description?: string }[]; multiSelect?: boolean };
/** background.json 的一筆（lib/phone.js writeBackground）：還在背景跑的 agent 或指令。 */
export type Bg = { id: string; type: string; status: string; description: string; command: string; since: number };
export type PhoneView = { id: string; root: string; task: string; project?: string; stage: string; route: string[]; state: string; attached: boolean; chat: Line[]; background?: Bg[]; jussay?: boolean | null; gate: { questions: PQuestion[]; since: number; until: number; plain?: string[]; report?: string | null } | null; at?: number };
export type Item = { kind: 'say'; who: 'user' | 'ai'; text: string; key: number } | { kind: 'tools'; tools: { tool: string; label: string }[]; key: number };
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
/** /phone/say、/phone/detach 被拒的原因：斷線說「電腦」；session 沒在跑、手機也沒接著時的 409（scripts/station.js:1400）說它沒在跑；其餘照 phoneWhy 的表。 */
export function sayWhy(status: number, why: string) {
  if (status === 0) return '送不到電腦：確認電腦醒著，再送一次。';
  if (why === 'no live session to send the reply to') return '沒送出：這個 session 現在沒在跑，回覆沒有地方收。在電腦上讓它跑起來，再送一次。';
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

/** late：按了復原但計時已經到了（cancel 回 false），答案已經在送。 */
type Held = { short: string; at: number; phase: 'held' | 'late' | 'sent' };
/** 一次送出：cancel 在 HOLD_MS 內回 true；done 讓 Composer 知道收下（true）或留字（false）。 */
type Send = { cancel(): boolean; done(ok: boolean): void };
export const leftSecs = (until: number, now: number) => Math.max(0, Math.floor((until - now) / 1000));
/** 答案在按鈕與「已送出」上的短字：太長的切到 20 個字（照碼點切，不把 emoji 切半）。 */
const shortOf = (text: string) => { const cs = [...text]; return cs.length > 20 ? cs.slice(0, 20).join('') + '…' : text; };
const GONE_WHY = '沒送出：這題已經不在等了，可能已經在終端答了。';

/** 「已送出」上的字：一題是那個答案（去掉 (Recommended)、切到 20 個字），幾題是「N 個答案」。複選是 MobileAsk 用「, 」接起來的，一個一個去掉。 */
export function shortOfAnswers(qs: PQuestion[], answers: Record<string, string>) {
  if (qs.length !== 1) return qs.length + ' 個答案';
  const a = answers[qs[0].question] ?? '';
  const opts = optionsOf(qs[0]);
  const bare = (x: string) => opts.find((o) => o.label === x)?.short ?? x;
  return shortOf(qs[0].multiSelect ? a.split(', ').map(bare).join(', ') : bare(a));
}

/** 回覆框上方的 gate 列（prototype m-gate-peek）：題目一行、剩幾秒、「回答這題」開 sheet；扣著的答案在這裡倒數與復原；過期的交回終端。 */
function GatePeek({ gate, held, now, there, error, off, onOpen, onUndo }: { gate: NonNullable<PhoneView['gate']>; held: Held | null; now: number; there: number; error: string | null; off: boolean; onOpen(): void; onUndo(): void }) {
  const box = 'flex flex-col gap-2 border-b p-3';
  if (held) {
    const secs = Math.ceil((held.at + HOLD_MS - Math.max(now, held.at)) / 1000);
    const can = held.phase === 'held' && secs > 0;
    return (
      <div data-block="m-gate-peek" data-state="sent" className={box}>
        <p role="status" dir="auto">已送出「{held.short}」{can ? <> · <span className="tabular-nums">{secs}</span> 秒內可以復原</> : held.phase === 'sent' ? ' · session 收到了' : ' · 來不及復原，答案已經在送了'}</p>
        {can && <div><button type="button" className="m-btn" data-action="undo" onClick={onUndo}>復原答案</button></div>}
      </div>
    );
  }
  const left = leftSecs(gate.until, there);
  if (left <= 0) return <div data-block="m-gate-peek" data-state="gone" className={box}><p>hook 已把這題交回終端，要在電腦上答。</p></div>;
  const n = gate.questions.length;
  return (
    <div data-block="m-gate-peek" className={box}>
      <p className="flex items-center gap-2"><CirclePause className="size-4 shrink-0" aria-hidden="true" /><span dir="auto" className="min-w-0 flex-1 truncate">{gate.questions[0]?.question ?? '等你回答'}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{(n > 1 ? n + ' 題 · ' : '') + '還有 ' + left + ' 秒'}</span></p>
      {off ? <p className="text-xs text-muted-foreground">那台電腦連不上，開機後才能答</p>
        : <Button type="button" className="m-btn" data-action="open-gate" disabled={!n} onClick={onOpen}>{n > 1 ? '回答 ' + n + ' 題' : '回答這題'}<ChevronUp aria-hidden="true" /></Button>}
      {error && <p className="m-field-err" role="alert">{error}</p>}
    </div>
  );
}

/** 選了之後多久跳到下一題（design §11）：先讓打勾看得到；「其他」與複選不跳。 */
export const ADVANCE_MS = 220;

type OptProps = { role: 'radio' | 'checkbox'; on: boolean; label: string; rec: boolean; description?: string; disabled?: boolean; onClick(): void };
/** 一個選項（照 MobileAsk 的 Opt）：說明夾到兩行，選了才整段展開。 */
function GateOpt({ role, on, label, rec, description, disabled, onClick }: OptProps) {
  const mark = 'mt-0.5 grid size-5 shrink-0 place-items-center border ' + (role === 'checkbox' ? 'rounded-sm' : 'rounded-full') + (on ? ' border-primary bg-primary text-primary-foreground' : '');
  return (
    <button type="button" role={role} aria-checked={on} data-action="pick" data-rec={rec || undefined} disabled={disabled} onClick={onClick} className="flex min-h-11 w-full items-start gap-3 rounded-lg border bg-card p-3 text-start">
      <span aria-hidden="true" className={mark}>{on ? <Check className="size-3.5" /> : null}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span dir="auto" className="font-medium">{label}{rec ? <span className="ms-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal">建議</span> : null}</span>
        {description ? <small dir="auto" className={'text-sm text-muted-foreground' + (on ? '' : ' line-clamp-2')}>{description}</small> : null}
      </span>
    </button>
  );
}

/** mockup F1 的三格：sheet 開著時 gate 已經答完了（empty）、題目還沒到（loading）、這台讀不到（error）。 */
type AskState = 'empty' | 'loading' | 'error';
type AskProps = { questions: PQuestion[]; plain: string[]; report: string | null; state?: AskState; disabled?: boolean; onSend(answers: Record<string, string>): void; onClose?(): void; onRetry?(): void };
/** sheet 裡的題目（design §11，mockup F1）：一次一題，‹ ›、左右滑或題號 chips 換題；選了 ADVANCE_MS 後跳下一題；
 *  報告收成「為什麼這樣建議」一列、在自己的捲動區；底部釘著「已選 n / m 題」與送出，沒答完也能送，沒選的照建議（answersOf）。 */
function GateAsk(p: AskProps) {
  const qs = p.questions, n = qs.length, uid = useId();
  const sig = qs.map((q) => q.question).join('\n');
  const [seen, setSeen] = useState(sig);
  const [cur, setCur] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev' | null>(null);
  const [picks, setPicks] = useState<string[][]>(() => qs.map(() => []));
  const [other, setOther] = useState<string[]>(() => qs.map(() => ''));
  // at: the question on screen, read by the advance timer and the swipe, which run from closures made earlier.
  const at = useRef(0);
  at.current = cur;
  const timer = useRef<number | undefined>(undefined);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const pane = useRef<HTMLDivElement>(null);
  // 換了一組題目（同一個 session 的下一個提問）：選過的不帶過去；同一組每 2 秒重讀一次不算換。
  if (seen !== sig) { setSeen(sig); setCur(0); setDir(null); setPicks(qs.map(() => [])); setOther(qs.map(() => '')); }
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!dir) return;
    if (pane.current) pane.current.scrollTop = 0;
    pane.current?.querySelector<HTMLElement>('[data-page] h2')?.focus({ preventScroll: true });
  }, [cur, dir]);
  const go = (k: number) => {
    if (k < 0 || k >= n || k === at.current) return;
    window.clearTimeout(timer.current);
    setDir(k > at.current ? 'next' : 'prev');
    at.current = k;
    setCur(k);
  };
  const done = (i: number) => answerOf(qs[i], picks[i] ?? [], other[i] ?? '') !== null;
  const hasRec = (q: PQuestion) => q.options.some((o) => RECOMMENDED.test(o.label));
  const nDone = qs.filter((_, i) => done(i)).length;
  const nRec = qs.filter((q, i) => !done(i) && hasRec(q)).length;
  const nFirst = qs.filter((q, i) => !done(i) && !hasRec(q) && q.options.length > 0).length;
  const rest = [nRec ? nRec + ' 題照建議' : '', nFirst ? nFirst + ' 題送第一個' : ''].filter(Boolean).join('、');
  const word = (i: number) => (picks[i] ?? []).map((l) => (l === OTHER ? (other[i] ?? '').trim() : bareLabel(l))).filter(Boolean).join('、');
  const label = n === 1 && done(0) ? '送出「' + word(0) + '」' : '送出' + (n > 1 ? ' ' + n + ' 個答案' : '') + (rest ? '（' + rest + '）' : '');
  const pick = (qi: number, l: string) => {
    const multi = Boolean(qs[qi].multiSelect);
    setPicks((all) => all.map((c, i) => (i !== qi ? c : multi ? (c.includes(l) ? c.filter((x) => x !== l) : [...c, l]) : [l])));
    if (multi || l === OTHER || qi + 1 >= n) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (at.current === qi) go(qi + 1); }, ADVANCE_MS);
  };
  const type = (qi: number, t: string) => setOther((all) => all.map((x, i) => (i === qi ? t : x)));
  if (p.state === 'empty') return (
    <div data-block="m-ask" data-state="empty" className="flex flex-col gap-2 px-4 py-4">
      <p className="font-medium">這道 gate 已經答完了</p>
      <p className="text-sm text-muted-foreground">電腦上已經回答過，session 已往下走；下一個提問會出現在「等你」。</p>
      <div><Button type="button" variant="outline" className="m-btn" data-action="close-gate" onClick={p.onClose}>回到對話</Button></div>
    </div>
  );
  if (p.state === 'loading') return (
    <div data-block="m-ask" data-state="loading" aria-busy="true" className="flex flex-col gap-2 px-4 py-4">
      <span className="sr-only">正在讀這道 gate 的題目</span>
      <span aria-hidden="true" data-skel="meta" className="h-3 w-24 animate-pulse rounded bg-muted" />
      <span aria-hidden="true" data-skel="title" className="h-5 w-3/4 animate-pulse rounded bg-muted" />
      {[0, 1, 2].map((k) => <span key={k} aria-hidden="true" data-skel="opt" className="h-16 animate-pulse rounded-lg bg-muted" />)}
    </div>
  );
  if (p.state === 'error') return (
    <div data-block="m-ask" data-state="error" role="alert" className="flex flex-col gap-2 px-4 py-4">
      <p className="m-field-err">讀不到這道 gate 的題目</p>
      <p className="text-sm text-muted-foreground">電腦沒有回應。電腦醒來後這裡會自己重讀，也可以現在重試；你在這裡選過的答案會留著。</p>
      <div><Button type="button" variant="outline" className="m-btn" data-action="retry" onClick={p.onRetry}>重新讀取題目</Button></div>
    </div>
  );
  const q = qs[cur];
  if (!q) return null;
  const stem = splitAsk(stemOf(q.question)), multi = Boolean(q.multiSelect), role = multi ? 'checkbox' : 'radio';
  const on = picks[cur] ?? [];
  const qid = uid + '-q';
  return (
    <div data-block="m-ask" className="flex min-h-0 flex-1 flex-col">
      {p.report || p.plain.length ? (
        <details data-block="m-ask-why">
          <summary data-action="why"><ChevronRight aria-hidden="true" className="size-4 shrink-0" /><span>為什麼這樣建議</span></summary>
          <div data-scroll="report"><AskReport report={p.report} plain={p.plain} /></div>
        </details>
      ) : null}
      <div ref={pane} data-scroll="ask" className="min-h-0 flex-1 overflow-y-auto px-4 pb-4"
        onTouchStart={(e) => { const t = e.touches[0]; touch.current = t && !(e.target as HTMLElement).closest('textarea') ? { x: t.clientX, y: t.clientY } : null; }}
        onTouchEnd={(e) => {
          const s = touch.current, t = e.changedTouches[0];
          touch.current = null;
          const d = s && t ? paneSwipe(s.x, t.clientX - s.x, t.clientY - s.y, window.innerWidth) : 0;
          if (d) go(at.current + d);
        }}>
        <p className="sr-only" aria-live="polite">{dir ? '第 ' + (cur + 1) + ' 題，共 ' + n + ' 題' : ''}</p>
        <section key={cur} data-page data-qp={cur} data-in={dir ?? undefined} aria-labelledby={qid} className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">{(n > 1 ? '第 ' + (cur + 1) + ' 題，共 ' + n + ' 題 · ' : '') + (q.header ?? '')}{multi ? <> · <b>可以選幾個</b></> : null}</p>
          {stem.pre ? <p dir="auto" className="whitespace-pre-line text-sm text-muted-foreground">{stem.pre}</p> : null}
          <h2 id={qid} tabIndex={-1} dir="auto" className="outline-none">{stem.ask}</h2>
          {stem.post ? <p dir="auto" className="whitespace-pre-line text-sm text-muted-foreground">{stem.post}</p> : null}
          <div role={multi ? 'group' : 'radiogroup'} aria-labelledby={qid} className="flex flex-col gap-2 pt-1">
            {q.options.map((o) => <GateOpt key={o.label} role={role} on={on.includes(o.label)} label={bareLabel(o.label)} rec={RECOMMENDED.test(o.label)} description={o.description} disabled={p.disabled} onClick={() => pick(cur, o.label)} />)}
            <GateOpt role={role} on={on.includes(OTHER)} label="其他（自己寫）" rec={false} description="選項都不對時寫你的答案，Claude 會讀到原文。" disabled={p.disabled} onClick={() => pick(cur, OTHER)} />
            {on.includes(OTHER) ? (
              <label className="flex flex-col gap-1 text-sm"><span>{'你的答案' + (multi ? '（跟勾的一起送出）' : '')}</span>
                <textarea autoFocus rows={3} dir="auto" enterKeyHint="done" value={other[cur] ?? ''} disabled={p.disabled} onChange={(e) => type(cur, e.target.value)} /></label>
            ) : null}
          </div>
        </section>
      </div>
      <div data-block="m-ask-foot" className="flex flex-col gap-2 border-t px-4">
        {n > 1 ? (
          <div data-block="m-ask-pager">
            <button type="button" data-action="prev" aria-label="上一題" title="上一題" disabled={cur === 0} onClick={() => go(cur - 1)}><ChevronLeft aria-hidden="true" className="size-5" /></button>
            <nav aria-label="題號" className="flex gap-2">
              {qs.map((x, i) => (
                <button key={i} type="button" data-step={i} data-done={done(i) || undefined} aria-current={i === cur ? 'step' : undefined} onClick={() => go(i)} className="flex min-h-11 items-center">
                  <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-muted text-xs">{done(i) ? <Check className="size-3.5" /> : i + 1}</span>
                  <span className="sr-only">{'第 ' + (i + 1) + ' 題' + (x.header ? ' ' + x.header : '') + (done(i) ? '，已選' : '，還沒選')}</span>
                </button>
              ))}
            </nav>
            <button type="button" data-action="next" aria-label="下一題" title="下一題" disabled={cur === n - 1} onClick={() => go(cur + 1)}><ChevronRight aria-hidden="true" className="size-5" /></button>
          </div>
        ) : null}
        <p className="text-xs text-muted-foreground">送出後 5 秒內可以復原</p>
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-xs text-muted-foreground">已選 <b className="tabular-nums text-foreground">{nDone + ' / ' + n}</b> 題</p>
          <Button type="button" data-action="send" disabled={p.disabled} onClick={() => p.onSend(answersOf(qs, picks, other))}>{label}</Button>
        </div>
      </div>
    </div>
  );
}
/** 回答的 sheet（prototype m-gate-sheet）：GateAsk 一次畫一題、底部釘著已選幾題與送出；送出就收起，扣著的答案在 GatePeek 倒數。
 *  state 有值時（mockup F1 的三格）gate 可能已經不在，所以 gate 可以是 null；GateAsk 留在同一個位置，選過的答案不丟。 */
function GateSheet({ id, task, gate, state, local, off, onSend, onClose, onRetry }: { id: string; task: string; gate: PhoneView['gate']; state?: AskState; local: boolean; off: boolean; onSend(answers: Record<string, string>): void; onClose(): void; onRetry(): void }) {
  const n = gate?.questions.length ?? 0;
  return (
    <Sheet block="m-gate-sheet" title={'回答「' + task + '」' + (n > 1 ? '的 ' + n + ' 題' : '')} hint="選好就送出；送出後 5 秒內可以在回覆框上方復原" onClose={onClose}>
      {/* /f/ is a redirect into this station's desktop shell (scripts/station.js /f/<id>/<tab>): another computer's report is read on that computer. */}
      {local && !state && <a className="sd-link inline-flex min-h-11 items-center" href={'/f/' + encodeURIComponent(id) + '/gate'}>看完整報告</a>}
      <Button type="button" variant="outline" className="m-btn self-end" data-action="close-gate" onClick={onClose}>稍後再答</Button>
      {off && <p className="text-xs text-muted-foreground">那台電腦連不上，開機後才能答</p>}
      <div className="flex min-h-0 flex-1 flex-col">
        <GateAsk questions={gate?.questions ?? []} plain={gate?.plain ?? []} report={gate?.report ?? null} state={state} disabled={off} onSend={onSend} onClose={onClose} onRetry={onRetry} />
      </div>
    </Sheet>
  );
}

export const TABS = ['對話', '進度', 'Diff', '派工', 'TODO'];
type Skill = { name: string; cmd: string };
/** 叫 fankeel 做事（prototype SKILLS）：cmd 送進 /phone/say，這一回合結束時 session 讀到；看 diff 的 cmd 空著，是切到 Diff 分頁。 */
export const SKILLS: Skill[] = [
  { name: '暫停', cmd: '/fankeel pause' }, { name: '下一站', cmd: '/fankeel next' }, { name: '問判官', cmd: '/fankeel-ask' },
  { name: '看 diff', cmd: '' }, { name: '從 TODO 開任務', cmd: '/fankeel start' },
];
const QUICK = ['問判官', '下一站'].map((n) => SKILLS.find((k) => k.name === n)!);
export type Disp = { label: string; bg: boolean };
/** 派工分頁：phone.json 的對話（最後 50 則）裡的 Agent／Task 呼叫，再加上還在背景跑的（background.json）。 */
export function dispatchesOf(chat: Line[], bg: Bg[]): Disp[] {
  const sent = chat.filter((l) => l.role === 'tool' && (l.tool === 'Agent' || l.tool === 'Task')).map((l) => ({ label: l.label || String(l.tool), bg: false }));
  return [...sent, ...bg.map((b) => ({ label: b.description || b.command || b.id, bg: true }))];
}
const EDGE = 24;
/** 分頁之間左右滑：離螢幕邊 24px 內起手的不算（那是 Android 的手勢返回，design §1），橫移 60px 以上、直移 40px 以內才換；+1 下一頁、-1 上一頁。 */
export function paneSwipe(x0: number, dx: number, dy: number, width: number): -1 | 0 | 1 {
  if (x0 <= EDGE || x0 >= width - EDGE || Math.abs(dx) < 60 || Math.abs(dy) > 40) return 0;
  return dx < 0 ? 1 : -1;
}

type Layer = 'more' | 'skills' | 'gate';
/** 一層 sheet 一筆 history entry：手機的返回（popstate）先關 sheet，再回上一頁；按鈕關的也退掉自己那筆。換一層不再多推一筆。 */
function useLayer() {
  const [layer, setLayer] = useState<Layer | null>(null);
  const pushed = useRef(false);
  useEffect(() => {
    const on = () => { pushed.current = false; setLayer(null); };
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const open = (l: Layer) => {
    if (!pushed.current) { window.history.pushState({ mLayer: l }, ''); pushed.current = true; }
    setLayer(l);
  };
  const close = () => {
    setLayer(null);
    if (pushed.current) { pushed.current = false; window.history.back(); }
  };
  return { layer, open, close };
}

/** 底部升起的 sheet（vaul Drawer，和 Mobile.tsx 的額度、遠端同一套）：往下拉、點外面或返回都收起。 */
function Sheet({ block, title, hint, onClose, children }: { block: string; title: string; hint: string; onClose(): void; children: ReactNode }) {
  return (
    <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent data-block={block} className="m-sheet">
        <DrawerHeader className="m-sheet-head text-start"><DrawerTitle className="sd-h2 m-sheet-h">{title}</DrawerTitle><DrawerDescription className="sr-only">{hint}</DrawerDescription></DrawerHeader>
        <div className="m-sheet-body flex flex-col gap-2 p-3">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}

/** 進度分頁（prototype progressPane）：now 放在最上面（現在這題）；站點一列一站，完成／這一站／還沒到。 */
function Progress({ v, now }: { v: PhoneView | null; now?: ReactNode }) {
  if (!v) return <p className="p-4 text-muted-foreground">讀取中…</p>;
  const route = v.route ?? [];
  const at = route.indexOf(v.stage);
  return (
    <>
      {now}
      {route.length ? (
        <section aria-labelledby="mp-route">
          <h2 id="mp-route" className="sd-h2 px-3 pt-3">站點</h2>
          <ol data-block="m-route">{route.map((r, k) => (
            <li key={r} data-d={k < at ? 'done' : k === at ? 'cur' : 'next'} className="flex min-h-11 items-center justify-between gap-2 border-b px-3">
              <span className={k <= at ? 'font-medium' : 'text-muted-foreground'}>{r}</span>
              <span className="text-xs text-muted-foreground">{k < at ? '完成' : k === at ? (v.gate ? '等你回答' : '這一站') : '還沒到'}</span>
            </li>
          ))}</ol>
        </section>
      ) : <p className="p-4 text-muted-foreground">一般 session，沒有站點也沒有關卡。</p>}
    </>
  );
}

function Dispatch({ list }: { list: Disp[] }) {
  if (!list.length) return <div className="p-4"><p className="font-medium">沒有派工</p><p className="text-muted-foreground">這個 session 還沒派 agent 出去；它派工時會列在這裡。想找人看一下，可以從 skill 面板叫「問判官」。</p></div>;
  return (
    <>
      <ul data-block="m-dispatch">{list.map((d, i) => (
        <li key={i} className="flex min-h-11 items-center justify-between gap-2 border-b px-3"><span dir="auto" className="min-w-0 [overflow-wrap:anywhere]">{d.label}</span><span className="shrink-0 text-xs text-muted-foreground">{d.bg ? '背景跑著' : '派出'}</span></li>
      ))}</ul>
      <p className="p-3 text-xs text-muted-foreground">只列最近 50 則對話裡的派工；完整的到電腦上看。</p>
    </>
  );
}

function Back({ onBack }: { onBack(): void }) {
  return <button type="button" className="m-icon-btn" data-action="back" aria-label="返回" title="返回" onClick={onBack}><ChevronLeft aria-hidden="true" /></button>;
}

/** machine：別台電腦的 session（#/s/<id>?m=<machine>）；沒給就是這台的。 */
type Props = { id: string; machine?: string; back(): void };
/** since：送出前最後讀到的 phone.json at（station 的鐘）；只有比它晚的 phone 列才算帶回這一句。 */
type Echo = { key: number; text: string; skill?: string; since: number };
/** 換 session 就整頁重來：上一個的對話、root、按到一半的停止都不帶到新的 id。 */
export function MobileSession(p: Props) {
  return <SessionPage key={p.id + '@' + (p.machine ?? '')} {...p} />;
}

function SessionPage({ id, machine, back }: Props) {
  const base = machine ? '/station/peer/' + encodeURIComponent(machine) : '';
  const phone = usePhone(id, base);
  const v = phone.view;
  // 這台與別台一樣：專案就是 phone.json 的 root，改過的檔經 base 讀（別台的走 /station/peer/<machine>/）。
  const root = v?.root ?? '';
  const changed = useChanged(root, id, base);
  const layers = useLayer();
  const [pane, setPane] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [echo, setEcho] = useState<Echo[]>([]);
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
  // 別台電腦連不上時，它的 gate 只能等開機後再答（design §1：an off machine shows no answer buttons）。
  const off = Boolean(machine) && phone.status === 'fail';
  // waiting 只看 gate 本身（還在、沒扣著答案、沒過時）：usePhone 一次 502 之後還會再讀，sheet 收起來會把 MobileAsk 選到一半的答案丟掉。
  const waiting = Boolean(v?.gate?.questions.length) && !held && leftSecs(v?.gate?.until ?? 0, there) > 0;
  const canAsk = waiting && !off;
  // mockup F1's three cards, while the sheet is up: this station not answering (another computer's stays H's 開機後才能答),
  // the gate gone (answered elsewhere), or its questions not here yet. A held answer has already folded the sheet.
  const askState = phone.status === 'fail' && !machine ? 'error' : !v ? 'loading' : !v.gate ? 'empty' : !v.gate.questions.length ? 'loading' : undefined;
  const sheetState = held ? undefined : askState === 'error' ? 'error' : waiting ? undefined : askState;
  // 每個新 gate 自己升起一次（design F1：點列進來時 sheet 已升起）；稍後再答之後留在回覆框上方的 gate 列。gate 不在等了才收起。
  const rose = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!waiting) { if (layers.layer === 'gate' && !sheetState) layers.close(); return; }
    if (!canAsk || rose.current === since) return;
    rose.current = since;
    layers.open('gate');
  }, [since, waiting, canAsk, sheetState]);
  // The view on screen when the stop went through: only a later one that reads idle confirms it.
  const [stopping, setStopping] = useState<{ from: PhoneView | null } | null>(null);
  const log = useRef<HTMLOListElement>(null);
  const chat = v?.chat ?? [];
  const items = itemsOf(chat);
  // 送出的那句留在對話底、標「已送達」，直到 phone.json 的對話自己帶回同一句；同一句送兩次（問判官、繼續），早先那列不算。
  const mine = echo.filter((e) => !chat.some((l) => l.role === 'phone' && l.text === e.text && (l.at ?? 0) > e.since));
  useEffect(() => { const el = log.current; if (el) el.scrollTop = el.scrollHeight; }, [items.length, mine.length, pane]);
  useEffect(() => {
    if (!armed) return undefined;
    const t = window.setTimeout(() => setArmed(false), ARM_MS);
    return () => window.clearTimeout(t);
  }, [armed]);
  useEffect(() => { if (stopping && v && v !== stopping.from && v.state === 'idle') setStopping(null); }, [v, stopping]);
  const task = v?.task || '未命名的任務';
  const say = async (text: string, skill?: string) => {
    setSaid(null);
    const since = v?.at ?? 0;
    const r = await postForm(base + '/phone/say', { root, id, text });
    if (!r.ok) { setSaid(sayWhy(r.status, r.why)); return false; }
    setEcho((e) => [...e, { key: e.length, text, skill, since }]);
    setPane(0);
    return true;
  };
  /** 送一個答案；回的 Promise 在收下時是 true，被拒、復原或收回時是 false（Composer 靠它留字）。 */
  const answer = (answers: Record<string, string>, short: string) => new Promise<boolean>((done) => {
    setGateErr(null);
    const me: Send = { cancel: () => false, done };
    sending.current = me;
    // answer.js destructures nonce, so tsc wants the key; answerBody sends undefined as nonce='', and the paired phone's device cookie authorises /answer.
    sendHeld({ gate: { id, root }, answers, short, nonce: undefined }, {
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
  /** 交還電腦（station-113）：POST /phone/detach，別台電腦的經 base 轉過去；收下就馬上再讀 phone.json，attached 變回 false。 */
  const detach = async () => {
    layers.close();
    setSaid(null);
    const r = await postForm(base + '/phone/detach', { root, id });
    if (r.ok) phone.retry(); else setSaid(sayWhy(r.status, r.why));
  };
  const stop = async () => {
    if (!armed) return setArmed(true);
    setArmed(false);
    layers.close();
    // Another computer's session stops on that computer, with this station's token for it.
    const r = await postForm(base + '/station/stop', { session: id });
    if (r.ok) { setStopping({ from: v }); phone.retry(); } else setSaid(stopWhy(r.status, reasonOf(r.why)));
  };
  const copyId = async () => {
    setSaid(null);
    try {
      if (!navigator.clipboard) throw new Error('no clipboard');
      await navigator.clipboard.writeText(id);
      layers.close();
    } catch {
      // 手機走 http 沒有剪貼簿，或使用者拒絕：把 id 寫出來讓人自己長按複製。
      layers.close();
      setSaid('沒複製到 session id：這個瀏覽器不讓網頁用剪貼簿。id 是 ' + id + '，長按選起來複製。');
    }
  };
  /** 這顆 skill 現在不能按的原因；能按是空字串。 */
  const offOf = (k: Skill) => (!v ? '還在讀對話' : k.cmd && !(v.route ?? []).length ? '一般 session，沒有 route' : k.name === '下一站' && v.gate ? '先回答關卡' : '');
  const run = (k: Skill) => { layers.close(); if (k.cmd) void say(k.cmd, k.name); else setPane(2); };
  if (phone.status === 'gone') {
    return (
      <div data-block="m-session" className="flex h-dvh flex-col">
        <header data-block="m-session-head" data-state="empty" className="m-top"><Back onBack={back} />
          <div className="min-w-0 flex-1"><h1>這個 session 已經結束了</h1></div></header>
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
  const st = STATE[v?.gate ? 'gate' : v?.state === 'idle' ? 'idle' : 'run'];
  const pos = posOf(v?.stage ?? '', route);
  const disp = dispatchesOf(chat, v?.background ?? []);
  const counts = [0, v?.gate ? 1 : 0, changed.files?.length ?? 0, disp.length, 0];
  const go = (k: number) => { const n = Math.max(0, Math.min(TABS.length - 1, k)); setPane(n); document.getElementById('mt-' + n)?.focus(); };
  const chatLog = (
    <ol ref={log} data-block="m-chat" role="log" tabIndex={0} aria-label={'和「' + task + '」的對話'} className="flex h-full flex-col gap-2 overflow-auto p-3">
      {phone.status === 'wait' && <li className="text-muted-foreground">讀取中…</li>}
      {phone.status === 'fail' && (
        <li role="alert" className="flex flex-col items-start gap-2"><p className="font-medium">{machine ? '讀不到對話：連不到 ' + machine + '，那台電腦睡著了，或它的 station 關了。' : '讀不到對話：電腦沒回應。'}</p>{v && <p className="text-muted-foreground">上面停在上次讀到的樣子；底下還是可以說話。</p>}<Button type="button" variant="outline" className="m-btn" data-action="retry" onClick={phone.retry}>重新讀取對話</Button></li>
      )}
      {v && !items.length && !mine.length && <li className="text-muted-foreground">還沒有對話</li>}
      {items.map((it) => (it.kind === 'tools'
        ? <li key={it.key} className="text-xs text-muted-foreground"><details><summary className="flex min-h-11 cursor-pointer items-center gap-1" aria-label={it.tools.length + ' 個工具：' + toolSum(it.tools.map((t) => t.tool)) + '。點開看每一個'}><Wrench className="size-4" aria-hidden="true" /><span>{toolSum(it.tools.map((t) => t.tool))}</span></summary>
            <ol className="ps-5">{it.tools.map((t, i) => <li key={i} dir="auto" className="[overflow-wrap:anywhere]">{t.tool} {t.label}</li>)}</ol></details></li>
        : <li key={it.key} data-who={it.who} className={it.who === 'user' ? 'max-w-[85%] self-end rounded-lg bg-muted px-3 py-2' : 'px-1'}><span className="sr-only">{it.who === 'user' ? '你：' : 'Claude：'}</span><p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{it.text}</p></li>))}
      {mine.map((e) => (
        <li key={'e' + e.key} data-who="user" data-action={e.skill ? 'run-skill' : 'say'} className="max-w-[85%] self-end rounded-lg bg-muted px-3 py-2">
          <p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{e.skill ? <>已送出 <code>{e.text}</code> · {e.skill}</> : e.text}</p>
          <small className="text-xs text-muted-foreground">你 · 手機 · 已送達，這一回合結束時它會讀到</small>
        </li>
      ))}
    </ol>
  );
  const panes: ReactNode[] = [
    chatLog,
    <Progress v={v} now={v?.gate && v.gate.questions.length ? (
      <section data-block="m-gate-now" aria-labelledby="mp-now" className="flex flex-col gap-2 border-b p-3">
        <h2 id="mp-now" className="sd-h2">現在這題</h2>
        <p dir="auto" className="[overflow-wrap:anywhere]">{v.gate.questions[0].question}{v.gate.questions.length > 1 ? '（共 ' + v.gate.questions.length + ' 題）' : ''}</p>
        {canAsk ? <Button type="button" className="m-btn self-start" data-action="open-gate" onClick={() => layers.open('gate')}>回答這題</Button>
          : <span className="text-xs text-muted-foreground">{off ? '開機後才能答' : held ? '答案已送出' : '這題已交回終端'}</span>}
      </section>
    ) : null} />,
    root ? <MobileFiles embedded changed={changed} project={root} task={task} onBack={() => setPane(0)} /> : <p className="p-4 text-muted-foreground">讀到這個 session 的對話之後，才列得出它改過的檔。</p>,
    <Dispatch list={disp} />,
    // 這個任務的 TODO（group E）：經 base 讀那台的 /station/todos.json，用 session id 篩（index 共用介面 MobileTodos task）。
    root ? <MobileTodos base={base} root={root} task={id} empty="這個任務沒有 TODO" /> : <p className="p-4 text-muted-foreground">讀取中…</p>,
  ];
  return (
    <div data-block="m-session" className="flex h-dvh flex-col">
      <header data-block="m-session-head" className="m-top" aria-busy={!v || undefined}>
        <Back onBack={back} />
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 [overflow-wrap:anywhere]" dir="auto" title={task}>{task}</h1>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {v?.project && <span className="min-w-0 truncate" dir="auto">{v.project}</span>}
            {machine && <span className="min-w-0 truncate" title={'在 ' + machine + ' 上'}>{machine}</span>}
            <span>{route.length ? pos : '一般 session'}</span>
            <span className="inline-flex size-6 items-center justify-center" role="img" aria-label={pos + '，' + st.word} title={st.word}><st.Icon className="size-4" aria-hidden="true" /></span>
          </span>
        </div>
        <Button type="button" variant="ghost" className="m-icon-btn" data-action="more" aria-label="更多：交還電腦、停止、複製 session id" aria-haspopup="dialog" aria-expanded={layers.layer === 'more'} onClick={() => layers.open('more')}><Ellipsis aria-hidden="true" /></Button>
      </header>
      <div role="tablist" data-block="m-panes-nav" aria-label="session 分頁；在內容上左右滑也能換" className="flex shrink-0 gap-2 overflow-x-auto border-b px-2">
        {TABS.map((t, k) => (
          <button key={t} type="button" role="tab" id={'mt-' + k} aria-selected={k === pane} aria-controls={'mp-' + k} tabIndex={k === pane ? 0 : -1}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 border-b-2 border-transparent px-3 aria-selected:border-current aria-selected:font-medium"
            onClick={() => setPane(k)} onKeyDown={(e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); go(k + (e.key === 'ArrowRight' ? 1 : -1)); }}>
            {t}{counts[k] > 0 && <span data-hot={k === 1 || undefined} className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{counts[k]}</span>}
          </button>
        ))}
      </div>
      <div data-block="m-panes" data-action="swipe-pane" className="min-h-0 flex-1"
        onTouchStart={(e) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null; }}
        onTouchEnd={(e) => {
          const s = touch.current;
          const t = e.changedTouches[0];
          touch.current = null;
          const d = s && t ? paneSwipe(s.x, t.clientX - s.x, t.clientY - s.y, window.innerWidth) : 0;
          if (d) setPane((p) => Math.max(0, Math.min(TABS.length - 1, p + d)));
        }}>
        {panes.map((node, k) => <section key={TABS[k]} id={'mp-' + k} role="tabpanel" aria-labelledby={'mt-' + k} hidden={k !== pane} className="h-full overflow-auto">{node}</section>)}
      </div>
      {/* The reply box draws the one rule above it; the Composer's own border-t would be a second one. */}
      <div data-block="m-reply" data-state={said ? 'error' : undefined} className="shrink-0 border-t [&>form]:border-t-0">
        {v?.gate && <GatePeek key={v.gate.since} gate={v.gate} held={held} now={now} there={there} error={gateErr} off={off} onOpen={() => layers.open('gate')} onUndo={undo} />}
        <div data-block="m-skill-quick" role="group" aria-label="叫 fankeel 做事" className="flex gap-2 px-2 pt-2">
          {QUICK.map((k) => <Button key={k.name} type="button" variant="outline" className="m-btn" data-action="run-skill" data-cmd={k.cmd} disabled={Boolean(offOf(k))} title={offOf(k) || k.cmd} onClick={() => run(k)}>{k.name}</Button>)}
          <Button type="button" variant="outline" className="m-btn" data-action="skills" aria-haspopup="dialog" aria-expanded={layers.layer === 'skills'} onClick={() => layers.open('skills')}>全部 skill<ChevronUp aria-hidden="true" /></Button>
        </div>
        {said && <p className="m-field-err px-3 pt-2" role="alert">{said}</p>}
        {/* With its gate gone there is nothing above to carry the refusal. */}
        {gateErr && !v?.gate && <p className="m-field-err px-3 pt-2" role="alert">{gateErr}</p>}
        {stopping && <p className="px-3 pt-2 text-[13px] text-muted-foreground" role="status">已送出停止，等它停下來…</p>}
        <p className="px-3 pt-2 text-xs text-muted-foreground">回這個 session，不用先接上；這一回合結束時它會讀到</p>
        {/* One Composer for both: a swapped key would remount it and drop the draft. */}
        {/* voice: not given until phone.json first answers (the skeleton mic); a station from before jussay sends no key and keeps the live mic. */}
        <Composer sessionId={id} root={root} base={base || undefined} voice={v ? (v.jussay === undefined ? true : v.jussay) : undefined} onRetry={phone.retry}
          onSend={v?.gate && v.gate.questions.length === 1 && !held && leftSecs(v.gate.until, there) > 0 ? (text) => answer({ [v.gate!.questions[0].question]: text }, shortOf(text)) : (text) => say(text)} />
      </div>
      {layers.layer === 'skills' && (
        <Sheet block="m-skills" title="叫 fankeel 做事" hint="點一顆就送到這個 session，這一回合結束時它會讀到" onClose={layers.close}>
          <div className="grid grid-cols-2 gap-2">{SKILLS.map((k) => { const why = offOf(k); return (
            <button key={k.name} type="button" className="m-btn flex flex-col items-start" data-action="run-skill" data-cmd={k.cmd || undefined} disabled={Boolean(why)} onClick={() => run(k)}>
              <span>{k.name}</span><small className="text-xs text-muted-foreground">{why || k.cmd || '切到 Diff 分頁'}</small></button>); })}</div>
        </Sheet>
      )}
      {layers.layer === 'more' && (
        <Sheet block="m-more" title="更多" hint="交還電腦、停止、複製 session id" onClose={layers.close}>
          <Button type="button" variant="outline" className="m-btn justify-start" data-action="detach" aria-label="交還電腦" disabled={!v?.attached} onClick={() => void detach()}><Laptop aria-hidden="true" />交還電腦<small className="ms-auto text-xs text-muted-foreground">{v?.attached ? '之後的回合回到電腦' : '手機沒接著，不用交還'}</small></Button>
          <Button type="button" variant={armed ? 'destructive' : 'outline'} className="m-btn justify-start" data-action="stop" data-armed={armed || undefined} disabled={Boolean(stopping)} onClick={() => void stop()}><CircleStop aria-hidden="true" />{stopping ? '正在停止…' : armed ? '再按一次停止' : '停止這個 session'}</Button>
          <Button type="button" variant="outline" className="m-btn justify-start" data-action="copy-id" onClick={() => void copyId()}><Copy aria-hidden="true" />複製 session id</Button>
        </Sheet>
      )}
      {layers.layer === 'gate' && (waiting || sheetState) && <GateSheet id={id} task={task} gate={v?.gate ?? null} state={sheetState} local={!machine} off={off} onClose={layers.close} onRetry={phone.retry} onSend={(a) => { layers.close(); void answer(a, shortOfAnswers(v!.gate!.questions, a)); }} />}
    </div>
  );
}
