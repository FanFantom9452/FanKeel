---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m 重新設計 — C shell Implementation Plan

**Goal:** turn /m into the approved shell — a bottom bar 等你 · Sessions · TODO · 回顧 over an inbox that answers a simple ask on its row, a TODO tab listing the scope's open TODOs through group E's `MobileTodos`, a ☰ holding only the secondary, a machine · project scope, a pushed session page, and a back that closes one level at a time — the shell reading `/station/mobile.json` only.
**Architecture:** `MobileInbox.tsx` (new) owns the row type and the inbox: rows at a gate, a one-question single-select ask answered in place through group B's `MobileAsk` with a 5-second 復原, everything else opened in the session page. `Mobile.tsx` becomes the shell: a `useNav()` hook keeps a depth counter in `history.state` so every push (tab from 等你, session, ☰ page, sheet) is one browser-back; it stops reading `props.data`, so the quota gauge, the clash fold and the RC list (all station-data readers) leave /m. Task 3 adds the ☰ menu (radix `Sheet`), the scope chip and sheet (vaul `Drawer`) and the ☰ pages.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2 (`strict`), vitest 5.1.0 + @testing-library/react 16.3.3 on jsdom 31, radix-ui 1.8.1 (`components/ui/sheet.tsx`), vaul 1.1.2 (`components/ui/drawer.tsx`), lucide-react 1.72.0 — all already in `station-ui/package.json`.
**Spec:** [2026-11-23-mobile-station-design.md](2026-11-23-mobile-station-design.md) §1 (bottom bar, ☰, scope, back)
**Planned at:** 4fce1a7cb

## Global Constraints

- No new dependency: `station-ui/package.json` pins every package exactly; use radix-ui, vaul and lucide-react as they are (CONTRIBUTING.md `## Scope and ownership`).
- Do not touch `station-ui/src/App.tsx` or `station-ui/src/lib/poll.js` (index). `App.tsx:200` keeps calling `<Mobile data={data} load={load} now={now} reload={reload} />`, so `Mobile` keeps that prop type and reads nothing from `data` or `load`.
- `/m`'s shell reads `/station/mobile.json` only (every 5 s, `usePoll`); the session page is group D's `MobileSession(p: { id; machine?; back() })`, which reads its own `/station/phone.json`, and the TODO tab is group E's `MobileTodos(p: { base?; root; machine?; task?; empty })`, which reads its own `/station/todos.json`.
- `station-ui/src/components/Mobile.css` is group F's, and F lands after C: until then style with the classes it already has (`m-top`, `m-tabs`, `m-tab`, `m-tab-n`, `m-btn`, `m-icon-btn`, `m-row`, `m-row-1`, `m-row-2`, `m-row-name`, `m-state`, `m-rows`, `m-sec`, `m-sheet`, `m-sheet-head`, `m-sheet-body`, `m-problem`, `m-live`, `m-live-dot`, `msx-*`, `ms-name`, `mg-count`, `m-card-q`, `sd-p`, `sd-h2`, `sd-link`) and Tailwind utilities (`text-muted-foreground`, `tabular-nums`, `sr-only`); the one value Mobile.css gets wrong for the new bar — `.m-tabs` is `repeat(2, …)` at `Mobile.css:18` — is set inline (`style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}`) — F's plan is not written yet, so no F class is known to cover it; F may drop the inline style when its `.m-tabs` says four columns. The rest is in `2026-11-23-mobile-station-c-shell-notes.md`.
- Tap targets: every control carries one of `m-btn`, `m-icon-btn`, `m-tab`, `m-row`, `msx-row`, `sd-link` — the classes `Mobile.test.tsx` 'every tap target class is at least 44px tall' holds to 44 px or 56 px.
- TypeScript `strict` (`station-ui/tsconfig.json`); `npm run check` (`tsc --noEmit`) stays clean. Two-space indent, single quotes, semicolons, a header comment naming the file and its mockup — as `Mobile.tsx` does.
- User-facing text is 繁體中文; every user-supplied string (task, project, question, machine) gets `dir="auto"`.
- `/answer` takes `root`, `id`, `answers` (JSON, every asked question, non-empty strings) — `scripts/station.js:1490-1525`; a paired phone needs no nonce (`scripts/station.js:704`). Another computer's session posts through `/station/peer/<machine>/answer` (`lib/peers.js:173`).
- `gate.station` takes `off`, `60`, `120`, `300` (`lib/profile.js:51`); `/profile` takes `scope=project`, `project=<root>`, `key`, `value` (`scripts/station.js:1539-1568`).
- An implementer runs only its own test file (`cd station-ui && npx vitest run <file>`); the parent runs the fast suite before committing the group. No task rebuilds `assets/station-v2/` — commits touching `Mobile.tsx` never carried the bundle (`git show --stat 9039eb9eb`).
- Version numbers move only through `scripts/version.js`, at land.

## Risks

- Group B's `MobileAsk` may draw `compact` differently from what the inbox expects — Task 1 — step 1 opens `station-ui/src/components/MobileAsk.tsx` and checks the exported signature against `## 共用介面`; the inbox test mocks `MobileAsk`, so only the signature has to match.
- Group D's `MobileSession` may still require `data` when Task 2 runs — Task 2 — step 1 checks `MobileSession`'s props in `station-ui/src/components/MobileSession.tsx`; the build order puts D first, and a `data` prop still there means D has not landed: stop and say so.
- Group E's `MobileTodos` may be missing or shaped differently — Task 2 — step 1 checks `station-ui/src/components/MobileTodos.tsx` against `## 共用介面`; the shell test mocks `MobileTodos`, so only the signature has to match. A missing file means E has not landed: stop and say so.
- `App.test.tsx:486` (F10) renders the real /m and waits for `[data-action="open-session"]` with rows that carry no `ask` (`App.test.tsx:449`) — Task 1, Task 2 — the inbox row's link keeps `data-action="open-session"` whether or not `ask` is there; Task 2 step 5 runs that one App test.
- jsdom fires `popstate` for `history.back()` on a later task, not synchronously — Task 2, Task 3 — every assertion after a back sits in `waitFor`.
- Removing the quota gauge, the 撞檔 fold and the RC list takes features off /m — Task 2 — they read `station-data.js` (`quotaLeft`, `clashesOf`, `stoppedOf`), which design §3 takes /m off; the desktop keeps them. The notes file says so for the gate.
- /m opened on the station machine itself (not a paired device) has no nonce any more, so its `/answer` gets 403 `wrong nonce` — Task 1 — accepted: /m is the phone's page; the notes file lists it.

