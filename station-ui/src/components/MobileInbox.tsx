// station-ui/src/components/MobileInbox.tsx — /m 的「等你」收件匣（.fankeel/build/2026-11-22-mobile-station/prototype.html inboxHTML）：
// 在等你的 session 一列一個；只有一題的單選直接在列上答（MobileAsk compact），送出前扣 HOLD_MS 可以復原，往左滑選建議那個；
// 幾題一起或可複選點進 session 頁答；離線機器的列（lib/mobile.js merge() 標 was）只說何時看到過、不給按鈕。
import { useEffect, useRef, useState } from 'react';
import type { TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { CirclePause, Clock } from 'lucide-react';
import { MobileAsk } from '@/components/MobileAsk';
import type { PQuestion } from '@/components/MobileSession';
import { Button } from '@/components/ui/button';
import { postForm } from '@/lib/fetch';
import { clock } from '@/lib/live';
import { HOLD_MS, hold, refusalOf } from '@/lib/answer.js';
import { RECOMMENDED, bareLabel } from '@/lib/model.js';

export type MAway = { since: number; minutes: number; preanswered: string[]; stopped: { kind: string; command: string } | null; stuck?: { why: string; run: string | null; more: number } };
export type Ask = { questions: PQuestion[]; plain: string[] };
/** mobile.json tasks／stopped 的一列；ask 是 group A 加的（gate 為 true 時才有），was／seen 是 merge() 給關機那台的。 */
export type MRow = { id: string; root: string; task: string; project: string; stage: string; route: string[]; gate: boolean; state: string; updated: number | null; away: MAway | null;
  machine?: string; ask?: Ask | null; was?: boolean; seen?: number | null };
/** 範圍：null 是全部（design §1 預設 全部機器 · 全部專案）；dir 是挑專案時那個專案的目錄，那個專案的 session 都走了，TODO 照樣讀它。 */
export type Scope = { machine: string | null; project: string | null; dir?: string };
export const ALL: Scope = { machine: null, project: null };
export const inScope = (r: { machine?: string; project?: string }, s: Scope) => (s.machine === null || r.machine === s.machine) && (s.project === null || r.project === s.project);
export const scopeLabel = (s: Scope) => (s.machine ?? '全部機器') + ' · ' + (s.project ?? '全部專案');
export const sessionHref = (id: string, machine?: string) => '#/s/' + encodeURIComponent(id) + (machine ? '?m=' + encodeURIComponent(machine) : '');
/** mobile.json 每一列都蓋了 machine，這台的也是；只有別台的要帶進網址與 /station/peer/。 */
export const peerOf = (x: { machine?: string }, host: string) => (x.machine && x.machine !== host ? x.machine : undefined);
// No options means nothing to tap or swipe: /answer refuses an empty answer, so such a row opens the session page.
const simpleOf = (r: MRow) => r.ask?.questions.length === 1 && !r.ask.questions[0].multiSelect && r.ask.questions[0].options.length > 0;
// Only a real (Recommended) option is swiped: falling back to option 1 would answer for the user with what no stage recommended.
const recOf = (q: PQuestion) => q.options.find((o) => RECOMMENDED.test(o.label))?.label;
// Two machines can each hold a session with the same id.
const keyOf = (r: MRow) => (r.machine ?? '') + '\n' + r.id;
// A session keeps its id from gate to gate, so an answer belongs to the ask, not the row.
const askOf = (r: MRow) => keyOf(r) + '\n' + (r.ask?.questions ?? []).map((q) => q.question).join('\n');
// lib/answer.js hold() calls these unbound.
const TIMERS = { setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms), clearTimeout: (t: number) => window.clearTimeout(t) };
type Note = { text: string; undo?: () => void };