## Task 1: 等你 inbox — answer on the row, with 復原

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/MobileInbox.tsx` — new: the row type, the scope helpers and the inbox
- Test: `station-ui/src/components/MobileInbox.test.tsx`
- Read: `station-ui/src/components/MobileAsk.tsx` — group B's `MobileAsk` signature (`compact`, `onSend`)
- Read: `station-ui/src/components/MobileSession.tsx` — `PQuestion` at line 18, type-only import
- Read: `station-ui/src/lib/answer.js` — `hold(send, ms, timers)`, `HOLD_MS`, `refusalOf(status, text)`
- Read: `station-ui/src/lib/model.js` — `RECOMMENDED`, `bareLabel`
- Read: `station-ui/src/lib/fetch.ts` — `postForm(url, fields) → Got<string>`
- Read: `station-ui/src/lib/live.ts` — `clock(at)`
- Read: `lib/mobile.js` — `merge()` (lines 131-178): rows tagged `machine`, an off machine's rows `was: true` with `seen`
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — `inboxRowHTML`, `inboxHTML`, `answerInbox` (lines 1261-1333)

**Interfaces:**
- Consumes: `MobileAsk(p: { questions: PQuestion[]; plain: string[]; report: string | null; compact?: boolean; disabled?: boolean; onSend(answers: Record<string, string>): void })` (group B); `PQuestion` (existing, `MobileSession.tsx:18`); `/station/mobile.json` row `ask: { questions: PQuestion[]; plain: string[] } | null` (group A)
- Produces: `MobileInbox(p: { rows: MRow[]; scope: Scope; host: string; open(id: string, machine?: string): void })`; `type MRow`, `type MAway`, `type Ask = { questions: PQuestion[]; plain: string[] }`, `type Scope = { machine: string | null; project: string | null }`, `ALL: Scope`, `inScope(r: { machine?: string; project?: string }, s: Scope) → boolean`, `scopeLabel(s: Scope) → string`, `sessionHref(id: string, machine?: string) → string`, `peerOf(x: { machine?: string }, host: string) → string | undefined`

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the held send, its cancel and the refusal have to leave the row in one consistent state.

1. Open `station-ui/src/components/MobileAsk.tsx` and confirm `MobileAsk`'s props match the Consumes line above. If the file is not there, group B has not landed: stop and report it.

2. Write the failing test. In `station-ui/src/components/MobileInbox.test.tsx`:

   ```tsx
   // station-ui/src/components/MobileInbox.test.tsx — 等你收件匣（prototype.html inboxHTML）：列上答、復原、別台走 peer、離線列、範圍。
   import { act, fireEvent, render, screen, within } from '@testing-library/react';
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
   import { ALL, MobileInbox, inScope, scopeLabel } from './MobileInbox';
   import type { MRow } from './MobileInbox';

   // Group B's panel; here one button per option of the first question, sending it.
   vi.mock('@/components/MobileAsk', () => ({
     MobileAsk: (p: { questions: { question: string; options: { label: string }[] }[]; compact?: boolean; onSend(a: Record<string, string>): void }) => (
       <div data-block="m-ask" data-compact={String(Boolean(p.compact))}>
         {p.questions[0].options.map((o) => <button key={o.label} type="button" onClick={() => p.onSend({ [p.questions[0].question]: o.label })}>{o.label}</button>)}
       </div>),
   }));

   const Q = 'Build -> Verify | fankeel : 進 verify？';
   const ask = (n = 1, multi = false) => ({ plain: ['做了什麼：…'], questions: Array.from({ length: n }, (_, i) => ({ question: i ? Q + i : Q, header: 'Build→Verify', multiSelect: multi, options: [{ label: 'Go to Verify (Recommended)' }, { label: 'Stay in Build' }] })) });
   const row = (id: string, more: Partial<MRow> = {}): MRow => ({ id, root: 'F:\\ymlab\\fankeel', task: '任務 ' + id, project: 'fankeel', stage: 'build', route: ['build', 'verify'], gate: true, state: 'gate', updated: 0, away: null, machine: 'pc', ask: ask(), ...more });
   const hits: { url: string; body: URLSearchParams }[] = [];
   let status = 201;
   beforeEach(() => {
     hits.length = 0;
     status = 201;
     vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
       hits.push({ url, body: new URLSearchParams(init.body as URLSearchParams) });
       return new Response(status === 201 ? 'answered 1 question' : 'no gate is waiting on the station for this session', { status });
     }));
     vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
   });
   afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
   const draw = (rows: MRow[], scope = ALL, open = vi.fn()) => { render(<MobileInbox rows={rows} scope={scope} host="pc" open={open} />); return open; };
   const wait5 = () => act(() => vi.advanceTimersByTimeAsync(5000));

   describe('MobileInbox', () => {
     it('a one-question single-select ask is answered on the row: 已回答, 復原 for 5 s, then one POST /answer', async () => {
       draw([row('a')]);
       expect(screen.getByRole('heading', { name: '1 個在等你' })).toBeTruthy();
       expect(document.querySelector('[data-block="m-ask"]')!.getAttribute('data-compact')).toBe('true');
       fireEvent.click(screen.getByRole('button', { name: 'Go to Verify (Recommended)' }));
       expect(screen.getByText('已回答 · Go to Verify')).toBeTruthy();
       expect(screen.getByRole('button', { name: '復原' })).toBeTruthy();
       expect(hits).toHaveLength(0);
       await wait5();
       expect(hits.map((h) => [h.url, h.body.get('id'), h.body.get('root'), h.body.get('answers')])).toEqual([['/answer', 'a', 'F:\\ymlab\\fankeel', JSON.stringify({ [Q]: 'Go to Verify (Recommended)' })]]);
       expect(screen.getByRole('status').textContent).toBe('已送出「任務 a」：Go to Verify');
     });
     it('復原 inside the 5 s cancels: nothing is posted and the options come back', async () => {
       draw([row('a')]);
       fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
       fireEvent.click(screen.getByRole('button', { name: '復原' }));
       await wait5();
       expect(hits).toHaveLength(0);
       expect(screen.getByRole('button', { name: 'Stay in Build' })).toBeTruthy();
     });
     it('a refused answer puts the row back and says why', async () => {
       status = 409;
       draw([row('a')]);
       fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
       await wait5();
       expect(screen.getByRole('status').textContent).toContain('這個關卡已經不在等了');
       expect(screen.getByRole('button', { name: 'Stay in Build' })).toBeTruthy();
     });
     it("another computer's row opens #/s/<id>?m=<machine> and answers through /station/peer/<machine>/answer", async () => {
       const open = draw([row('b', { machine: 'lab' })]);
       const link = screen.getByRole('link', { name: /任務 b/ });
       expect(link.getAttribute('href')).toBe('#/s/b?m=lab');
       fireEvent.click(link);
       expect(open).toHaveBeenCalledWith('b', 'lab');
       fireEvent.click(screen.getByRole('button', { name: 'Stay in Build' }));
       await wait5();
       expect(hits.map((h) => h.url)).toEqual(['/station/peer/lab/answer']);
     });
     it("an off machine's row says so under its own heading, with no answer buttons", () => {
       draw([row('a'), row('c', { machine: 'laptop', was: true, seen: 0 })]);
       const off = document.querySelector('[data-block="m-inbox-off"]') as HTMLElement;
       expect(within(off).getByRole('heading').textContent).toBe('離線機器上在等的 1 個');
       expect(off.textContent).toContain('laptop 離線');
       expect(off.querySelector('[data-block="m-ask"]')).toBeNull();
       expect(screen.getByRole('heading', { name: '1 個在等你' })).toBeTruthy();
     });
     it('two questions, or a multiSelect one, are answered on the session page', () => {
       const open = draw([row('d', { ask: ask(2) }), row('e', { ask: ask(1, true) })]);
       expect(document.querySelector('[data-block="m-ask"]')).toBeNull();
       fireEvent.click(screen.getByRole('link', { name: '回答 2 題' }));
       expect(open).toHaveBeenCalledWith('d', undefined);
       expect(screen.getByRole('link', { name: '選答案' })).toBeTruthy();
     });
     it('a left swipe on a one-tap row sends its recommended option', async () => {
       draw([row('a', { ask: { plain: [], questions: [{ question: Q, options: [{ label: 'Stay' }, { label: 'Go (Recommended)' }] }] } })]);
       const li = document.querySelector('[data-sid="a"]')!;
       fireEvent.touchStart(li, { touches: [{ clientX: 300, clientY: 100 }] });
       fireEvent.touchEnd(li, { changedTouches: [{ clientX: 100, clientY: 110 }] });
       await wait5();
       expect(hits[0].body.get('answers')).toBe(JSON.stringify({ [Q]: 'Go (Recommended)' }));
     });
     it('scope hides the rows outside it; nothing left says 都處理完了 and names the scope', () => {
       expect([inScope(row('a'), { machine: 'pc', project: null }), inScope(row('a'), { machine: null, project: 'thesis' })]).toEqual([true, false]);
       expect([scopeLabel(ALL), scopeLabel({ machine: 'pc', project: 'fankeel' })]).toEqual(['全部機器 · 全部專案', 'pc · fankeel']);
       draw([row('a'), row('f', { gate: false, ask: null, state: 'running' })], { machine: null, project: 'thesis' });
       expect(screen.getByRole('heading', { name: '都處理完了' })).toBeTruthy();
       expect(screen.getByText(/「全部機器 · thesis」沒有在等你的/)).toBeTruthy();
     });
   });
   ```

3. Run it and watch it fail (no `./MobileInbox`):

   ```
   cd station-ui && npx vitest run src/components/MobileInbox.test.tsx
   ```

4. Write the implementation. In `station-ui/src/components/MobileInbox.tsx`:

   ```tsx
   // station-ui/src/components/MobileInbox.tsx — /m 的「等你」收件匣（.fankeel/build/2026-11-22-mobile-station/prototype.html inboxHTML）：
   // 在等你的 session 一列一個；只有一題的單選直接在列上答（MobileAsk compact），送出前扣 HOLD_MS 可以復原，往左滑選建議那個；
   // 幾題一起或可複選點進 session 頁答；離線機器的列（lib/mobile.js merge() 標 was）只說何時看到過、不給按鈕。
   import { useRef, useState } from 'react';
   import type { TouchEvent } from 'react';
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
   /** 範圍：null 是全部（design §1 預設 全部機器 · 全部專案）。 */
   export type Scope = { machine: string | null; project: string | null };
   export const ALL: Scope = { machine: null, project: null };
   export const inScope = (r: { machine?: string; project?: string }, s: Scope) => (s.machine === null || r.machine === s.machine) && (s.project === null || r.project === s.project);
   export const scopeLabel = (s: Scope) => (s.machine ?? '全部機器') + ' · ' + (s.project ?? '全部專案');
   export const sessionHref = (id: string, machine?: string) => '#/s/' + encodeURIComponent(id) + (machine ? '?m=' + encodeURIComponent(machine) : '');
   /** mobile.json 每一列都蓋了 machine，這台的也是；只有別台的要帶進網址與 /station/peer/。 */
   export const peerOf = (x: { machine?: string }, host: string) => (x.machine && x.machine !== host ? x.machine : undefined);
   const simpleOf = (r: MRow) => r.ask?.questions.length === 1 && !r.ask.questions[0].multiSelect;
   const recOf = (q: PQuestion) => (q.options.find((o) => RECOMMENDED.test(o.label)) ?? q.options[0])?.label ?? '';
   // lib/answer.js hold() calls these unbound.
   const TIMERS = { setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms), clearTimeout: (t: number) => window.clearTimeout(t) };
   type Note = { text: string; undo?: () => void };

   export function MobileInbox({ rows, scope, host, open }: { rows: MRow[]; scope: Scope; host: string; open(id: string, machine?: string): void }) {
     const [answered, setAnswered] = useState<Record<string, string>>({});
     const [note, setNote] = useState<Note | null>(null);
     const touch = useRef<{ x: number; y: number } | null>(null);
     const unmark = (id: string) => setAnswered(({ [id]: _gone, ...rest }) => rest);
     const send = (r: MRow, answers: Record<string, string>) => {
       const short = bareLabel(Object.values(answers).join(', '));
       const peer = peerOf(r, host);
       const base = peer ? '/station/peer/' + encodeURIComponent(peer) : '';
       setAnswered((a) => ({ ...a, [r.id]: short }));
       const h = hold(async () => {
         const got = await postForm(base + '/answer', { root: r.root, id: r.id, answers: JSON.stringify(answers) });
         if (got.ok) return setNote({ text: '已送出「' + r.task + '」：' + short });
         const why = refusalOf(got.status, got.why);
         unmark(r.id);
         setNote({ text: why.why + '；' + why.next });
       }, HOLD_MS, TIMERS);
       setNote({ text: '已回答「' + r.task + '」：' + short, undo: () => { if (h.cancel()) { unmark(r.id); setNote(null); } } });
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
         send(r, { [q.question]: recOf(q) });
       },
     });
     const item = (r: MRow) => {
       const peer = peerOf(r, host);
       const qs = r.ask?.questions ?? [];
       const done = answered[r.id];
       const one = !r.was && done === undefined && simpleOf(r);
       const go = (e: { preventDefault(): void }) => { e.preventDefault(); open(r.id, peer); };
       return (
         <li key={(r.machine ?? '') + r.id} className="m-row" data-sid={r.id} data-off={r.was || undefined} {...(one ? swipe(r) : {})}>
           <a className="msx-row" href={sessionHref(r.id, peer)} data-action="open-session" onClick={go}>
             <span className="msx-st" data-state="gate"><CirclePause aria-hidden="true" /></span>
             <span className="msx-main">
               <span className="ms-name" dir="auto">{r.task || '未命名的任務'}</span>
               <span className="text-muted-foreground"><span dir="auto">{r.project}</span>{' · '}<span className="m-live-dot" data-off={r.was ? '' : undefined} aria-hidden="true" />
                 <span dir="auto">{r.machine}</span>{r.was ? ' · 離線' : ''}{r.stage ? ' · ' + r.stage : ''}</span>
               <span className="m-card-q" dir="auto">{qs[0]?.question ?? '這個關卡沒有問題可答'}</span>
             </span>
           </a>
           {r.was ? <p className="sd-p text-muted-foreground"><Clock aria-hidden="true" />{r.machine} 離線{r.seen ? '，最後看到 ' + clock(r.seen) : ''}。開機後才能答，或回 {r.machine} 上答。</p>
             : done !== undefined ? <p className="sd-p">已回答 · {done}</p>
             : one ? <MobileAsk compact questions={qs} plain={r.ask!.plain} report={null} onSend={(a) => send(r, a)} />
             : <a className="m-btn" href={sessionHref(r.id, peer)} data-action="open-gate" onClick={go}>{qs.length > 1 ? '回答 ' + qs.length + ' 題' : '選答案'}</a>}
         </li>
       );
     };
     const wait = rows.filter((r) => r.gate && inScope(r, scope));
     const on = wait.filter((r) => !r.was);
     const off = wait.filter((r) => r.was);
     const scoped = scope.machine !== null || scope.project !== null;
     return (
       <section data-block="m-inbox" className="m-sec" aria-labelledby="mi-h">
         {wait.length === 0 ? <>
           <h2 id="mi-h" className="sd-h2">都處理完了</h2>
           <p className="sd-p text-muted-foreground">{scoped ? '「' + scopeLabel(scope) + '」沒有在等你的。其他範圍可能還有，' : '沒有 session 在等你。有 session 停在 gate 或提問時，會排在這裡讓你直接選答案；'}跑著的照樣在 Sessions。</p>
         </> : <>
           <h2 id="mi-h" className="mg-count">{on.length ? on.length + ' 個在等你' : '在線的都處理完了'}</h2>
           {on.length > 0 && <><p className="sd-p text-muted-foreground">點選項就送出；往左滑選「建議」那個。送出後 5 秒內可以復原。</p><ul className="m-rows">{on.map(item)}</ul></>}
           {off.length > 0 && <section data-block="m-inbox-off" aria-labelledby="mi-off"><h2 id="mi-off" className="sd-h2">{'離線機器上在等的 ' + off.length + ' 個'}</h2><ul className="m-rows">{off.map(item)}</ul></section>}
         </>}
         {note && <div data-block="m-toast" className="m-problem" role="status"><p className="sd-p">{note.text}</p>{note.undo && <Button variant="outline" className="m-btn" data-action="undo" onClick={note.undo}>復原</Button>}</div>}
       </section>
     );
   }
   ```

5. Run it and watch it pass:

   ```
   cd station-ui && npx vitest run src/components/MobileInbox.test.tsx
   ```

6. Commit:

   ```
   git add station-ui/src/components/MobileInbox.tsx station-ui/src/components/MobileInbox.test.tsx
   git commit -m "feat: /m 等你收件匣，單選一題在列上答、5 秒內可復原"
   ```

## Task 2: the shell — bottom bar, Sessions, 回顧, TODO, pushed session page, history back

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — the shell; stops reading `props.data`
- Test: `station-ui/src/components/Mobile.test.tsx`
- Read: `station-ui/src/components/MobileSession.tsx` — group D's `MobileSession` props
- Read: `station-ui/src/components/MobileTodos.tsx` — group E's `MobileTodos` props (`base`, `root`, `machine`, `empty`); its own wrapper is `data-block="m-todo"`
- Read: `station-ui/src/App.tsx` — line 200, how `Mobile` is called
- Read: `station-ui/src/App.test.tsx` — F10 at lines 447-512
- Read: `station-ui/src/lib/route.ts` — `hrefOf('work')`, `hrefOf('review')`
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — the dock (lines 535-565), `navTab` and the history layer (lines 940-999), `sessionsHTML` (lines 1336-1352)

**Interfaces:**
- Consumes: `MobileInbox`, `MRow`, `MAway`, `Scope`, `ALL`, `inScope`, `peerOf`, `scopeLabel`, `sessionHref` (Task 1); `MobileSession(p: { id: string; machine?: string; back(): void })` (group D); `MobileTodos(p: { base?: string; root: string | null; machine?: string; task?: string; empty: string })` (group E)
- Produces: `useNav() → { hash: string; layer: string | null; depth(): number; go(h: string): void; replace(h: string): void; back(parent: string): void; openLayer(name: string): void; closeLayer(): void; layerTo(h: string): void }`; `tabOf(hash) → Tab`, `pageOf(hash) → string`, `type Tab = 'inbox' | 'sessions' | 'todo' | 'review' | 'session' | 'page'`, `type MMachine = { name: string; state: 'on' | 'off' | 'unpaired' | 'wait'; me: boolean; seen: number | null; n: number }`, `MobileModel.machines?: MMachine[]`; `PAGE_TITLE: Record<string, string>` (module-private, used by Task 3)

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the depth-in-history.state rule decides where every back lands and has to be reasoned about, not transcribed.

1. Open `station-ui/src/components/MobileSession.tsx` and confirm `MobileSession`'s props are `{ id: string; machine?: string; back(): void }` with no `data`. If `data` is still there, group D has not landed: stop and report it. Open `station-ui/src/components/MobileTodos.tsx` and confirm `MobileTodos`'s props match the Consumes line above; if the file is not there, group E has not landed: stop and report it.

2. Edit `station-ui/src/components/Mobile.test.tsx`. Line numbers are those at 4fce1a7cb; apply the deletions from the bottom up so they stay true.
   - Delete lines 733-759 (the tests 'while a sheet is open the page behind is hidden…', 'a session away from the desk carries one more line…', 'at 305px the top bar fits…') and lines 618-722 (the `page`, `btn`, `sheet` helpers, `ACC1`/`ACC2`, `withAcc1`, and every test from 'helpers: paint lines at 80 and 95…' through "with no reading the gauge reads —%…"). The five CSS tests left in that describe stay as they are.
   - Delete lines 590-601 (the tests 'quota left: …' and 'clashes are files two live sessions claim…'; 'stopWhy: …' stays) and lines 569-587 (the comment, `H`, `M`, `STN`).
   - Delete lines 540-560 (the test 'unpaired with 遠端與配對 open, the two pairing sections share no id…').
   - Line 535: `toEqual(['m-gates', 'm-pair'])` becomes `toEqual(['m-pair'])`.
   - Lines 491 and 475: `await inGates().findByText(Q);` becomes `await screen.findByRole('heading', { level: 1, name: '等你' });`.
   - Line 466: `.toBe('現在')` becomes `.toBe('等你')`.
   - Line 408: `openRemote` becomes `const openRemote = async () => { window.location.hash = '#/set/pair'; mount(); };`.
   - Delete lines 377-388 (the test 'every control on 現在 and in the remote sheet…') and line 352 (the `.m-tabs` two-column expectation).
   - Delete lines 82-338 (the describes 'Mobile — 現在／完成（2026-11-19 m-redesign）' and 'Mobile — list, errors, tabs').
   - Delete lines 74-79 (the test 'route dots, where-words and swipes') and lines 66-70 (the test 'seconds left, wait words, tabs').
   - Delete lines 58-60 (the comment, `inGates`, `inSessions`).
   - Line 8 becomes `import { Mobile, deviceName, dotsOf, machineOf, pageOf, sessionHref, sessionOf, tabOf, whereOf } from './Mobile';`.
   - Line 2 becomes `import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';`.

   Then, in `station-ui/src/components/Mobile.test.tsx`, after the `MobileSession` mock (line 24), add:

   ```tsx
   // Group B's panel (MobileInbox draws it for a one-tap ask); one button per option of the first question.
   vi.mock('@/components/MobileAsk', () => ({
     MobileAsk: (p: { questions: { question: string; options: { label: string }[] }[]; onSend(a: Record<string, string>): void }) => <div data-block="m-ask">
       {p.questions[0].options.map((o) => <button key={o.label} type="button" onClick={() => p.onSend({ [p.questions[0].question]: o.label })}>{o.label}</button>)}</div>,
   }));
   // Group E's list; it reads /station/todos.json itself, so here it only shows what the shell handed it.
   vi.mock('@/components/MobileTodos', () => ({
     MobileTodos: (p: { base?: string; root: string | null; machine?: string; empty: string }) => <div data-block="m-todo" data-root={String(p.root)} data-base={p.base ?? ''} data-machine={p.machine ?? ''}>{p.empty}</div>,
   }));
   ```

   And in `station-ui/src/components/Mobile.test.tsx`, right after the closing `});` of `describe('Mobile helpers', …)`, add:

   ```tsx
   const ASK = { plain: [], questions: GATE.questions };
   const shell = (more: object = {}) => model({ tasks: [row(GATE.id, 'TODO 全表盤點', 'gate', { gate: true, stage: 'design', machine: 'sh-pro6000', ask: ASK }),
     row('529b3329', '合成聲音資料', 'running', { machine: 'sh-pro6000' }), row('idle1', '停著的', 'idle', { machine: 'sh-pro6000', project: 'thesis', root: 'F:\\ymlab\\thesis' })], ...more });
   const h1 = () => screen.getByRole('heading', { level: 1 }).textContent;
   const tabs = () => [...document.querySelectorAll('[data-block="m-tabbar"] a')] as HTMLAnchorElement[];

   describe('Mobile — shell (2026-11-22 prototype, design §1)', () => {
     it('routes: 等你 home, Sessions, TODO, 回顧 (#/done too), the session page, the ☰ pages', () => {
       expect(['', '#/', '#/ask', '#/pair/AB12CD34', '#/sessions', '#/todo', '#/review', '#/done', '#/s/abc', '#/s/abc/gate?m=lab', '#/set/pair', '#/remote', '#/about', '#/files'].map(tabOf))
         .toEqual(['inbox', 'inbox', 'inbox', 'inbox', 'sessions', 'todo', 'review', 'review', 'session', 'session', 'page', 'page', 'page', 'page']);
       expect([pageOf('#/set/pair'), pageOf('#/remote'), pageOf('#/about')]).toEqual(['pair', 'pair', 'about']);
       expect([sessionOf('#/s/a%2Fb/gate'), machineOf('#/s/a%2Fb?m=lab-pc'), sessionHref('a/b', 'lab-pc')]).toEqual(['a/b', 'lab-pc', '#/s/a%2Fb?m=lab-pc']);
       expect([dotsOf(['a', 'b', 'c'], 'b'), whereOf([], 'build')]).toEqual([['done', 'cur', 'next'], 'build']);
     });
     it('four tabs at the bottom, 等你 first and current; it holds the inbox, its count and the way to the rest', async () => {
       stub({ '/station/mobile.json': json(shell()) });
       mount();
       await screen.findByRole('heading', { name: '1 個在等你' });
       expect(tabs().map((a) => a.textContent)).toEqual(['等你1，1 個在等你', 'Sessions', 'TODO', '回顧']);
       expect(tabs()[0].getAttribute('aria-current')).toBe('page');
       expect(h1()).toBe('等你');
       expect(screen.getByRole('link', { name: /^其他 session/ }).textContent).toBe('其他 session：1 個在跑、1 個停著');
     });
     it('from 等你 a tab pushes one history entry, between other tabs it replaces, and 等你 goes back', async () => {
       stub({ '/station/mobile.json': json(shell()) });
       mount();
       await screen.findByRole('heading', { name: '1 個在等你' });
       const n = window.history.length;
       fireEvent.click(tabs()[1]);
       expect([h1(), window.location.hash, window.history.length]).toEqual(['Sessions', '#/sessions', n + 1]);
       fireEvent.click(tabs()[2]);
       expect([h1(), window.location.hash, window.history.length]).toEqual(['TODO', '#/todo', n + 1]);
       fireEvent.click(tabs()[0]);
       await waitFor(() => expect(h1()).toBe('等你'));
     });
     it('Sessions groups 等你, 在跑, 停著 with project and machine tags and an online dot on each row; a row pushes the session page and its back returns here', async () => {
       stub({ '/station/mobile.json': json(shell({ tasks: [...shell().tasks, row('lab1', '別台的', 'running', { machine: 'lab' }), row('off1', '關機那台的', 'running', { machine: 'laptop', was: true, seen: 0 })] })) });
       window.location.hash = '#/sessions';
       mount();
       await screen.findByText('別台的');
       expect([...document.querySelectorAll('[data-block="m-sessions"] h2')].map((h) => h.textContent)).toEqual(['等你 1 個', '在跑 3 個', '停著 1 個']);
       const off = screen.getByRole('link', { name: /^關機那台的：/ });
       expect([off.textContent, off.querySelector('.m-live-dot')!.getAttribute('data-off')]).toEqual([expect.stringContaining('fankeel · laptop · 離線'), '']);
       const lab = screen.getByRole('link', { name: /^別台的：/ });
       expect([lab.getAttribute('href'), lab.textContent, lab.querySelector('.m-live-dot')!.getAttribute('data-off')]).toEqual(['#/s/lab1?m=lab', expect.stringContaining('fankeel · lab'), null]);
       fireEvent.click(lab);
       expect(document.querySelector('[data-block="m-session"]')!.getAttribute('data-machine')).toBe('lab');
       expect(document.querySelector('[data-block="m-tabbar"]')).toBeNull();
       fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
       await waitFor(() => expect(h1()).toBe('Sessions'));
     });
     it('a session page opened straight from a link has nothing behind it: back lands on 等你 at #/', async () => {
       stub({ '/station/mobile.json': json(shell()) });
       window.location.hash = '#/s/' + GATE.id;
       mount();
       expect(document.querySelector('[data-block="m-session"]')!.getAttribute('data-id')).toBe(GATE.id);
       fireEvent.click(screen.getByRole('button', { name: '返回現在' }));
       expect([h1(), window.location.hash]).toEqual(['等你', '#/']);
     });
     it('/m reads /station/mobile.json only: with no station-data the session page draws at once', async () => {
       const hits = stub({ '/station/mobile.json': json(shell()) });
       mount(() => {}, null);
       await screen.findByRole('heading', { name: '1 個在等你' });
       await hash('#/s/' + GATE.id);
       expect([document.querySelector('[data-block="m-session"]') !== null, screen.queryByText('讀取中…')]).toEqual([true, null]);
       expect([...new Set(hits.map((h) => h.url))]).toEqual(['/station/mobile.json']);
     });
     it('回顧 lists what finished in 48 hours with project and machine tags and an online dot, #/done included; TODO lists every project\'s open TODOs, the full list a line below', async () => {
       const done = [{ id: 'ee045276', task: '桌機 ZIP 轉換', kind: 'end', stage: 'land', at: T0 - 3600e3, usd: 4.21, project: 'fankeel', machine: 'sh-pro6000' },
         { id: 'lp1', task: '筆電上完成的', kind: 'stage', stage: 'build', at: T0, usd: null, project: 'thesis', machine: 'laptop' }];
       const machines = [{ name: 'sh-pro6000', state: 'on', me: true, seen: T0, n: 3 }, { name: 'laptop', state: 'off', me: false, seen: T0, n: 1 }];
       stub({ '/station/mobile.json': json(shell({ done, machines })) });
       window.location.hash = '#/done';
       mount();
       await screen.findByText('桌機 ZIP 轉換');
       expect(h1()).toBe('回顧');
       expect([...document.querySelectorAll('[data-block="m-done"] .m-row')].map((r) => [r.querySelector('[data-block="m-tags"]')!.textContent, r.querySelector('.m-live-dot')!.getAttribute('data-off')]))
         .toEqual([['fankeel · sh-pro6000', null], ['thesis · laptop · 離線', '']]);
       await hash('#/todo');
       expect(document.querySelectorAll('[data-block="m-todo"]')).toHaveLength(1);
       const todos = document.querySelector('[data-block="m-todo"]')!;
       expect([todos.getAttribute('data-root'), todos.getAttribute('data-base'), todos.getAttribute('data-machine'), todos.textContent]).toEqual(['null', '', '', '沒有開著的 TODO。']);
       expect(screen.getByRole('link', { name: '到桌機看 TODO 全表' }).getAttribute('href')).toBe('/?full=1' + hrefOf('work'));
     });
     it('a failed read says when the computer last answered, in the top bar too, and retry reads again', async () => {
       const hits = stub({ '/station/mobile.json': text('boom', 500) });
       mount();
       const alert = await screen.findByRole('alert');
       expect(alert.textContent).toContain('連不到電腦：station 上次回應在 —。');
       expect(document.querySelector('[data-block="m-topbar"]')!.textContent).toContain('連不到電腦');
       fireEvent.click(within(alert).getByRole('button', { name: '重新連到電腦' }));
       await act(async () => {});
       expect(hits.filter((h) => h.url === '/station/mobile.json')).toHaveLength(2);
     });
   });
   ```

3. Run it and watch the new describe fail (`tabOf` still answers `home`, no fourth tab):

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   ```

4. Edit `station-ui/src/components/Mobile.tsx`. Line numbers are those at 4fce1a7cb; apply the edits from the bottom up.

   - Lines 386-471 (`export function Mobile`) are replaced by the block at the end of this step.
   - Delete lines 370-384 (`RemoteSheet`), lines 269-321 (`QuotaButton`, `QuotaWin`, `QuotaSheet`) and lines 225-264 (the station-data types `Stage`, `Live`, `QAcc`, `Left`, and `livesOf`, `msAt`, `remain`, `quotaLeft`, `clashesOf`, `WEEK`, `outWords`, `paintOf`, `usedOf`, `resetWords`). `deviceName` (223), `awayWords` (265-267) and `Pair` (322-368) stay.
   - Lines 208-221 (`DoneList`) are replaced by — each row now carries project and machine tags and the online dot, as the inbox row does (design §1):

     In `station-ui/src/components/Mobile.tsx`, replacing lines 208-221:

     ```tsx
     /** 機器名、專案、在線點（design §1：每列都帶）；off 是那台離線（merge() 的 was，或 machines 說它不在線）。 */
     function Tags({ project, machine, off }: { project?: string; machine?: string; off: boolean }) {
       return (
         <span data-block="m-tags" className="text-muted-foreground"><span dir="auto">{project}</span>{' · '}<span className="m-live-dot" data-off={off ? '' : undefined} aria-hidden="true" />
           <span dir="auto">{machine}</span>{off ? ' · 離線' : ''}</span>
       );
     }
     function DoneList({ poll, done, machines }: { poll: Poll<MobileModel>; done: MDone[]; machines: MMachine[] }) {
       const offOf = (name?: string) => machines.some((x) => x.name === name && x.state !== 'on');
       return (
         <section data-block="m-done" className="m-sec" aria-labelledby="m-done-h" aria-busy={poll.loading || undefined}>
           <div className="m-sec-head"><h2 id="m-done-h" className="sd-h2">48 小時內完成的</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{done.length} 筆</span>}</div>
           <ReadProblem poll={poll} />
           {poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}
           {poll.data && done.length === 0 && <p className="sd-p text-muted-foreground">48 小時內沒有完成的</p>}
           <ul className="m-rows">{done.map((d) => (
             <li key={(d.machine ?? '') + d.id + d.kind + d.stage + d.at} className="m-row"><span className="m-row-1"><span className="m-row-name" dir="auto" title={d.task}>{d.task || '未命名的任務'}</span><span className="m-state">{d.kind === 'end' ? '任務結束' : d.stage + ' 完成'}</span></span>
               <span className="m-row-2"><Tags project={d.project} machine={d.machine} off={offOf(d.machine)} /><span className="tabular-nums">{' · ' + hhmm(d.at) + ' · ' + (usd(d.usd) ?? '—')}</span></span></li>
           ))}</ul>
         </section>
       );
     }
     ```

   - Delete lines 177-206 (`Blocked`, `RcList`). Lines 150-175 (`MAX_ROWS`, `Sessions`) are replaced by:

     In `station-ui/src/components/Mobile.tsx`, replacing lines 150-175:

     ```tsx
     const GROUPS: { h: string; st: St[] }[] = [{ h: '等你', st: ['gate'] }, { h: '在跑', st: ['run', 'stuck'] }, { h: '停著', st: ['idle'] }];
     /** Sessions（prototype sessionsHTML）：開著的照 等你／在跑／停著 分組，每列帶專案、機器、在線點（離線的標出來）與 route 點點；整列推進 session 頁。 */
     function SessionsScreen({ poll, rows, host, now, open }: { poll: Poll<MobileModel>; rows: MRow[]; host: string; now: number; open(id: string, machine?: string): void }) {
       const there = thereOf(poll, now);
       const item = (r: MRow) => {
         const st = stateOf(r);
         const name = r.task || '未命名的任務';
         const peer = peerOf(r, host);
         const ago = r.updated === null ? '' : '，' + dur(there - r.updated) + '前有動靜';
         return (
           <li key={(r.machine ?? '') + r.id} className="msx-item" data-state={st} data-off={r.was || undefined}>
             <a className="msx-row" href={sessionHref(r.id, peer)} data-action="open-session" onClick={(e) => { e.preventDefault(); open(r.id, peer); }}
               aria-label={name + '：' + STATE_WORD[st] + '，' + whereOf(r.route, r.stage) + ago + (r.away ? '，' + awayWords(r.away) : '') + '。點開看對話'}>
               <StateIcon st={st} />
               <span className="msx-main"><span className="ms-name" dir="auto">{name}</span>
                 <Tags project={r.project} machine={r.machine} off={Boolean(r.was)} />
                 <Dots route={r.route} stage={r.stage} />{r.away && <span className="m-away-sum" dir="auto">{awayWords(r.away)}</span>}</span>
               <ChevronRight className="ic-flip msx-go" aria-hidden="true" />
             </a>
           </li>
         );
       };
       return (
         <section data-block="m-sessions" className="m-sec" aria-busy={poll.loading || undefined}>
           <ReadProblem poll={poll} />
           {poll.loading && <><span className="m-sk" /><span className="m-sk m-sk-short" /><span className="m-sk" /></>}
           {poll.data && rows.length === 0 && <><p className="sd-p">沒有開著的 session。</p><p className="sd-p text-muted-foreground">在電腦開 Claude Code、打 /fankeel 開一個任務，這裡就會列出來。</p></>}
           {GROUPS.map((g) => {
             const rs = rows.filter((r) => g.st.includes(stateOf(r)));
             return rs.length > 0 && <section key={g.h} aria-label={g.h}><h2 className="sd-h2">{g.h} <span className="tabular-nums text-muted-foreground">{rs.length} 個</span></h2><ul className="msx-list">{rs.map(item)}</ul></section>;
           })}
         </section>
       );
     }
     /** TODO（design §1）：範圍那個專案開著的 TODO，由 MobileTodos 自己讀 /station/todos.json，外框 data-block="m-todo" 也是它的；全部專案時 root 給 null、machine 照範圍；
      *  挑了專案就取範圍那台的那一列，沒挑機器時先取這台的、再取別台的；別台的專案經 /station/peer/<機器>。桌機全表留在下面一行。 */
     function TodoScreen({ rows, scope, host }: { rows: MRow[]; scope: Scope; host: string }) {
       const mine = (r: MRow) => r.project === scope.project && (scope.machine === null || r.machine === scope.machine);
       const at = scope.project === null ? undefined : rows.find((r) => mine(r) && (scope.machine !== null || !peerOf(r, host))) ?? rows.find(mine);
       const peer = at ? peerOf(at, host) : undefined;
       return (
         <>
           <MobileTodos base={peer ? '/station/peer/' + encodeURIComponent(peer) : undefined} root={at?.root ?? null} machine={scope.machine ?? undefined}
             empty={scope.project === null ? '沒有開著的 TODO。' : '「' + scopeLabel(scope) + '」沒有開著的 TODO。'} />
           <a className="sd-link" href={'/?full=1' + hrefOf('work')}>到桌機看 TODO 全表</a>
         </>
       );
     }
     ```

   - Delete lines 129-148 (`FIRST_CARDS`, `Gates`) and lines 108-122 (`GateCard`). `thereOf` (124-127) stays.
   - Line 104 (the 401 `Problem`'s `next`) becomes:

     In `station-ui/src/components/Mobile.tsx`, replacing line 104:

     ```tsx
         ? <Problem why="這支手機還沒配對，或配對失效了。" next="在下面的「配對這支手機」或 ☰ › 設定 › 配對 掃桌機 設定 › 手機遠端 的 QR，或打 8 位配對碼；配對好這頁會自己接上。" act="重新連到電腦" onRetry={poll.retry} />
     ```

   - Delete lines 92-94 (`SWIPE_PX`, `swipeOf`).
   - Lines 63-73 (the routing comment through `TABS`) are replaced by:

     In `station-ui/src/components/Mobile.tsx`, replacing lines 63-73:

     ```tsx
     /** #/s/<id>（與 lib/render.js:299 印的 #/s/<id>/gate）是 session 頁，可帶 ?m=<別台電腦>；#/set/<頁>、#/about、#/files、#/remote 是 ☰ 的子頁；
      *  #/done 是舊的「完成」，現在在回顧；其餘（含 #/pair/<碼>、舊的 #/ask、#/rc）都是等你。 */
     const SESSION_HASH = /^#\/s\/([^/?]+)(?:\/gate)?(?:\?m=([^/?&]+))?$/;
     const PAGE_HASH = /^#\/(?:set\/[a-z]+|about|files|remote)$/;
     export const tabOf = (hash: string): Tab => (SESSION_HASH.test(hash) ? 'session' : PAGE_HASH.test(hash) ? 'page' : hash === '#/sessions' ? 'sessions'
       : hash === '#/todo' ? 'todo' : hash === '#/review' || hash === '#/done' ? 'review' : 'inbox');
     /** 子頁的名字：#/set/pair → pair；MobileSession 給沒配對的手機的 #/remote 也是配對。 */
     export const pageOf = (hash: string) => (hash === '#/remote' ? 'pair' : hash.replace(/^#\/(?:set\/)?/, ''));
     export const sessionOf = (hash: string): string | null => { const m = SESSION_HASH.exec(hash); return m ? decodeURIComponent(m[1]) : null; };
     export const machineOf = (hash: string): string | null => { const m = SESSION_HASH.exec(hash); return m?.[2] ? decodeURIComponent(m[2]) : null; };
     type Top = 'inbox' | 'sessions' | 'todo' | 'review';
     const TABS: { key: Top; label: string; href: string; Icon: typeof House }[] = [
       { key: 'inbox', label: '等你', href: '#/', Icon: Inbox }, { key: 'sessions', label: 'Sessions', href: '#/sessions', Icon: SquareTerminal },
       { key: 'todo', label: 'TODO', href: '#/todo', Icon: ListChecks }, { key: 'review', label: '回顧', href: '#/review', Icon: History },
     ];
     ```

   - After line 55 (the end of `usePoll`), insert:

     In `station-ui/src/components/Mobile.tsx`, after line 55:

     ```tsx
     type NavState = { m?: number; layer?: string };
     const navState = (): NavState => (window.history.state as NavState | null) ?? {};
     /** 返回一層一層關（design §1）：每進一層 pushState 把深度 m 加一，☰ 與 sheet 各佔一格 layer；深度 0 的返回不離開 /m，改到 parent。 */
     export function useNav() {
       const [hash, setHash] = useState(() => window.location.hash);
       const [layer, setLayer] = useState<string | null>(() => navState().layer ?? null);
       useEffect(() => {
         const on = () => { setHash(window.location.hash); setLayer(navState().layer ?? null); };
         window.addEventListener('popstate', on);
         window.addEventListener('hashchange', on);
         return () => { window.removeEventListener('popstate', on); window.removeEventListener('hashchange', on); };
       }, []);
       const depth = () => navState().m ?? 0;
       const to = (h: string, m: number, push: boolean) => { window.history[push ? 'pushState' : 'replaceState']({ m }, '', h); setHash(h); setLayer(null); };
       return {
         hash, layer, depth,
         go: (h: string) => to(h, depth() + 1, true),
         replace: (h: string) => to(h, depth(), false),
         back: (parent: string) => (depth() > 0 ? window.history.back() : to(parent, 0, false)),
         openLayer: (name: string) => { const st = navState(); window.history[st.layer ? 'replaceState' : 'pushState']({ m: st.m ?? 0, layer: name }, ''); setLayer(name); },
         closeLayer: () => (navState().layer ? window.history.back() : setLayer(null)),
         /** ☰ 裡點一個子頁：那格 layer 換成子頁，子頁的返回回到開 ☰ 之前的畫面。 */
         layerTo: (h: string) => to(h, depth() + 1, false),
       };
     }
     ```

   - Lines 22-30 (the types from `MQuestion` through `Tab`; `Polled` and `Poll` at 31-32 stay) are replaced by:

     In `station-ui/src/components/Mobile.tsx`, replacing lines 22-30:

     ```tsx
     export type MQuestion = { question: string; header?: string; options: { label: string; description?: string }[]; multiSelect?: boolean };
     export type MGate = { id: string; root: string; task: string; project: string; stage: string; route: string[]; questions: MQuestion[]; since: number; until: number; machine?: string };
     export type MDone = { id: string; task: string; kind: 'stage' | 'end'; stage: string; at: number; usd: number | null; project?: string; machine?: string };
     export type MRc = { id: string; task: string; name: string; machine: string };
     /** lib/mobile.js merge() 的 machines：第一台是這台；off 那台的列標 was，unpaired 只列名字。 */
     export type MMachine = { name: string; state: 'on' | 'off' | 'unpaired' | 'wait'; me: boolean; seen: number | null; n: number };
     export type MobileModel = { host: string; at: number; gates: MGate[]; tasks: MRow[]; stopped: MRow[]; done: MDone[]; rc: { live: MRc[]; ended: MRc[] }; machines?: MMachine[] };
     export type Tab = 'inbox' | 'sessions' | 'todo' | 'review' | 'session' | 'page';
     ```

   - Lines 1-20 (header comment and imports) are replaced by:

     In `station-ui/src/components/Mobile.tsx`, replacing lines 1-20:

     ```tsx
     // station-ui/src/components/Mobile.tsx — /m 手機頁（.fankeel/build/2026-11-22-mobile-station/prototype.html，design §1）：底部 4 格 等你 · Sessions · TODO · 回顧，
     // 首頁是 MobileInbox 收件匣；session 頁是推進去的一層（MobileSession）；☰ 與 #/set/… 子頁放次要的。只讀 /station/mobile.json（每 5 秒），
     // 不讀 props.data（App 的 station-data.js）。返回一層一層關：useNav 每進一層 pushState 記深度。
     import { useEffect, useId, useRef, useState } from 'react';
     import type { ReactNode } from 'react';
     import { ChevronLeft, ChevronRight, CircleDashed, CirclePause, CirclePlay, Flag, History, House, Inbox, ListChecks, QrCode, SquareTerminal } from 'lucide-react';
     import { MobileSession } from '@/components/MobileSession';
     import { ALL, MobileInbox, inScope, peerOf, scopeLabel, sessionHref } from '@/components/MobileInbox';
     import type { MAway, MRow, Scope } from '@/components/MobileInbox';
     import { MobileTodos } from '@/components/MobileTodos';
     import { ScanQr } from '@/components/MobileMedia';
     import { Button } from '@/components/ui/button';
     import { getJson, postForm } from '@/lib/fetch';
     import { codeIn } from '@/lib/scan';
     import { clock } from '@/lib/live';
     import { dur } from '@/lib/format';
     import { usd } from '@/lib/model.js';
     import type { Load } from '@/lib/poll.js';
     import { hrefOf } from '@/lib/route';
     import type { StationData } from '@/lib/route';
     import './Mobile.css';

     export { sessionHref };
     export type { MAway, MRow };
     ```

   The block that replaces lines 386-471, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
   const Frame = ({ children }: { children: ReactNode }) => <div className="m-frame"><div data-block="m-phone" className="m-phone">{children}</div></div>;
   /** ☰ 子頁的頂列：← 與頁名（prototype subHead）。 */
   function SubHead({ title, back }: { title: string; back(): void }) {
     return (
       <header data-block="m-sub-head" className="m-top">
         <Button variant="ghost" className="m-icon-btn" data-action="back" aria-label="返回" onClick={back}><ChevronLeft className="ic-flip" aria-hidden="true" /></Button>
         <h1>{title}</h1>
       </header>
     );
   }
   const PAGE_TITLE: Record<string, string> = { pair: '配對' };

   // data and load are App's station-data read (App.tsx:200); /m reads neither (design §3).
   export function Mobile({ now, reload }: { data: StationData | null; load: Load; now: number; reload(): void }): ReactNode {
     const nav = useNav();
     const tab = tabOf(nav.hash);
     const sid = sessionOf(nav.hash);
     // session 頁的資料由 MobileSession 自己讀；回到列表時 usePoll 還留著上一次的清單，不會閃讀取中。
     const list = usePoll<MobileModel>(tab === 'session' ? null : '/station/mobile.json', 5000);
     const [scope, setScope] = useState<Scope>(ALL);
     // 網址帶的配對碼只在 mobile.json 回 401 時送一次（舊 /m，assets/station/mobile.js:2071），送過就丟；pairOk 讓「配對好了」留到離開等你為止。
     const [pairCode, setPairCode] = useState(() => codeIn(window.location.hash));
     const [pairOk, setPairOk] = useState(false);
     useEffect(() => setPairOk(false), [tab]);
     const unpaired = list.error?.status === 401;
     const paired = () => {
       if (tabOf(window.location.hash) === 'inbox') setPairOk(true);
       if (/^#\/pair\//.test(window.location.hash)) nav.replace('#/');
       list.retry();
       reload();
     };
     const m = list.data;
     const host = m?.host ?? '';
     const all = m ? [...m.stopped, ...m.tasks] : [];
     const rows = all.filter((r) => inScope(r, scope));
     const waiting = rows.filter((r) => r.gate && !r.was).length;
     const rest = rows.filter((r) => !r.gate);
     const nRun = rest.filter((r) => stateOf(r) !== 'idle').length;
     const open = (id: string, machine?: string) => nav.go(sessionHref(id, machine));
     // Inside .m-phone: its 412px frame, focus ring and the shared sd-link rule that gives MobileSession's links a 44px target are scoped to it.
     if (tab === 'session' && sid) return <Frame><MobileSession id={sid} machine={machineOf(nav.hash) ?? undefined} back={() => nav.back('#/')} /></Frame>;
     if (tab === 'page') {
       const key = pageOf(nav.hash);
       return (
         <Frame>
           <SubHead title={PAGE_TITLE[key] ?? '找不到這頁'} back={() => nav.back('#/')} />
           <main className="m-main" data-block={'m-page-' + key}>
             {key === 'pair' ? <Pair auto={null} onPaired={() => { list.retry(); reload(); }} /> : <p className="sd-p">這個網址沒有對應的畫面，可能是舊的連結。回到「等你」重新點一次。</p>}
           </main>
         </Frame>
       );
     }
     const top: Top = tab === 'session' ? 'inbox' : tab;
     // prototype navTab：從等你去別格留一格歷史，其他格之間互換不留，所以返回一定先回到等你。
     const navTab = (to: (typeof TABS)[number]) => {
       if (to.key === top) return window.scrollTo(0, 0);
       if (top === 'inbox') return nav.go(to.href);
       if (to.key === 'inbox' && nav.depth() > 0) return window.history.back();
       nav.replace(to.href);
     };
     const live = list.error ? '連不到' + (host ? ' ' + host : '電腦') : (host ? host + ' ' : '電腦') + '連著';
     return (
       <Frame>
         <header data-block="m-topbar" className="m-top">
           <h1>{TABS.find((t) => t.key === top)!.label}</h1>
           <span className="m-live" role="status"><span className="m-live-dot" data-off={list.error ? '' : undefined} aria-hidden="true" /><span className="m-live-t">{live}</span></span>
         </header>
         <main className="m-main">
           {top === 'inbox' && <>
             {(unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}
             <ReadProblem poll={list} />
             {list.loading && <><span className="m-sk m-sk-q" /><span className="m-sk m-sk-card" /></>}
             {m && <MobileInbox rows={rows} scope={scope} host={host} open={open} />}
             {m && <a className="sd-link" href="#/sessions" data-action="more-sessions" onClick={(e) => { e.preventDefault(); navTab(TABS[1]); }}>其他 session：{nRun} 個在跑、{rest.length - nRun} 個停著</a>}
           </>}
           {top === 'sessions' && <SessionsScreen poll={list} rows={rows} host={host} now={now} open={open} />}
           {top === 'todo' && <TodoScreen rows={all} scope={scope} host={host} />}
           {top === 'review' && <>
             <DoneList poll={list} done={(m?.done ?? []).filter((d) => inScope(d, scope))} machines={m?.machines ?? []} />
             <a className="sd-link" href={'/?full=1' + hrefOf('review')}>到桌機 回顧 看總覽、花費、週報</a>
           </>}
         </main>
         <nav data-block="m-tabbar" className="m-tabs" aria-label="主要分頁" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
           {TABS.map((t) => (
             <a key={t.key} className="m-tab" href={t.href} data-action={'tab-' + t.key} aria-current={top === t.key ? 'page' : undefined} onClick={(e) => { e.preventDefault(); navTab(t); }}>
               <t.Icon aria-hidden="true" />{t.label}
               {t.key === 'inbox' && waiting > 0 && <><span className="m-tab-n" aria-hidden="true">{waiting}</span><span className="sr-only">，{waiting} 個在等你</span></>}
             </a>
           ))}
         </nav>
       </Frame>
     );
   }
   ```

   `setScope` is unused until Task 3; leave it.

5. Run it and watch it pass, then the App flow that draws the real /m, then the type check:

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   cd station-ui && npx vitest run src/App.test.tsx -t F10
   cd station-ui && npx tsc --noEmit
   ```

6. Commit:

   ```
   git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.test.tsx
   git commit -m "feat: /m 換成底部 4 格的殼，session 頁推進去、返回一層一層關，不再讀 station-data"
   ```

## Task 3: ☰ menu, the 範圍 chip and sheet, the ☰ pages

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — `MenuSheet`, `ScopeChip`, `ScopeSheet`, `PageBody`; the ☰ button, the chip, the layers
- Test: `station-ui/src/components/Mobile.test.tsx`
- Read: `station-ui/src/components/ui/sheet.tsx` — `Sheet`, `SheetContent` (`side="left"`), `SheetHeader`, `SheetTitle`, `SheetDescription`
- Read: `station-ui/src/components/ui/drawer.tsx` — `Drawer`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription`
- Read: `station-ui/src/components/MobileInbox.tsx` — `scopeLabel`, `peerOf`, `sessionHref`
- Read: `lib/profile.js` — line 51, the values `gate.station` takes
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — the drawer (lines 569-615), the scope sheet (lines 617-627, 1030-1101), `machinesHTML` (lines 1441-1445), `PAGES` (lines 1178-1182)

**Interfaces:**
- Consumes: `useNav()`'s `layer`, `openLayer`, `closeLayer`, `layerTo`, `back`; `MMachine`, `MobileModel.machines`, `PAGE_TITLE` (Task 2); `scopeLabel`, `peerOf`, `sessionHref`, `Scope`, `ALL` (Task 1); `remote.PHONE_KEYS` = `new Set(['phone.hold', 'gate.station'])` (group A) — POST `/profile` `scope=project project=<root> key=gate.station value=<off|60|120|300>`
- Produces: `projectsOf(rows: MRow[]) → { machine: string; project: string; n: number; at: number }[]` (newest first); localStorage key `fankeel.m.pins` holding `string[]` of `"<machine> · <project>"`

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the layer swap (☰ → 範圍) and the page that replaces the ☰ entry decide what back does and have to be reasoned about.

1. Write the failing tests. At the end of `station-ui/src/components/Mobile.test.tsx`, add:

   ```tsx
   const MACHINES = [{ name: 'sh-pro6000', state: 'on', me: true, seen: T0, n: 3 }, { name: 'laptop', state: 'off', me: false, seen: T0 - 3600e3, n: 1 }, { name: 'lab', state: 'unpaired', me: false, seen: null, n: 0 }];
   const menu = () => document.querySelector('[data-block="m-drawer"]') as HTMLElement | null;
   const scopeSheet = () => document.querySelector('[data-block="m-scope-sheet"]') as HTMLElement | null;
   const home = async () => { stub({ '/station/mobile.json': json(shell({ machines: MACHINES })), '/profile': text('ok', 200) }); mount(); await screen.findByRole('heading', { name: '1 個在等你' }); };
   const openMenu = () => fireEvent.click(screen.getByRole('button', { name: '選單：範圍、檔案、設定、關於' }));

   describe('Mobile — ☰ and 範圍 (design §1)', () => {
     beforeEach(() => localStorage.removeItem('fankeel.m.pins'));
     it('☰ holds only the secondary: 範圍, 檔案, 設定, 關於; back closes it and nothing else', async () => {
       await home();
       openMenu();
       expect([...menu()!.querySelectorAll('.m-row')].map((x) => x.querySelector('span')!.textContent)).toEqual(['範圍', '檔案', '配對', '機器', '從手機答', '語音 JUSSAY', '深淺色', '關於']);
       act(() => window.history.back());
       await waitFor(() => expect(menu()).toBeNull());
       expect(h1()).toBe('等你');
     });
     it("a page from ☰ takes the menu's place: 機器 lists each machine and its state; back returns to 等你", async () => {
       await home();
       openMenu();
       fireEvent.click(within(menu()!).getByRole('link', { name: /^機器/ }));
       await waitFor(() => expect(menu()).toBeNull());
       expect([h1(), window.location.hash]).toEqual(['機器', '#/set/machines']);
       expect([...document.querySelectorAll('[data-block="m-machines"] .m-row')].map((r) => r.textContent)).toEqual([
         expect.stringMatching(/^sh-pro6000（這台）開著3 個 session/), expect.stringMatching(/^laptop離線1 個 session · 最後看到 \d\d:\d\d/), expect.stringMatching(/^lab未配對在 lab 的 station/)]);
       fireEvent.click(screen.getByRole('button', { name: '返回' }));
       await waitFor(() => expect(h1()).toBe('等你'));
     });
     it('the 範圍 chip opens a sheet of machines, recent projects and a search; a pick filters 等你 and names itself on the chip', async () => {
       await home();
       fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
       expect(scopeSheet()!.textContent).toMatch(/全部機器 · 全部專案[\s\S]*最近[\s\S]*fankeel[\s\S]*thesis[\s\S]*機器[\s\S]*sh-pro6000 · 全部專案[\s\S]*開著[\s\S]*laptop · 全部專案[\s\S]*離線[\s\S]*lab[\s\S]*未配對/);
       fireEvent.change(within(scopeSheet()!).getByRole('searchbox', { name: '搜尋專案或機器' }), { target: { value: 'thes' } });
       expect(within(scopeSheet()!).queryByRole('button', { name: /^fankeel/ })).toBeNull();
       fireEvent.click(within(scopeSheet()!).getByRole('button', { name: /^thesis/ }));
       await waitFor(() => expect(scopeSheet()).toBeNull());
       expect(screen.getByRole('button', { name: /^範圍/ }).textContent).toContain('sh-pro6000 · thesis');
       expect(screen.getByRole('heading', { name: '都處理完了' })).toBeTruthy();
     });
     it('a pinned project is kept under 釘選', async () => {
       await home();
       fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
       fireEvent.click(screen.getByRole('button', { name: '釘選 thesis' }));
       expect(JSON.parse(localStorage.getItem('fankeel.m.pins')!)).toEqual(['sh-pro6000 · thesis']);
       expect(within(screen.getByRole('region', { name: '釘選' })).getByRole('button', { name: /^thesis/ })).toBeTruthy();
     });
     it('TODO follows the 範圍: the chip is there too, and a picked project hands its root to MobileTodos', async () => {
       await home();
       fireEvent.click(screen.getByRole('button', { name: /^範圍/ }));
       fireEvent.click(within(scopeSheet()!).getByRole('button', { name: /^thesis/ }));
       await waitFor(() => expect(scopeSheet()).toBeNull());
       fireEvent.click(tabs()[2]);
       const todos = document.querySelector('[data-block="m-todo"]')!;
       expect([todos.getAttribute('data-root'), todos.getAttribute('data-base'), todos.getAttribute('data-machine'), todos.textContent]).toEqual(['F:\\ymlab\\thesis', '', 'sh-pro6000', '「sh-pro6000 · thesis」沒有開著的 TODO。']);
       expect(screen.getByRole('button', { name: /^範圍/ }).textContent).toContain('sh-pro6000 · thesis');
     });
     it('從手機答 writes gate.station for a project on this computer through POST /profile', async () => {
       const hits = stub({ '/station/mobile.json': json(shell({ machines: MACHINES })), '/profile': text('ok', 200) });
       window.location.hash = '#/set/answer';
       mount();
       fireEvent.click(within(await screen.findByRole('group', { name: 'fankeel 從手機答' })).getByRole('button', { name: '2 分' }));
       await screen.findByText('已開：gate 先等手機 120 秒');
       expect([...new URLSearchParams(hits.find((h) => h.url === '/profile')!.init!.body as string)]).toEqual([['scope', 'project'], ['project', 'F:\\ymlab\\fankeel'], ['key', 'gate.station'], ['value', '120']]);
     });
     it('深淺色 in ☰ toggles the dark class and says which', async () => {
       await home();
       openMenu();
       const theme = within(menu()!).getByRole('button', { name: /^深淺色/ });
       fireEvent.click(theme);
       expect([document.documentElement.classList.contains('dark'), theme.textContent]).toEqual([true, '深淺色深色']);
     });
   });
   ```

2. Run it and watch it fail (no ☰ button):

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   ```

3. Write the implementation in `station-ui/src/components/Mobile.tsx`.

   The lucide import line (Task 2's line 6) becomes, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
   import { ChevronDown, ChevronLeft, ChevronRight, CircleDashed, CirclePause, CirclePlay, Flag, FolderCode, History, House, Inbox, Info, ListChecks, Menu, Mic, Monitor, Moon, Pin, QrCode, Server, Smartphone, SquareTerminal } from 'lucide-react';
   ```

   The `MobileInbox` import line becomes, and two UI imports join it, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
   import { ALL, MobileInbox, inScope, peerOf, scopeLabel, sessionHref } from '@/components/MobileInbox';
   import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
   import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
   ```

   Task 2's `const PAGE_TITLE …` line becomes, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
   const PAGE_TITLE: Record<string, string> = { pair: '配對', machines: '機器', answer: '從手機答', voice: '語音 JUSSAY', about: '關於', files: '檔案' };
   ```

   After `Pair` (before `const Frame`), add, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
   type Proj = { machine: string; project: string; n: number; at: number };
   /** 範圍 sheet 的專案：每台機器 × 專案一個，最近有動靜的在前。 */
   export function projectsOf(rows: MRow[]): Proj[] {
     const by = new Map<string, Proj>();
     for (const r of rows) {
       const k = (r.machine ?? '') + ' · ' + r.project;
       const p = by.get(k) ?? { machine: r.machine ?? '', project: r.project, n: 0, at: 0 };
       p.n += 1;
       p.at = Math.max(p.at, r.updated ?? 0);
       by.set(k, p);
     }
     return [...by.values()].sort((a, b) => b.at - a.at);
   }
   const PIN_KEY = 'fankeel.m.pins';
   const readPins = (): string[] => {
     try { const v: unknown = JSON.parse(localStorage.getItem(PIN_KEY) || '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
   };
   const MACHINE_WORD: Record<MMachine['state'], string> = { on: '開著', off: '離線', unpaired: '未配對', wait: '連線中' };

   function ScopeChip({ scope, onOpen }: { scope: Scope; onOpen(): void }) {
     return (
       <div data-block="m-scope" className="m-sec-head">
         <Button variant="outline" className="m-btn" data-action="open-scope" aria-haspopup="dialog" onClick={onOpen}>
           <span className="text-muted-foreground">範圍</span><b dir="auto">{scopeLabel(scope)}</b><ChevronDown aria-hidden="true" />
         </Button>
       </div>
     );
   }
   /** 範圍 sheet（prototype m-scope-sheet）：全部、釘選、最近、機器（狀態、最後看到），上面一格搜尋。 */
   function ScopeSheet({ machines, projects, scope, onPick, onClose }: { machines: MMachine[]; projects: Proj[]; scope: Scope; onPick(s: Scope): void; onClose(): void }) {
     const [q, setQ] = useState('');
     const [pins, setPins] = useState(readPins);
     const keyOf = (p: Proj) => p.machine + ' · ' + p.project;
     const pin = (p: Proj) => {
       const k = keyOf(p);
       const next = pins.includes(k) ? pins.filter((x) => x !== k) : [...pins, k];
       setPins(next);
       localStorage.setItem(PIN_KEY, JSON.stringify(next));
     };
     const word = q.trim().toLowerCase();
     const shown = projects.filter((p) => !word || p.project.toLowerCase().includes(word) || p.machine.toLowerCase().includes(word));
     const item = (s: Scope, label: string, sub: string, p?: Proj) => (
       <li key={(s.machine ?? '*') + '/' + (s.project ?? '*')} className="m-row">
         <button type="button" className="m-row" data-action="set-scope" aria-pressed={s.machine === scope.machine && s.project === scope.project} onClick={() => onPick(s)}>
           <span dir="auto">{label}</span><small className="text-muted-foreground">{sub}</small>
         </button>
         {p && <Button variant="ghost" className="m-icon-btn" data-action="pin" aria-pressed={pins.includes(keyOf(p))} aria-label={(pins.includes(keyOf(p)) ? '取消釘選 ' : '釘選 ') + p.project} onClick={() => pin(p)}><Pin aria-hidden="true" /></Button>}
       </li>
     );
     const proj = (p: Proj) => item({ machine: p.machine, project: p.project }, p.project, p.machine + ' · ' + p.n + ' 個 session', p);
     return (
       <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
         <DrawerContent data-block="m-scope-sheet" className="m-sheet">
           <DrawerHeader className="m-sheet-head text-start">
             <DrawerTitle className="sd-h2 m-sheet-h">範圍</DrawerTitle>
             <DrawerDescription>現在：{scopeLabel(scope)}</DrawerDescription>
             <input className="m-own" type="search" aria-label="搜尋專案或機器" placeholder="例：fankeel 或 laptop" value={q} onChange={(e) => setQ(e.target.value)} />
           </DrawerHeader>
           <div className="m-sheet-body">
             {word && !shown.length && !machines.some((x) => x.name.toLowerCase().includes(word)) ? <p className="sd-p" role="status">找不到「{q.trim()}」的專案或機器。</p> : <>
               <ul className="m-rows">{item(ALL, '全部機器 · 全部專案', projects.reduce((n, p) => n + p.n, 0) + ' 個 session')}</ul>
               {shown.some((p) => pins.includes(keyOf(p))) && <section aria-label="釘選"><h3 className="sd-h2">釘選</h3><ul className="m-rows">{shown.filter((p) => pins.includes(keyOf(p))).map(proj)}</ul></section>}
               <section aria-label="最近"><h3 className="sd-h2">最近</h3><ul className="m-rows">{shown.slice(0, 5).map(proj)}</ul></section>
               <section aria-label="機器"><h3 className="sd-h2">機器</h3><ul className="m-rows">
                 {machines.filter((x) => !word || x.name.toLowerCase().includes(word)).map((x) => x.state === 'unpaired'
                   ? <li key={x.name} className="m-row"><span dir="auto">{x.name}</span><small className="text-muted-foreground">未配對；到 ☰ › 設定 › 機器 看怎麼配</small></li>
                   : item({ machine: x.name, project: null }, x.name + ' · 全部專案', MACHINE_WORD[x.state] + (x.state === 'off' && x.seen ? ' · 最後看到 ' + hhmm(x.seen) : '') + ' · ' + x.n + ' 個 session'))}
               </ul></section>
             </>}
           </div>
         </DrawerContent>
       </Drawer>
     );
   }
   function ThemeRow() {
     const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
     return (
       <button type="button" className="m-row" data-action="toggle-theme" aria-pressed={dark} onClick={() => { document.documentElement.classList.toggle('dark', !dark); setDark(!dark); }}>
         <Moon aria-hidden="true" /><span>深淺色</span><small className="text-muted-foreground">{dark ? '深色' : '淺色'}</small>
       </button>
     );
   }
   /** ☰（design §1）：只放次要的——範圍、檔案、設定（配對、機器、從手機答、JUSSAY、深淺色）、關於。只有點才開，不從邊緣滑出。 */
   function MenuSheet({ scope, machines, onScope, to, onClose }: { scope: Scope; machines: MMachine[]; onScope(): void; to(h: string): void; onClose(): void }) {
     const link = (h: string, Icon: typeof House, label: string, sub: string) => (
       <li><a className="m-row" href={h} data-action="menu-link" onClick={(e) => { e.preventDefault(); to(h); }}><Icon aria-hidden="true" /><span>{label}</span><small className="text-muted-foreground">{sub}</small></a></li>
     );
     return (
       <Sheet open onOpenChange={(o) => { if (!o) onClose(); }}>
         <SheetContent side="left" data-block="m-drawer" className="m-sheet">
           <SheetHeader><SheetTitle>station</SheetTitle><SheetDescription className="sr-only">範圍、檔案、設定、關於</SheetDescription></SheetHeader>
           <ul className="m-rows">
             <li><button type="button" className="m-row" data-action="open-scope" onClick={onScope}><Monitor aria-hidden="true" /><span>範圍</span><small className="text-muted-foreground">{scopeLabel(scope)}</small></button></li>
             {link('#/files', FolderCode, '檔案', '各 session 改過的檔')}
           </ul>
           <section aria-labelledby="m-drw-set"><h3 id="m-drw-set" className="sd-h2">設定</h3><ul className="m-rows">
             {link('#/set/pair', Smartphone, '配對', '這支手機')}
             {link('#/set/machines', Server, '機器', machines.filter((x) => x.state === 'on').length + ' 台開著')}
             {link('#/set/answer', CirclePause, '從手機答', 'gate.station')}
             {link('#/set/voice', Mic, '語音 JUSSAY', '還沒裝')}
             <li><ThemeRow /></li>
           </ul></section>
           <ul className="m-rows">{link('#/about', Info, '關於', 'station 手機版')}</ul>
         </SheetContent>
       </Sheet>
     );
   }
   const GATE_WAIT: [string, string][] = [['off', '關'], ['60', '1 分'], ['120', '2 分'], ['300', '5 分']];
   /** ☰ 的子頁。從手機答只列這台的專案：/profile 不在 lib/peers.js 的轉送清單上。 */
   function PageBody({ k, m, rows, host, onPaired, open }: { k: string; m: MobileModel | null; rows: MRow[]; host: string; onPaired(): void; open(id: string, machine?: string): void }) {
     const [said, setSaid] = useState<Record<string, string>>({});
     if (k === 'pair') return <Pair auto={null} onPaired={onPaired} />;
     if (k === 'machines') return (
       <ul className="m-rows" data-block="m-machines">{(m?.machines ?? []).map((x) => (
         <li key={x.name} className="m-row">
           <span className="m-row-1"><span className="m-row-name"><span className="m-live-dot" data-off={x.state === 'on' ? undefined : ''} aria-hidden="true" />{x.name}{x.me ? '（這台）' : ''}</span><span className="m-state">{MACHINE_WORD[x.state]}</span></span>
           <span className="m-row-2">{x.state === 'unpaired' ? '在 ' + x.name + ' 的 station 按「配對別台」配對' : x.n + ' 個 session' + (x.state === 'off' && x.seen ? ' · 最後看到 ' + hhmm(x.seen) : '')}</span>
         </li>))}</ul>
     );
     if (k === 'answer') {
       const roots = new Map<string, string>();
       for (const r of rows) if (!peerOf(r, host) && !roots.has(r.root)) roots.set(r.root, r.project);
       const set = async (root: string, value: string) => {
         setSaid((s) => ({ ...s, [root]: '寫入中…' }));
         const r = await postForm('/profile', { scope: 'project', project: root, key: 'gate.station', value });
         setSaid((s) => ({ ...s, [root]: r.ok ? (value === 'off' ? '已關：gate 照常在終端問' : '已開：gate 先等手機 ' + value + ' 秒') : '沒寫進去（' + r.status + '）：' + r.why }));
       };
       return (
         <section data-block="m-answer-set" className="m-sec">
           <p className="sd-p text-muted-foreground">開了之後，這個專案的 session 停在 gate 或提問時，先等手機答這麼久，逾時才回終端問（profile 的 gate.station）。</p>
           {roots.size === 0 && <p className="sd-p">{host || '這台'} 上沒有開著的專案。</p>}
           <ul className="m-rows">{[...roots].map(([root, project]) => (
             <li key={root} className="m-row"><span className="m-row-name" dir="auto">{project}</span>
               <span role="group" aria-label={project + ' 從手機答'}>{GATE_WAIT.map(([v, w]) => <Button key={v} variant="outline" className="m-btn" data-action="gate-station" onClick={() => void set(root, v)}>{w}</Button>)}</span>
               {said[root] && <span className="m-row-2" role="status">{said[root]}</span>}</li>))}</ul>
         </section>
       );
     }
     if (k === 'voice') return <p className="sd-p">JUSSAY 還沒裝。裝好之後，回覆框的「語音」按住說話，會自動轉成文字放進回覆框；裝在哪裡還沒定（TODO station-ui-22）。</p>;
     if (k === 'about') return <p className="sd-p">station 手機版 /m · 連著 {host || '電腦'}，經 Tailscale。</p>;
     if (k === 'files') return (
       <ul className="m-rows" data-block="m-files-list">{rows.map((r) => {
         const peer = peerOf(r, host);
         return <li key={(r.machine ?? '') + r.id}><a className="m-row" href={sessionHref(r.id, peer)} onClick={(e) => { e.preventDefault(); open(r.id, peer); }}>
           <span className="m-row-name" dir="auto">{r.task || '未命名的任務'}</span><span className="m-row-2" dir="auto">{r.project} · {r.machine} · 到 session 的 Diff 看改過的檔</span></a></li>;
       })}</ul>
     );
     return <p className="sd-p">這個網址沒有對應的畫面，可能是舊的連結。回到「等你」重新點一次。</p>;
   }
   ```

   In `Mobile` (Task 2's block), three edits. The page branch's `{key === 'pair' ? <Pair … /> : <p …>…</p>}` becomes, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
               <PageBody k={key} m={m} rows={all} host={host} onPaired={() => { list.retry(); reload(); }} open={open} />
   ```

   In the top bar, before the h1, add, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
           <Button variant="ghost" className="m-icon-btn" data-action="open-drawer" aria-label="選單：範圍、檔案、設定、關於" aria-haspopup="dialog" onClick={() => nav.openLayer('drawer')}><Menu aria-hidden="true" /></Button>
   ```

   At the top of the main element, add the chip — only with data, so an unpaired 等你 still opens on 配對; on TODO too, since the list follows the scope — in `station-ui/src/components/Mobile.tsx`:

   ```tsx
           {m && <ScopeChip scope={scope} onOpen={() => nav.openLayer('scope')} />}
   ```

   And after the closing tag of the bottom-bar nav, before the main return's closing Frame tag, in `station-ui/src/components/Mobile.tsx`:

   ```tsx
         {nav.layer === 'drawer' && <MenuSheet scope={scope} machines={m?.machines ?? []} onScope={() => nav.openLayer('scope')} to={nav.layerTo} onClose={nav.closeLayer} />}
         {nav.layer === 'scope' && <ScopeSheet machines={m?.machines ?? []} projects={projectsOf(all)} scope={scope} onPick={(s) => { setScope(s); nav.closeLayer(); }} onClose={nav.closeLayer} />}
   ```

4. Run it and watch it pass, then the type check:

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   cd station-ui && npx tsc --noEmit
   ```

5. Commit:

   ```
   git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.test.tsx
   git commit -m "feat: /m 的 ☰ 只放次要、範圍 chip 與 sheet（機器狀態、釘選、最近、搜尋）、從手機答"
   ```

## Coverage

| promise | task |
|---|---|
| Bottom bar: 等你 · Sessions · TODO · 回顧. Home is the 等你 inbox; a simple gate is answered on the row (with 復原). | Task 1 (the row and 復原), Task 2 (the bar and its screens; TODO renders group E's `MobileTodos` for the scope — root and machine, this computer's row before a peer's — the desktop full list a line below), Task 3 (TODO follows the 範圍 chip) |
| ☰ top-left holds only the secondary: 範圍, 檔案, 設定 (配對, 機器, JUSSAY, 深淺色), 關於. | Task 3 (Task 2 moves 配對 to `#/set/pair`) |
| Scope = a machine · project chip opening a sheet (machine state, pinned, recent, search). Default 全部機器 · 全部專案. Rows carry project and machine tags and an online dot; an off machine's rows show `was` and no answer buttons. | Task 3 (chip, sheet), Task 1 (inbox row tags, dot, `was`), Task 2 (Sessions and 回顧 rows: project and machine tags and the online dot through `Tags`) |
| Session page is pushed: `← 任務名 •••`; tabs 對話 · 進度 · Diff · 派工 · TODO; reply box at the bottom | Task 2 pushes it and owns its back; the page itself is group D's (`2026-11-23-mobile-station-d-session.md`) |
| Nothing opens from a screen edge (Android gesture nav = back). Back closes one level at a time through history entries. | Task 2 (`useNav`, tab history), Task 3 (☰ and 範圍 as layers, opened only by a tap) |
| `station-ui/src/components/MobileAsk.test.tsx`: a 4-question ask sends all four answers in one POST `/answer` | struck — group B's (`2026-11-23-mobile-station-b-ask.md`) |
| `tests/phone-say-attach.test.js`: `say()` on a session the phone has not attached returns `ok: true` and attaches it | struck — group A's (`2026-11-23-mobile-station-a-backend.md`) |
| `tests/mobile-ask.test.js`: a mobile.json row whose session is held at an ask carries `ask.questions` | struck — group A's (`2026-11-23-mobile-station-a-backend.md`) |
| the user opens the built /m on their phone and approves the screens | struck — the land gate, after groups C and D |
| Gate report: `plain` block first; headings fold into an outline when the report is over 900 characters | struck — group B's (`2026-11-23-mobile-station-b-ask.md`) |
| A markdown table wider than the phone becomes two-line rows with no field dropped | struck — group B's |
| A long stem: the asking sentence becomes the heading, the rest clamps to 3 lines. | struck — group B's |
| Option descriptions clamp to 2 lines and expand when picked. | struck — group B's |
| 2–4 questions in one call: a numbered answered/unanswered strip, one question per page | struck — group B's; the inbox sends such an ask to the session page (Task 1) |
| multiSelect shows checkboxes; 其他 opens a text box. | struck — group B's; the inbox sends a multiSelect ask to the session page (Task 1) |
| The answer strip and the send button stay pinned in the thumb zone however long the report is. | struck — group B's |
| `/phone/say` without attach: sending a reply attaches the session first (`lib/phone.js:68` refuses with 409 today). | struck — group A's |
| A paired phone can turn on answering from the phone: `gate.station` joins `remote.PHONE_KEYS` | struck — group A's backend; Task 3's 從手機答 page is the phone side |
| A free-text 其他 answer needs no new endpoint: `/answer` already takes any non-empty string per question | struck — nothing to build here; groups B and D send it |
| `/station/mobile.json` rows carry the waiting ask, `ask: { questions, plain } \| null` | struck — group A's; Task 1 reads it |
| Peers: every write goes through `/station/peer/<machine>/…` (the `lib/peers.js:173` allow-list already holds | Task 1 (the inbox's `/answer` for another computer's row) |