/** toastIn: where the toast draws while the shell hides the inbox (null: in it). */
export function MobileInbox({ rows, scope, host, open, toastIn = null }: { rows: MRow[]; scope: Scope; host: string; open(id: string, machine?: string): void; toastIn?: Element | null }) {
  const [answered, setAnswered] = useState<Record<string, string>>({});
  const [note, setNote] = useState<Note | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const holds = useRef(new Set<{ cancel(): boolean }>());
  // The shell can unmount the inbox mid-hold; an answer the person can no longer see or undo is never sent.
  useEffect(() => { const h = holds.current; return () => h.forEach((x) => x.cancel()); }, []);
  // A gate left and met again can ask the same question: forget answers whose ask no longer waits.
  useEffect(() => {
    const waiting = new Set(rows.filter((r) => r.gate).map(askOf));
    setAnswered((a) => (Object.keys(a).every((k) => waiting.has(k)) ? a : Object.fromEntries(Object.entries(a).filter(([k]) => waiting.has(k)))));
  }, [rows]);
  const unmark = (k: string) => setAnswered(({ [k]: _gone, ...rest }) => rest);
  const send = (r: MRow, answers: Record<string, string>) => {
    const short = Object.values(answers).map(bareLabel).join(', ');
    const peer = peerOf(r, host);
    const base = peer ? '/station/peer/' + encodeURIComponent(peer) : '';
    const k = askOf(r);
    setAnswered((a) => ({ ...a, [k]: short }));
    // A later row's held toast stays up when this one goes out.
    const mine = (next: Note) => setNote((n) => (n === held ? next : n));
    const h = hold(async () => {
      holds.current.delete(h);
      const got = await postForm(base + '/answer', { root: r.root, id: r.id, answers: JSON.stringify(answers) });
      if (got.ok) return mine({ text: '已送出「' + r.task + '」：' + short });
      const why = refusalOf(got.status, got.why);
      unmark(k);
      mine({ text: why.why + '；' + why.next });
    }, HOLD_MS, TIMERS);
    holds.current.add(h);
    const held: Note = { text: '已回答「' + r.task + '」：' + short, undo: () => { if (h.cancel()) { holds.current.delete(h); unmark(k); setNote(null); } } };
    setNote(held);
  };
  // 往左滑過列寬的 35%（至少 64px），且橫向至少是直向兩倍，送建議那個（prototype wireInboxRow）。
  const swipe = (r: MRow) => ({
    onTouchStart: (e: TouchEvent<HTMLElement>) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null; },
    onTouchEnd: (e: TouchEvent<HTMLElement>) => {
      const s = touch.current;
      const t = e.changedTouches[0];
      touch.current = null;
      if (!s || !t) return;
      const dx = t.clientX - s.x;
      if (-dx < Math.max(64, e.currentTarget.clientWidth * 0.35) || Math.abs(dx) < 2 * Math.abs(t.clientY - s.y)) return;
      const q = r.ask!.questions[0];
      const rec = recOf(q);
      if (rec) send(r, { [q.question]: rec });
    },
  });
  const item = (r: MRow) => {
    const peer = peerOf(r, host);
    const qs = r.ask?.questions ?? [];
    const done = answered[askOf(r)];
    const one = !r.was && done === undefined && simpleOf(r);
    const go = (e: { preventDefault(): void }) => { e.preventDefault(); open(r.id, peer); };
    return (
      <li key={keyOf(r)} className="m-row flex flex-col gap-2" data-sid={r.id} data-off={r.was || undefined} {...(one && recOf(qs[0]) !== undefined ? swipe(r) : {})}>
        <a className="msx-row" href={sessionHref(r.id, peer)} data-action="open-session" onClick={go}>
          <span className="msx-st" data-state="gate"><CirclePause aria-hidden="true" /></span>
          <span className="msx-main">
            <span className="ms-name" dir="auto">{r.task || '未命名的任務'}</span>
            <span className="text-muted-foreground"><span dir="auto">{r.project}</span>{' · '}<span className="m-live-dot" data-off={r.was ? '' : undefined} aria-hidden="true" />
              <span dir="auto">{r.machine}</span>{r.was ? ' · 離線' : ''}{r.stage ? ' · ' + r.stage : ''}</span>
            <span className="m-card-q" dir="auto">{qs[0]?.question ?? '這個關卡沒有問題可答'}</span>
          </span>
        </a>
        {r.was ? <p className="sd-p text-muted-foreground"><Clock aria-hidden="true" /><span dir="auto">{r.machine}</span> 離線{r.seen ? '，最後看到 ' + clock(r.seen) : ''}。開機後才能答，或回 <span dir="auto">{r.machine}</span> 上答。</p>
          : done !== undefined ? <p className="sd-p" dir="auto">已回答 · {done}</p>
          : one ? <MobileAsk compact questions={qs} plain={r.ask!.plain} report={null} onSend={(a) => send(r, a)} />
          : <a className="m-btn" href={sessionHref(r.id, peer)} data-action="open-gate" onClick={go}>{qs.length > 1 ? '回答 ' + qs.length + ' 題' : '選答案'}</a>}
      </li>
    );
  };
  const wait = rows.filter((r) => r.gate && inScope(r, scope));
  const on = wait.filter((r) => !r.was);
  const off = wait.filter((r) => r.was);
  const swipes = on.some((r) => answered[askOf(r)] === undefined && simpleOf(r) && recOf(r.ask!.questions[0]));
  const scoped = scope.machine !== null || scope.project !== null;
  const toast = note && <div data-block="m-toast" className="m-problem" role="status"><p className="sd-p" dir="auto">{note.text}</p>{note.undo && <Button variant="outline" className="m-btn" data-action="undo" onClick={note.undo}>復原</Button>}</div>;
  return (
    <section data-block="m-inbox" className="m-sec" aria-labelledby="mi-h">
      {wait.length === 0 ? <>
        <h2 id="mi-h" className="sd-h2">都處理完了</h2>
        <p className="sd-p text-muted-foreground" dir="auto">{scoped ? '「' + scopeLabel(scope) + '」沒有在等你的。其他範圍可能還有，' : '沒有 session 在等你。有 session 停在 gate 或提問時，會排在這裡讓你直接選答案；'}跑著的照樣在 Sessions。</p>
      </> : <>
        <h2 id="mi-h" className="mg-count">{on.length ? on.length + ' 個在等你' : '在線的都處理完了'}</h2>
        {on.length > 0 && <><p className="sd-p text-muted-foreground">點選項就送出；{swipes && '往左滑選「建議」那個。'}送出後 5 秒內可以復原。</p><ul className="m-rows">{on.map(item)}</ul></>}
        {off.length > 0 && <section data-block="m-inbox-off" aria-labelledby="mi-off"><h2 id="mi-off" className="sd-h2">{'離線機器上在等的 ' + off.length + ' 個'}</h2><ul className="m-rows">{off.map(item)}</ul></section>}
      </>}
      {toastIn ? toast && createPortal(toast, toastIn) : toast}
    </section>
  );
}
