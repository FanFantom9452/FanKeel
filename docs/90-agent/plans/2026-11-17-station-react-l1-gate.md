---
status: design-intent
last_verified: 2026-11-17
---

# L1 gate — 關卡整頁（F11 的回答半）Implementation Plan

**Goal:** 在 React 的 `#/s/<id>/gate` 畫關卡整頁：左欄頁首、白板（L2 的 `Board`）與這一站的報告，右欄 sticky 的回答卡取代舊頁的「回到決定」，有自己的答案欄與麥克風，送出後白板唯讀並可復原。
**Architecture:** 一個頁元件 `GatePage(props: PageProps)`，由 `route.parts[0]` 找 session，`GateScreen` 持有選項、自由答案、白板改動與送出階段；送出走 `station-ui/src/lib/answer.js` 的 `sendHeld`（先扣 `HOLD_MS`，再 `POST /answer`），扣住與送出後把 `readOnly` 傳給 `Board`。報告與背景工作讀既有的 `/station/detail/<id>.js`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vite 8.3.8、vitest 5.1.0（jsdom 31.0.0）、@testing-library/react 16.3.3、lucide-react 1.72.0；不加套件。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`）。
- `station-ui/package.json` 的 devDependencies 全部釘死版本：`react` `19.3.1`、`react-dom` `19.3.1`、`typescript` `7.0.2`、`vite` `8.3.8`、`vitest` `5.1.0`、`jsdom` `31.0.0`、`@testing-library/react` `16.3.3`、`lucide-react` `1.72.0`、`radix-ui` `1.8.1`。不新增任何套件（`CONTRIBUTING.md` 的 Maintenance：no new dependency）。
- vitest 只收 `src/**/*.test.tsx`，`environment: 'jsdom'`，`setupFiles: ['./src/vitest-setup.ts']`（`station-ui/vite.config.ts`）；測試檔必須是 `.test.tsx`。
- `station-ui/tsconfig.json`：`strict: true`、`allowJs: true`、`checkJs: false`、`paths: { "@/*": ["./src/*"] }`；`npm run check` 是 `tsc --noEmit`，包含測試檔。
- 自己的測試：`cd station-ui && npx vitest run src/components/GatePage.test.tsx`；完成時 `cd station-ui && npm run check` 與 `cd station-ui && npm test` 都要綠。
- 不重建 `assets/station-v2/`（只有 W 組重建）；`assets/station/`、`lib/`、`scripts/` 只讀不改（索引「舊頁原始碼」列：X 組在 W 之後才動）。
- 畫面文字一律繁體中文，照 `.fankeel/build/2026-11-17-station-v2/mockup-F11.html` 的字。
- `POST /answer` 的欄位是 `nonce`、`root`、`id`、`answers`（JSON），成功是 `201`（`station-ui/src/lib/answer.js:26-33,88`）；扣住時間是 `HOLD_MS = 5000`（`answer.js:6`）。送出只經 `sendHeld`，被拒的說法只用它帶來的 `refusalOf` 結果。
- 間距只用 4/8/16/24/32（mockup 的 `f11.css` 第 1 行 "Gaps 4/8/16/24/32/48"）；卡片裡的內層不帶圓角（`mockup-review.md` universal 1）。
- 錄音中的麥克風用 `--sd-ok` 加外框與「錄音中，按一下停止」，不用 `--destructive`（`mockup-review.md` F11 polish 與 universal 2）；`--sd-ok` 由 A 組定義在 `station-ui/src/index.css`。
- 每個 station-ui 原始檔第一行是 `// station-ui/src/<path> — <中文說明>`（現有 `GateDrawer.tsx:1`、`answer.js:1` 的寫法）。
- commit 照 git log 的前綴寫法（`feat(station-ui): …`）；升版在 land，不在這組的任務裡（索引第 19 行）。

## Risks

- `Board` 的 `BoardChange.kind` 值由 L2 決定（索引 `Board.tsx` 列）；這裡把 `kind === 'mark'` 當成「標記給 AI」 — Task 1 — 先讀 `station-ui/src/components/Board.tsx` 匯出的型別與 L2 plan 的 Interfaces，標記的 kind 若不叫 `mark`，改 `MARK_KIND` 一個常數。
- `parseRoute('#/s/<id>/gate')` 要回 `{ page: 'gate', parts: [id] }`（索引 `route.ts` 列） — Task 1 — 先讀 `station-ui/src/lib/route.ts` 確認 `parts[0]` 是 id。
- lucide-react 1.72 的圖示名：`CircleCheck`、`CirclePause`、`ArrowLeft`、`Mic` — Task 1 — 先在 `station-ui/node_modules/lucide-react` 的型別檔找這四個名字；沒有就用舊名 `CheckCircle2`、`PauseCircle`。
- mockup 寫「8 秒內可以復原」，但 `HOLD_MS` 是 5000 — Task 1 — 照 `HOLD_MS / 1000` 算秒數，不另訂 8 秒。
- `station-ui/src/lib/model.js` 歸 A 組；這裡只用它現有的 `gateOf`、`isWaiting` 與 `Session`、`Question` 型別 — Task 1 — 先確認 A 改過之後這幾個名字還在。
- `/station/detail/<id>.js` 是兩行腳本（`window.STATION_DETAIL = window.STATION_DETAIL || {};` 再 `window.STATION_DETAIL["<id>"] = {…};`，`lib/station.js:1280-1281`），`fetch.ts` 的 `getScript` 讀不了這種形狀 — Task 2 — 自己寫 `detailFrom` 讀那一行，不經 `getScript`。
- mockup 右欄的「撤回」每一筆改動要叫 `Board` 回退，但 `Board` 的介面只有 `src`、`readOnly`、`onChange` — Task 1 — 右欄的改動清單只列不撤，說明文字指向白板上的「復原」。

## Task 1: 關卡整頁與回答卡（選項、自己的答案、麥克風、扣住送出、唯讀與復原）

**Flows:** F11

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — 新檔：`GatePage`、`GateScreen`、回答卡、頁首、改動清單、`markLine`、`answersOf`、`shortOf`、`useMic`
- Modify: `station-ui/src/components/GatePage.css` — 新檔：兩欄版面、sticky 右欄、選項、答案欄、麥克風、送出列
- Test: `station-ui/src/components/GatePage.test.tsx`
- Read: `station-ui/src/components/Board.tsx` — `Board`、`BoardChange`（L2，經共用介面）
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`parseRoute`、`hrefOf`（A，經共用介面）
- Read: `station-ui/src/lib/answer.js` — `HOLD_MS`、`optionsOf`、`sendHeld`
- Read: `station-ui/src/lib/model.js` — `gateOf`、`isWaiting`、`Session`、`Question`
- Read: `station-ui/src/components/ui/button.tsx` — `Button`（`variant`、`asChild`）
- Read: `station-ui/src/components/GateDrawer.tsx` — 送出鈕文字與按鍵的既有寫法
- Read: `assets/station/gate-frame.js` — 舊頁的 `answersOf`、`markLine`、麥克風（`micToggle`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f11/r.js` — mockup 的 `R.gate`、`R.sent`、`R.attach`、`R.changes` 文字
- Read: `.fankeel/build/task-20261116T163417/scratch/f11/f11.css` — mockup 的 `gp-*` 樣式
- Read: `station-ui/node_modules/lucide-react/dist/lucide-react.d.ts` — 確認圖示名存在（station-ui 在 e9a7cd3e7 沒有 node_modules，先 `npm ci`）

**Interfaces:**
- Consumes: `PageProps`、`parseRoute(hash: string): Route`、`hrefOf(page: PageKey, ...parts: string[]): string`（`station-ui/src/lib/route.ts`）；`Board(props: { src: string; readOnly: boolean; onChange(changes: BoardChange[]): void }): JSX.Element`、`BoardChange = { node: string; kind: string; text: string }`（`station-ui/src/components/Board.tsx`）；`HOLD_MS`、`optionsOf(question)`、`sendHeld({ gate, answers, short, nonce }, deps)`（`answer.js`）；`gateOf(sessions, id, now): Gate | null`、`isWaiting(s): boolean`（`model.js`）
- Produces: `export function GatePage(props: PageProps): JSX.Element`（索引「頁元件」列，W 組 import）；`export function markLine(text: string, marks: BoardChange[]): string`；`export function answersOf(qs: Question[], picks: Record<number, string[]>, free: string): Record<string, string> | null`；`export function shortOf(qs: Question[], picks: Record<number, string[]>): string`；`GateScreen` 內的 `s`、`now`、`board`、`changes`、`phase` 與 `const mic = useMic(free, setFree);` 那一行，供 Task 2 接上

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

Steps:

1. Write the failing test. 在 `station-ui/src/components/GatePage.test.tsx` 寫下整個檔：

```tsx
// station-ui/src/components/GatePage.test.tsx — F11 關卡整頁：Board 換成假的，只看 GatePage 給它的 props 與它回報的改動；
// fetch 與計時器都是假的，扣住的 HOLD_MS 一步一步推。
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLD_MS } from '@/lib/answer.js';
import type { Session } from '@/lib/model.js';
import { parseRoute } from '@/lib/route';
import { GatePage, answersOf, markLine } from './GatePage';

vi.mock('@/components/Board', () => ({
  Board: (p: { src: string; readOnly: boolean; onChange(c: { node: string; kind: string; text: string }[]): void }) => (
    <div data-block="board-pane" data-src={p.src} data-readonly={String(p.readOnly)}>
      <button type="button" onClick={() => p.onChange([{ node: 'pane', kind: 'mark', text: 'Pane 概覽' }, { node: 'v2_gate', kind: 'rename', text: '「關卡」→「關卡整頁」' }])}>假改動</button>
    </div>
  ),
}));

const NOW = Date.parse('2026-11-17T02:00:00Z');
const ID = '1f5af144-0c0f-4025-9cec-3eaa2275ed4f';
const Q = 'Design -> Plan | fankeel : TODO 全表盤點，照這份設計進 plan？';
const OPTS = [
  { label: '再改設計', description: '留在 design，說哪一塊要改' },
  { label: 'Go to Plan (Recommended)', description: '照 design.md 拆任務' },
  { label: '收工', description: '停在這裡' },
];
const SESSION: Session & { boards: { name: string }[] } = {
  id: ID, root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: 'TODO 全表盤點', state: 'live', stage: 'design',
  gateAt: NOW - 4 * 60e3, pending: { questions: [{ question: Q, header: 'Design -> Plan', options: OPTS }] }, boards: [{ name: 'station-v2' }],
};
const LOAD = { loading: false, hasData: true, error: null, readAt: NOW };

let reply = { status: 201, text: '' };
let other = { status: 404, text: 'not found' };
const fetchMock = vi.fn(async (url: string, _opts?: RequestInit) => {
  const r = url === '/answer' ? reply : other;
  return { status: r.status, ok: r.status < 300, text: async () => r.text };
});
const answerCalls = () => fetchMock.mock.calls.filter((c) => c[0] === '/answer');
const bodyOf = () => new URLSearchParams(String(answerCalls()[0][1]!.body));

class FakeRec {
  static last: FakeRec | null = null;
  lang = ''; interimResults = false; continuous = false;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  constructor() { FakeRec.last = this; }
}

const page = (o: { session?: Partial<Session>; reload?: () => void; sessions?: Session[] } = {}) =>
  render(<GatePage data={{ sessions: o.sessions ?? [{ ...SESSION, ...o.session }], nonce: 'n1' }} load={LOAD} now={NOW}
    route={parseRoute('#/s/' + ID + '/gate')} go={() => {}} reload={o.reload ?? (() => {})} openGate={() => {}} />);
const card = () => document.querySelector('[data-block="gate-card"]') as HTMLElement;
const board = () => document.querySelector('[data-block="board-pane"]') as HTMLElement;
const sendBtn = () => card().querySelector('[data-action="answer"]') as HTMLButtonElement | null;
const freeBox = () => screen.getByLabelText('或寫自己的答案') as HTMLTextAreaElement;
const hold = () => act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });

beforeEach(() => {
  vi.useFakeTimers();
  reply = { status: 201, text: '' };
  other = { status: 404, text: 'not found' };
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
});

describe('GatePage F11 回答', () => {
  it('lists the recommended option first and checked, and hands the board its src, editable while the gate waits', () => {
    page();
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map((r) => r.value)).toEqual(['Go to Plan (Recommended)', '再改設計', '收工']);
    expect(radios[0].checked).toBe(true);
    expect(sendBtn()!.textContent).toBe('送出「Go to Plan」');
    expect(board().getAttribute('data-src')).toBe('/station/board/' + ID + '/station-v2.json');
    expect(board().getAttribute('data-readonly')).toBe('false');
  });
  it('answer holds HOLD_MS with 復原 and a read-only board, then POSTs /answer and reloads', async () => {
    const reload = vi.fn();
    page({ reload });
    fireEvent.click(sendBtn()!);
    expect(card().textContent).toContain('已送出「Go to Plan」');
    expect(card().querySelector('[data-action="undo"]')).not.toBeNull();
    expect(board().getAttribute('data-readonly')).toBe('true');
    expect(answerCalls()).toHaveLength(0);
    await hold();
    expect(answerCalls()).toHaveLength(1);
    expect(bodyOf().get('nonce')).toBe('n1');
    expect(bodyOf().get('id')).toBe(ID);
    expect(JSON.parse(bodyOf().get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect(reload).toHaveBeenCalled();
    expect(card().querySelector('[data-action="undo"]')).toBeNull();
    expect(card().textContent).toContain('session 已收到答案');
    expect(board().getAttribute('data-readonly')).toBe('true');
  });
  it('復原 inside the hold counts down, sends nothing and gives the form and the board back', async () => {
    page();
    fireEvent.click(sendBtn()!);
    expect(card().textContent).toContain(HOLD_MS / 1000 + ' 秒內可以復原');
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(card().textContent).toContain(HOLD_MS / 1000 - 1 + ' 秒內可以復原');
    fireEvent.click(card().querySelector('[data-action="undo"]')!);
    await hold();
    expect(answerCalls()).toHaveLength(0);
    expect(sendBtn()).not.toBeNull();
    expect(board().getAttribute('data-readonly')).toBe('false');
  });
  it('board marks write the 標記 line, the attach line counts every change, and the answer carries the line', async () => {
    page();
    expect(card().textContent).toContain('白板沒有改動，只送出答案');
    fireEvent.click(screen.getByRole('button', { name: '假改動' }));
    expect(freeBox().value).toBe('標記：pane「Pane 概覽」');
    expect(card().textContent).toContain('連同 2 個白板改動一起送出');
    expect(document.querySelector('[data-block="board-changes"]')!.textContent).toContain('v2_gate');
    fireEvent.click(sendBtn()!);
    await hold();
    expect(JSON.parse(bodyOf().get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)\n標記：pane「Pane 概覽」' });
  });
  it('a refusal puts the form back with why and next, and the board editable again', async () => {
    reply = { status: 409, text: 'not waiting' };
    page();
    fireEvent.click(sendBtn()!);
    await hold();
    expect(card().querySelector('[role="alert"]')!.textContent).toContain('這個關卡已經不在等了');
    expect(sendBtn()).not.toBeNull();
    expect(board().getAttribute('data-readonly')).toBe('false');
  });
  it('a multiSelect question starts unpicked, and free text alone answers it', () => {
    page({ session: { pending: { questions: [{ question: Q, options: OPTS, multiSelect: true }] } } });
    expect(sendBtn()!.disabled).toBe(true);
    expect(sendBtn()!.textContent).toBe('每一題選一個答案才能送出');
    fireEvent.change(freeBox(), { target: { value: '先看 Pane' } });
    expect(sendBtn()!.disabled).toBe(false);
    expect(sendBtn()!.textContent).toBe('送出「自己的答案」');
  });
  it('a digit picks the single question and Ctrl+Enter sends', () => {
    page();
    const root = document.querySelector('[data-block="gate-page"]')!;
    fireEvent.keyDown(root, { key: '2' });
    expect(sendBtn()!.textContent).toBe('送出「再改設計」');
    fireEvent.keyDown(root, { key: 'Enter', ctrlKey: true });
    expect(card().textContent).toContain('已送出「再改設計」');
  });
  it('the mic fills the field, reads 錄音中，按一下停止 while on, and never sends', () => {
    Object.assign(window, { webkitSpeechRecognition: FakeRec });
    page();
    const mic = card().querySelector('[data-action="mic"]') as HTMLButtonElement;
    expect(mic.textContent).toBe('用講的');
    fireEvent.click(mic);
    expect(mic.getAttribute('aria-pressed')).toBe('true');
    expect(mic.textContent).toBe('錄音中，按一下停止');
    act(() => FakeRec.last!.onresult!({ results: [Object.assign([{ transcript: '先看 Pane' }], { isFinal: true })] }));
    expect(freeBox().value).toBe('先看 Pane');
    fireEvent.click(mic);
    expect(FakeRec.last!.stop).toHaveBeenCalled();
    expect(mic.getAttribute('aria-pressed')).toBe('false');
    expect(answerCalls()).toHaveLength(0);
  });
  it('a session not at a gate keeps the board read-only and offers no answer; an unlisted id says so', () => {
    const { unmount } = page({ session: { gateAt: null, pending: null } });
    expect(board().getAttribute('data-readonly')).toBe('true');
    expect(sendBtn()).toBeNull();
    expect(card().textContent).toContain('沒有停在關卡');
    unmount();
    page({ sessions: [] });
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('找不到這個 session');
  });
});

describe('markLine and answersOf', () => {
  it('markLine appends, replaces and removes the 標記 line, keeping typed lines', () => {
    const m = [{ node: 'a', kind: 'mark', text: 'A' }];
    expect(markLine('先看這裡', m)).toBe('先看這裡\n標記：a「A」');
    expect(markLine('先看這裡\n標記：old「x」', m)).toBe('先看這裡\n標記：a「A」');
    expect(markLine('先看這裡\n標記：a「A」', [])).toBe('先看這裡');
  });
  it('free text answers an unpicked question, and is added to question 1 when every question is picked', () => {
    const qs = [{ question: 'A', options: [] }, { question: 'B', options: [] }];
    expect(answersOf(qs, { 0: ['x'] }, '')).toBeNull();
    expect(answersOf(qs, { 0: ['x'] }, '我的話')).toEqual({ A: 'x', B: '我的話' });
    expect(answersOf(qs, { 0: ['x'], 1: ['y'] }, '附註')).toEqual({ A: 'x\n附註', B: 'y' });
    expect(answersOf(qs, { 0: ['x'] }, '標記：n「N」')).toBeNull();
  });
});
```

2. Run it and watch it fail.

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx
```

Expected: the import of GatePage from the same folder fails to resolve.

3. Write the minimal implementation. 在 `station-ui/src/components/GatePage.tsx` 寫下整個檔：

```tsx
// station-ui/src/components/GatePage.tsx — 關卡整頁 #/s/<id>/gate（design F11，mockup-F11.html）。左欄是頁首與白板
// （Board，L2），右欄 sticky 是回答卡，取代舊頁的「回到決定」：每題的選項、自己的答案、用講的、送出。送出照
// answer.js 的 sendHeld 先扣 HOLD_MS：扣住時白板唯讀、可以復原，時間到才 POST /answer；201 之後 reload()，
// 被拒就回到表單並寫出原因與下一步。
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ArrowLeft, CircleCheck, CirclePause, Mic } from 'lucide-react';
import { Board } from '@/components/Board';
import type { BoardChange } from '@/components/Board';
import { Button } from '@/components/ui/button';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { gateOf, isWaiting } from '@/lib/model.js';
import type { Question, Session } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './GatePage.css';

type GateSession = Session & { boards?: { name: string }[] };
type Picks = Record<number, string[]>;
type Phase = { kind: 'form' } | { kind: 'held'; short: string; cancel(): boolean } | { kind: 'sent'; short: string };

/** 白板改動裡「標記給 AI」的那一種（L2 的 BoardChange.kind）。 */
const MARK_KIND = 'mark';
const MARKED = /^標記：/;

/** 答案欄裡「標記：」那一行跟著白板的標記走：沒有標記就拿掉，有就換成最新的一行，放在最後。 */
export function markLine(text: string, marks: BoardChange[]): string {
  const lines = text.split('\n').filter((l) => !MARKED.test(l));
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (marks.length) lines.push('標記：' + marks.map((m) => m.node + '「' + m.text + '」').join('、'));
  return lines.join('\n');
}

/** 自己打的字，不算「標記：」那一行：只有標記不算回答了一題。 */
const typedOf = (free: string) => free.split('\n').filter((l) => !MARKED.test(l)).join('\n').trim();

/** 每一題到答案（gate-frame.js answersOf 的同一條）：有選的用選項，沒選的用自己的答案；都選了又有字，字附在第 1 題後面。 */
export function answersOf(qs: Question[], picks: Picks, free: string): Record<string, string> | null {
  if (!qs.length) return null;
  const text = free.trim();
  const out: Record<string, string> = {};
  let picked = 0;
  for (const [i, q] of qs.entries()) {
    const got = picks[i] ?? [];
    if (got.length) {
      out[q.question] = got.join(', ');
      picked += 1;
    } else if (typedOf(free)) out[q.question] = text;
    else return null;
  }
  if (text && picked === qs.length) out[qs[0].question] += '\n' + text;
  return out;
}

/** 送出鈕與已送出卡上的名字：一題一個選項是那個選項（去掉 Recommended），其餘照數量說。 */
export function shortOf(qs: Question[], picks: Picks): string {
  if (qs.length > 1) return qs.length + ' 個答案';
  const got = picks[0] ?? [];
  if (got.length === 1) return optionsOf(qs[0]).find((o) => o.label === got[0])?.short ?? got[0];
  return got.length ? got.length + ' 個選項' : '自己的答案';
}

type Rec = {
  lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
};
type RecCtor = new () => Rec;
const recognizer = (): RecCtor | null => {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** 用講的：只把聽到的字填進答案欄，不送出；再按一次停止（gate-frame.js micToggle 的同一套）。 */
function useMic(free: string, setFree: (t: string) => void) {
  const rec = useRef<Rec | null>(null);
  const [on, setOn] = useState(false);
  const [say, setSay] = useState('');
  useEffect(() => () => rec.current?.stop(), []);
  const Ctor = recognizer();
  const toggle = () => {
    if (rec.current) return rec.current.stop();
    if (!Ctor) return;
    const r = new Ctor();
    const base = free ? free.replace(/\s*$/, ' ') : '';
    let failed = false;
    Object.assign(r, { lang: 'zh-TW', interimResults: true, continuous: true });
    r.onresult = (e) => setFree(base + Array.from(e.results, (x) => x[0].transcript).join(''));
    r.onerror = (e) => {
      failed = true;
      setSay(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? '沒有麥克風權限：到瀏覽器設定允許' : '沒聽清楚：再按一次麥克風');
    };
    r.onend = () => {
      rec.current = null;
      setOn(false);
      if (!failed) setSay('聽好了：可以改字，按送出才會送');
    };
    rec.current = r;
    setOn(true);
    setSay('');
    r.start();
  };
  return { ok: Ctor !== null, on, say, toggle };
}

export function GatePage({ data, load, now, route, reload }: PageProps) {
  const id = route.parts[0] ?? '';
  const s = data?.sessions.find((x) => x.id === id) as GateSession | undefined;
  // hook 收下答案後 gateAt 會清掉；key 留在最後一個 gateAt 上，已送出的卡才不會被重畫掉。
  const last = useRef({ id: '', at: '' });
  if (s && s.gateAt) last.current = { id: s.id, at: String(s.gateAt) };
  if (s) return <GateScreen key={s.id + '@' + (last.current.id === s.id ? last.current.at : '')} s={s} now={now} nonce={data?.nonce} reload={reload} />;
  if (!data && load.loading) {
    return (
      <div data-block="gate-page" data-state="loading" aria-busy="true" className="gp-page">
        <div className="h-40 rounded-lg bg-muted motion-safe:animate-pulse" />
        <span className="sr-only">讀取中</span>
      </div>
    );
  }
  if (!data && load.error) {
    return (
      <div data-block="gate-page" data-state="error" role="alert" className="gp-page">
        <p className="font-medium">{load.error.why}</p>
        <p className="text-sm text-muted-foreground">{load.error.next}</p>
      </div>
    );
  }
  return (
    <div data-block="gate-page" data-state="empty" className="gp-page">
      <h1 className="text-xl font-semibold">找不到這個 session</h1>
      <p className="text-sm text-muted-foreground">
        registry 裡沒有 {id.slice(0, 8)}；可能已經清掉了。回 <a className="text-primary underline-offset-4 hover:underline" href={hrefOf('sessions')}>Sessions</a> 找最近的。
      </p>
    </div>
  );
}

function GateScreen({ s, now, nonce, reload }: { s: GateSession; now: number; nonce?: string; reload(): void }) {
  const gate = gateOf([s], s.id, now);
  const qs = gate ? gate.questions : [];
  const waiting = isWaiting(s);
  const [picks, setPicks] = useState<Picks>(() => Object.fromEntries(qs.map((q, i) => [i, q.multiSelect ? [] : optionsOf(q).slice(0, 1).map((o) => o.label)])));
  const [free, setFree] = useState('');
  const [changes, setChanges] = useState<BoardChange[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: 'form' });
  const [refusal, setRefusal] = useState<{ why: string; next: string } | null>(null);
  const [left, setLeft] = useState(HOLD_MS / 1000);
  const mic = useMic(free, setFree);

  useEffect(() => setFree((f) => markLine(f, changes.filter((c) => c.kind === MARK_KIND))), [changes]);
  useEffect(() => {
    if (phase.kind !== 'held') return;
    setLeft(HOLD_MS / 1000);
    document.getElementById('gate-h')?.focus();
    const t = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const answers = answersOf(qs, picks, free);
  const short = shortOf(qs, picks);
  const send = () => {
    if (!gate || !answers || phase.kind !== 'form') return;
    setRefusal(null);
    sendHeld({ gate, answers, short, nonce }, {
      fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
      setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
      clearTimeout: (t: number) => window.clearTimeout(t),
      notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') setPhase({ kind: 'held', short, cancel: () => Boolean(p.cancel && p.cancel()) });
        else if (kind === 'sent') {
          setPhase({ kind: 'sent', short });
          reload();
        } else {
          setPhase({ kind: 'form' });
          setRefusal({ why: p.why ?? '沒有送出', next: p.next ?? '' });
        }
      },
    });
  };
  const undo = () => {
    if (phase.kind === 'held' && phase.cancel()) setPhase({ kind: 'form' });
  };
  const pick = (qi: number, label: string, multi: boolean, on: boolean) =>
    setPicks((p) => ({ ...p, [qi]: !multi ? [label] : on ? [...(p[qi] ?? []), label] : (p[qi] ?? []).filter((l) => l !== label) }));
  const single = qs.length === 1 && !qs[0].multiSelect ? optionsOf(qs[0]) : [];
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      return send();
    }
    if (e.ctrlKey || e.metaKey || e.altKey || !single.length || phase.kind !== 'form') return;
    if ((e.target as HTMLElement).closest('textarea, select, input:not([type=radio]):not([type=checkbox]), [data-block="board"]')) return;
    const o = /^[1-9]$/.test(e.key) ? single[Number(e.key) - 1] : undefined;
    if (o) {
      e.preventDefault();
      pick(0, o.label, false, true);
    }
  };

  const board = s.boards?.[0]?.name;
  const readOnly = !waiting || phase.kind !== 'form';
  const form = gate && (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="gp-badge"><CirclePause aria-hidden="true" className="size-4" />等你回答</span>
          {gate.route && <span className="font-medium">{gate.route}</span>}
          {gate.waited && <span className="text-muted-foreground">{gate.waited}</span>}
        </div>
        <h2 id="gate-h" dir="auto" className="text-lg font-semibold">{qs.length === 1 ? qs[0].question : qs.length + ' 個問題，每題都要答'}</h2>
      </header>
      {refusal && (
        <div role="alert" data-state="error" className="gp-refused">
          <p className="font-medium">{refusal.why}</p>
          <p className="text-muted-foreground">{refusal.next}</p>
        </div>
      )}
      {qs.map((q, qi) => (
        <fieldset key={q.question} className="flex flex-col gap-2">
          <legend dir="auto" className={qs.length === 1 ? 'sr-only' : 'mb-2 font-medium'}>
            {qs.length === 1 ? '選一個答案' : q.question}
            {q.multiSelect && <span className="gp-many">可以選幾個</span>}
          </legend>
          {optionsOf(q).map((o) => (
            <label key={o.label} className="gp-opt">
              <input type={q.multiSelect ? 'checkbox' : 'radio'} name={'q' + qi} value={o.label} checked={(picks[qi] ?? []).includes(o.label)}
                onChange={(e) => pick(qi, o.label, Boolean(q.multiSelect), e.target.checked)} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span dir="auto" className="font-medium">{o.label}</span>
                {o.description && <span dir="auto" className="text-sm text-muted-foreground">{o.description}</span>}
              </span>
              {single.length > 0 && <kbd className="gp-kbd">{o.n}</kbd>}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="flex flex-col gap-2">
        <label htmlFor="gq-free" className="text-sm font-medium">或寫自己的答案</label>
        <textarea id="gq-free" rows={3} dir="auto" aria-describedby="gq-free-h" className="gp-free-t" value={free} onChange={(e) => setFree(e.target.value)} />
        <div className="flex items-start gap-4">
          <p id="gq-free-h" className="gp-help flex-1">沒選選項時這段就是答案；選了選項，這段附在它後面。標記節點時「標記：」那一行會自己更新。</p>
          {mic.ok && (
            <Button type="button" variant="outline" data-action="mic" aria-pressed={mic.on} className="gp-mic" onClick={mic.toggle}>
              <Mic aria-hidden="true" />
              <span>{mic.on ? '錄音中，按一下停止' : '用講的'}</span>
            </Button>
          )}
        </div>
        {mic.ok && <p role="status" className="gp-help">{mic.say}</p>}
      </div>
      <footer className="gp-foot">
        <p id="gq-attach" className="gp-attach">
          {changes.length ? <>連同 <b className="tabular-nums">{changes.length}</b> 個白板改動一起送出</> : '白板沒有改動，只送出答案'}
        </p>
        <span className="text-xs text-muted-foreground">{single.length ? '1–' + Math.min(9, single.length) + ' 選擇 · ' : ''}Ctrl/⌘+Enter 送出</span>
        <Button data-action="answer" aria-describedby="gq-attach" disabled={!answers} onClick={send} className="min-w-0 whitespace-normal">
          {!answers ? '每一題選一個答案才能送出' : qs.length === 1 ? '送出「' + short + '」' : '送出 ' + qs.length + ' 個答案'}
        </Button>
      </footer>
    </>
  );

  return (
    <div data-block="gate-page" className="gp-page" onKeyDown={onKey}>
      <div className="gp-grid">
        <div className="gp-work">
          <GateHead s={s} waiting={waiting} />
          {board ? (
            <Board src={'/station/board/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(board) + '.json'} readOnly={readOnly} onChange={setChanges} />
          ) : (
            <section data-block="board-pane" data-state="empty" className="gp-sec">
              <h2 className="text-lg font-semibold">白板</h2>
              <p className="gp-help">這個任務還沒有白板。session 在 build 目錄寫出 .board 檔之後，圖會畫在這裡；關卡停著時可以直接改，改動跟著答案送出。</p>
            </section>
          )}
        </div>
        <aside className="gp-rail" aria-label="回答關卡">
          <section data-block="gate-card" data-state={phase.kind !== 'form' ? 'sent' : gate ? undefined : waiting ? 'elsewhere' : 'idle'} aria-labelledby="gate-h" className="gp-card">
            {phase.kind !== 'form' ? <Sent phase={phase} task={s.task} changes={changes.length} left={left} onUndo={undo} /> : form || <NoAnswer waiting={waiting} id={s.id} />}
          </section>
          <ChangeList changes={changes} sent={phase.kind !== 'form'} />
        </aside>
      </div>
    </div>
  );
}

function GateHead({ s, waiting }: { s: GateSession; waiting: boolean }) {
  const task = s.task || '（未命名）';
  const crumb = 'hover:underline';
  return (
    <section data-block="gate-head" aria-labelledby="gp-title" className="flex flex-col gap-4">
      <nav aria-label="位置" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <a href={hrefOf('sessions')} className={crumb}>Sessions</a><span aria-hidden="true">›</span>
        <a href={hrefOf('live')} className={crumb}>進行中</a><span aria-hidden="true">›</span>
        <a href={hrefOf('session', s.id)} dir="auto" className={crumb}>{task}</a><span aria-hidden="true">›</span>
        <span aria-current="page">關卡</span>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 id="gp-title" dir="auto" className="text-xl font-semibold">{task}</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {s.project && <span dir="auto" className="bg-muted px-2">{s.project}</span>}
            <code className="font-mono text-xs">{s.id.slice(0, 8)}</code>
            {s.stage && <span>{s.stage + (s.step && s.steps ? ' ' + s.step + '/' + s.steps : '') + (waiting ? ' · 停在關卡' : '')}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline"><a href={hrefOf('session', s.id)}><ArrowLeft aria-hidden="true" />回 session 詳情</a></Button>
          <Button asChild variant="ghost"><a href={hrefOf('session', s.id, 'talk')}>看對話</a></Button>
        </div>
      </div>
    </section>
  );
}

function Sent({ phase, task, changes, left, onUndo }: { phase: Phase; task?: string | null; changes: number; left: number; onUndo(): void }) {
  return (
    <>
      <header className="flex flex-col gap-2">
        <span className="gp-badge gp-badge-ok"><CircleCheck aria-hidden="true" className="size-4" />已送出</span>
        <h2 id="gate-h" tabIndex={-1} dir="auto" className="text-lg font-semibold">已送出「{phase.kind === 'form' ? '' : phase.short}」</h2>
      </header>
      <div role="status" className="flex flex-col gap-4 text-sm">
        <p dir="auto">給 {task || '這個 session'}{changes ? '，連同 ' + changes + ' 個白板改動' : ''}。session 收到後會接著跑，白板回到唯讀。</p>
        {phase.kind === 'held' ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-muted-foreground tabular-nums">{left} 秒內可以復原</span>
            <Button variant="outline" data-action="undo" onClick={onUndo}>復原送出</Button>
          </div>
        ) : (
          <p className="text-muted-foreground">session 已收到答案，正接著跑。</p>
        )}
      </div>
    </>
  );
}

function NoAnswer({ waiting, id }: { waiting: boolean; id: string }) {
  if (waiting) {
    return (
      <>
        <span className="gp-badge"><CirclePause aria-hidden="true" className="size-4" />等你回答</span>
        <h2 id="gate-h" className="text-lg font-semibold">這個關卡在 Claude Desktop 回答</h2>
        <p className="gp-help">hook 沒把題目交給 station，這頁只讓你看清楚要核准什麼。白板照樣能改，改動會在你回答時附上。</p>
      </>
    );
  }
  return (
    <>
      <h2 id="gate-h" className="text-lg font-semibold">這個 session 現在沒有停在關卡</h2>
      <p className="gp-help">白板是唯讀的。回 <a className="text-primary underline-offset-4 hover:underline" href={hrefOf('session', id)}>session 詳情</a> 看它在做什麼。</p>
    </>
  );
}

function ChangeList({ changes, sent }: { changes: BoardChange[]; sent: boolean }) {
  return (
    <section data-block="board-changes" aria-labelledby="ch-h" className="gp-sec">
      <h2 id="ch-h" className="text-base font-semibold">
        {sent ? '已隨答案送出的白板改動' : '隨答案附上的白板改動'} <span className="text-muted-foreground tabular-nums">{changes.length}</span>
      </h2>
      {changes.length ? (
        <ol className="gp-ch-list">
          {changes.map((c, i) => (
            <li key={i} className="gp-ch" data-kind={c.kind}>
              <span className="gp-ch-kind">{c.kind === MARK_KIND ? '標記' : '改動'}</span>
              <span dir="auto" className="gp-ch-text">{c.node}：{c.text}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="gp-help">還沒改這張白板。用白板的工具改圖或標記節點，改動會列在這裡，送出答案時一併附上；要撤回用白板上的「復原」。</p>
      )}
    </section>
  );
}
```

4. 在 `station-ui/src/components/GatePage.css` 寫下整個檔：

```css
/* station-ui/src/components/GatePage.css — 關卡整頁的版面（mockup-F11.html 的 gp-*）；白板自己的樣式在 Board.css（L2）。
   間距只用 4/8/16/24/32；卡片裡的內層不帶圓角。 */
.gp-page { display: flex; flex-direction: column; gap: 32px; max-inline-size: 96rem; }
.gp-grid { display: grid; grid-template-columns: minmax(0, 1fr) 24rem; gap: 32px; align-items: start; }
.gp-work { display: flex; flex-direction: column; gap: 32px; min-inline-size: 0; }
.gp-rail { position: sticky; inset-block-start: 24px; max-block-size: calc(100dvh - 48px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scroll-padding-block-end: 96px; display: flex; flex-direction: column; gap: 32px; min-inline-size: 0; padding-block-end: 8px; }
@media (max-width: 1099px) {
  .gp-grid { grid-template-columns: minmax(0, 1fr); }
  .gp-rail { position: static; max-block-size: none; overflow: visible; }
}
.gp-card { display: flex; flex-direction: column; gap: 24px; padding: 24px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); }
.gp-sec { display: flex; flex-direction: column; gap: 8px; }
.gp-badge { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; padding-inline: 8px; font-size: 12px; line-height: 24px; background: var(--muted); color: var(--foreground); }
.gp-badge-ok { background: transparent; color: var(--sd-ok); box-shadow: inset 0 0 0 1px currentColor; }
.gp-opt { display: flex; align-items: flex-start; gap: 16px; min-block-size: 44px; padding: 16px; border: 1px solid var(--border); cursor: pointer; transition: background-color 150ms ease-out; }
.gp-opt:hover { background: var(--accent); }
.gp-opt:active { background: color-mix(in oklch, var(--accent) 70%, transparent); }
.gp-opt:has(input:checked) { border-color: var(--primary); }
.gp-opt:has(input:disabled) { cursor: not-allowed; opacity: 0.5; }
.gp-opt input { margin-block-start: 4px; }
.gp-kbd { flex-shrink: 0; padding-inline: 4px; border: 1px solid var(--border); font-family: var(--font-mono); font-size: 12px; color: var(--muted-foreground); }
.gp-many { margin-inline-start: 8px; font-size: 12px; font-weight: 400; color: var(--muted-foreground); }
.gp-free-t { box-sizing: border-box; inline-size: 100%; min-block-size: 88px; max-block-size: 240px; field-sizing: content; padding: 8px; border: 1px solid var(--border); background: var(--background); color: var(--foreground); font: inherit; font-size: 14px; line-height: 1.7; resize: vertical; }
.gp-free-t:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.gp-help { margin: 0; font-size: 12px; line-height: 1.6; color: var(--muted-foreground); max-inline-size: 65ch; }
.gp-mic[aria-pressed="true"] { color: var(--sd-ok); box-shadow: inset 0 0 0 1px currentColor; font-weight: 600; }
.gp-foot { position: sticky; inset-block-end: 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px 16px; padding-block-start: 16px; background: var(--card); box-shadow: 0 -8px 16px -12px color-mix(in oklch, var(--foreground) 18%, transparent); }
.gp-attach { margin: 0; flex-basis: 100%; font-size: 13px; line-height: 1.6; }
.gp-attach b { font-weight: 600; }
.gp-refused { display: flex; flex-direction: column; gap: 4px; padding: 16px; border: 1px solid color-mix(in oklch, var(--destructive) 40%, transparent); font-size: 14px; }
.gp-ch-list { margin: 0; padding: 0; list-style: none; border-block-start: 1px solid var(--border); }
.gp-ch { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 8px; padding-block: 8px; border-block-end: 1px solid var(--border); font-size: 13px; line-height: 1.6; }
.gp-ch-kind { padding-inline: 4px; font-size: 12px; line-height: 20px; white-space: nowrap; color: var(--muted-foreground); box-shadow: inset 0 0 0 1px var(--border); }
.gp-ch[data-kind="mark"] .gp-ch-kind { color: var(--foreground); background: var(--muted); box-shadow: none; }
.gp-ch-text { min-inline-size: 0; overflow-wrap: anywhere; }
```

5. Run it and watch it pass, then the type check.

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx
cd station-ui && npm run check
```

6. Commit: `feat(station-ui): GatePage answer rail for F11`.

## Task 2: 這一站的報告與背景工作

**Flows:** F11

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — 加 `GateDetail`、`detailFrom`、`useDetail`、`GateReport`、`GateShells`，接進 `GateScreen` 的左欄與右欄
- Modify: `station-ui/src/components/GatePage.css` — 加報告與背景工作的樣式
- Test: `station-ui/src/components/GatePage.test.tsx`
- Read: `lib/station.js` — `serializeDetail`（`:1274-1282`）寫的兩行腳本與 `gate`、`shells` 欄位
- Read: `assets/station/gate-frame.js` — 舊頁怎麼把報告放在回答旁邊
- Read: `.fankeel/build/task-20261116T163417/scratch/f11/gen-f11.js` — mockup 的 `gate-report`、`gate-shells` 與它們的空、載入、錯誤狀態文字
- Read: `station-ui/src/lib/route.ts` — `hrefOf`

報告的欄位照 lib/gatereport.js 的 `read` 回的 `{ stage, path, text, gate: { plain, next }, error }`（該檔第 497 行；`error === 'none'` 是還沒寫 handoff），四個白話欄位與說法照舊頁 gate-tab.js 的 `gatePlain`（done 做了什麼、result 結果、decide 要你決定、risk 沒驗過或風險）；背景工作的欄位照舊頁 nav.js 的 `shellsHtml`（`id`、`state`、`code`、`command`、`label`、`startedAt`）。下面的程式已經把這些形狀寫進型別，不必再開那三個檔。

**Interfaces:**
- Consumes: Task 1 的 `GateScreen`（`s: GateSession`、`now: number`）與它 JSX 裡的白板那段 `{board ? (<Board … />) : (<section data-block="board-pane" …>)}`、右欄的 `<ChangeList changes={changes} sent={phase.kind !== 'form'} />`；Task 1 測試檔的 `other`、`page`、`sendBtn`、`fetchMock`、`ID`
- Produces: `export type GateDetail = { gate?: GateReportData | null; shells?: ShellRow[] }`；`export function detailFrom(text: string, id: string): GateDetail | null`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

Steps:

1. Write the failing test. 在 `station-ui/src/components/GatePage.test.tsx` 把 `import { GatePage, answersOf, markLine } from './GatePage';` 改成 `import { GatePage, answersOf, detailFrom, markLine } from './GatePage';`，並在檔尾加上：

```tsx
const DETAIL = (body: unknown) => 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL[' + JSON.stringify(ID) + '] = ' + JSON.stringify(body) + ';\n';
const REPORT = {
  gate: { stage: 'design', path: '.fankeel/build/task-1/design.md', text: '做法一句話：搬到 React\n規模：換殼', gate: { plain: { done: '畫了 12 頁 mockup', decide: '照這份設計進 plan' }, next: 'plan 拆 24 組' } },
  shells: [{ id: 'bee6xlceo', state: 'done', code: 0, command: 'await: survey stage agent', startedAt: '2026-11-17T01:00:00Z' }],
};
const flush = () => act(async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); });
const report = () => document.querySelector('[data-block="gate-report"]') as HTMLElement;
const shells = () => document.querySelector('[data-block="gate-shells"]') as HTMLElement;

describe('GatePage 報告與背景工作', () => {
  it("detailFrom reads this id's line of the two-line script", () => {
    expect(detailFrom(DETAIL(REPORT), ID)).toEqual(REPORT);
    expect(detailFrom(DETAIL(REPORT), 'other')).toBeNull();
    expect(detailFrom('window.STATION = {};', ID)).toBeNull();
  });
  it('draws the stage report, its plain rows, the full-text fold and the shells', async () => {
    other = { status: 200, text: DETAIL(REPORT) };
    page();
    await flush();
    for (const t of ['design 報告', '要你決定', '照這份設計進 plan', 'plan 拆 24 組', '報告全文 2 行']) expect(report().textContent).toContain(t);
    expect(shells().textContent).toContain('await: survey stage agent');
    expect(shells().textContent).toContain('exit 0');
  });
  it('a failed read says why, and 重新讀取報告 reads again', async () => {
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('error');
    expect(report().textContent).toContain('station 回了 404');
    other = { status: 200, text: DETAIL(REPORT) };
    fireEvent.click(report().querySelector('[data-action="retry"]')!);
    await flush();
    expect(fetchMock.mock.calls.filter((c) => c[0] === '/station/detail/' + ID + '.js')).toHaveLength(2);
    expect(report().textContent).toContain('design 報告');
  });
  it('no report and no shells are empty states, and the answer card still answers', async () => {
    other = { status: 200, text: DETAIL({ gate: null, shells: [] }) };
    page();
    await flush();
    expect(report().getAttribute('data-state')).toBe('empty');
    expect(shells().getAttribute('data-state')).toBe('empty');
    expect(sendBtn()).not.toBeNull();
  });
});
```

2. Run it and watch it fail.

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx
```

Expected: `detailFrom` is not exported, and there is no `gate-report` block.

3. Write the minimal implementation. 在 `station-ui/src/components/GatePage.tsx` 的 `shortOf` 之後加上：

```tsx
type ShellRow = { id: string; state: string; code?: number | null; command?: string; label?: string; startedAt?: string };
type GateReportData = { stage?: string; path?: string; text?: string; error?: string; gate?: { plain?: Record<string, unknown>; next?: string } | null };
export type GateDetail = { gate?: GateReportData | null; shells?: ShellRow[] };
type DetailRead = { detail: GateDetail | null; failed: string | null; loading: boolean };
type DetailGot = DetailRead & { retry(): void };

/** /station/detail/<id>.js 的文字 → 這個 id 的那一份。lib/station.js serializeDetail 寫兩行，只讀指派這個 id 的第二行。 */
export function detailFrom(text: string, id: string): GateDetail | null {
  const head = 'window.STATION_DETAIL[' + JSON.stringify(id) + '] = ';
  const line = text.split('\n').find((l) => l.startsWith(head));
  if (!line) return null;
  try {
    const v = JSON.parse(line.slice(head.length).replace(/;\s*$/, ''));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as GateDetail) : null;
  } catch {
    return null;
  }
}

function useDetail(id: string): DetailGot {
  const [round, setRound] = useState(0);
  const [got, setGot] = useState<DetailRead>({ detail: null, failed: null, loading: true });
  useEffect(() => {
    let alive = true;
    setGot((g) => ({ ...g, loading: true }));
    void (async () => {
      let next: DetailRead;
      try {
        const r = await fetch('/station/detail/' + encodeURIComponent(id) + '.js', { cache: 'no-store' });
        const d = r.ok ? detailFrom(await r.text(), id) : null;
        next = d ? { detail: d, failed: null, loading: false }
          : { detail: null, loading: false, failed: r.ok ? 'station 回的不是 window.STATION_DETAIL 的格式' : 'station 回了 ' + r.status };
      } catch {
        next = { detail: null, failed: '連不上 station serve', loading: false };
      }
      if (alive) setGot(next);
    })();
    return () => {
      alive = false;
    };
  }, [id, round]);
  return { ...got, retry: () => setRound((n) => n + 1) };
}

const PLAIN = [['done', '做了什麼'], ['result', '結果'], ['decide', '要你決定'], ['risk', '沒驗過或風險']] as const;
const skeleton = (block: string, h: string) => (
  <section data-block={block} data-state="loading" aria-busy="true" className="gp-sec">
    <div className={h + ' rounded-lg bg-muted motion-safe:animate-pulse'} />
    <span className="sr-only">讀取中</span>
  </section>
);

function GateReport({ got }: { got: DetailGot }) {
  const g = got.detail?.gate;
  const title = <h2 id="rp-h" className="text-lg font-semibold">{(g?.stage || '這一站') + ' 報告'}</h2>;
  const retry = <Button variant="outline" data-action="retry" className="self-start" onClick={got.retry}>重新讀取報告</Button>;
  if (got.loading && !got.detail) return skeleton('gate-report', 'h-24');
  if (got.failed || (g && g.error && g.error !== 'none')) {
    return (
      <section data-block="gate-report" data-state="error" className="gp-report">
        {title}
        <div role="alert" className="gp-refused">
          <p className="font-medium">{got.failed ? '讀不到報告：' + got.failed : '讀不到 ' + g?.path + '：檔案在，但打不開。'}</p>
          <p className="text-muted-foreground">{got.failed ? '關卡照樣可以回答；確認 station serve 還在跑，再讀一次。' : '檢查檔案權限或有沒有被其他程式鎖住，再讀一次。'}</p>
        </div>
        {retry}
      </section>
    );
  }
  if (!g || g.error === 'none') {
    return (
      <section data-block="gate-report" data-state="empty" className="gp-report">
        {title}
        <p className="gp-help">這一站還沒寫報告。報告寫出之後，做法與檔案表會出現在這裡；關卡問題照樣可以回答。</p>
      </section>
    );
  }
  const plain = g.gate?.plain ?? {};
  const rows = PLAIN.filter(([k]) => typeof plain[k] === 'string' && plain[k]);
  return (
    <section data-block="gate-report" aria-labelledby="rp-h" className="gp-report">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        {title}
        {g.path && <code className="font-mono text-xs text-muted-foreground">{g.path}</code>}
      </header>
      {rows.length > 0 && (
        <dl className="gp-kv">
          {rows.map(([k, label]) => <div key={k}><dt>{label}</dt><dd dir="auto">{String(plain[k])}</dd></div>)}
        </dl>
      )}
      {g.gate?.next && <p className="text-sm"><span className="text-muted-foreground">報告寫的下一步：</span>{g.gate.next}</p>}
      {g.text && (
        <details>
          <summary className="gp-sum">報告全文 <span className="tabular-nums">{g.text.split('\n').length}</span> 行</summary>
          <pre dir="auto" className="gp-pre">{g.text}</pre>
        </details>
      )}
    </section>
  );
}

const SHOWN = 5;

function GateShells({ got, id, now }: { got: DetailGot; id: string; now: number }) {
  if (got.loading && !got.detail) return skeleton('gate-shells', 'h-16');
  const list = got.detail?.shells ?? [];
  const run = list.filter((x) => x.state === 'running').length;
  return (
    <section data-block="gate-shells" data-state={list.length ? undefined : 'empty'} aria-labelledby="sh-h" className="gp-sec">
      <h2 id="sh-h" className="text-base font-semibold">
        背景工作 <span className="text-muted-foreground tabular-nums">{(run ? run + ' 在跑 · ' : '') + (list.length - run) + ' 結束'}</span>
      </h2>
      {list.length === 0 ? (
        <p className="gp-help">{got.failed ? '讀不到背景工作；原因寫在左邊的報告。' : '沒有背景工作。session 用 run_in_background 開的 shell 會列在這裡，連同 exit code。'}</p>
      ) : (
        <ul className="gp-ch-list">
          {list.slice(0, SHOWN).map((x) => {
            const t = x.startedAt ? Date.parse(x.startedAt) : NaN;
            return (
              <li key={x.id} className="gp-shell" data-state={x.state}>
                <span className="text-xs">{(x.state === 'running' ? '在跑' : '結束') + (x.code !== null && x.code !== undefined ? ' · exit ' + x.code : '')}</span>
                <span dir="auto" className="gp-ch-text" title={x.command}>{x.label || x.command}</span>
                <span className="text-xs text-muted-foreground">
                  <code className="font-mono">{x.id}</code>{Number.isFinite(t) ? ' · ' + Math.max(0, Math.round((now - t) / 60e3)) + ' 分' : ''}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > SHOWN && <a href={hrefOf('session', id)} className="text-sm text-primary underline-offset-4 hover:underline">其餘 {list.length - SHOWN} 個在 session 詳情</a>}
    </section>
  );
}
```

4. 接進 `GateScreen`（`station-ui/src/components/GatePage.tsx`），三處各加一行：在 `const mic = useMic(free, setFree);` 下一行加 `const got = useDetail(s.id);`；在左欄白板那段 `{board ? ( … ) : ( … )}` 結束的 `)}` 之後、左欄的 div 收尾之前加 `<GateReport got={got} />`；在右欄 `<ChangeList changes={changes} sent={phase.kind !== 'form'} />` 之後、aside 收尾之前加 `<GateShells got={got} id={s.id} now={now} />`。

5. 在 `station-ui/src/components/GatePage.css` 檔尾加上：

```css
/* 這一站的報告與背景工作（mockup 的 gate-report、gate-shells） */
.gp-report { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; padding-block-start: 32px; border-block-start: 1px solid var(--border); }
.gp-kv { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 16px; margin: 0; font-size: 14px; }
.gp-kv div { display: contents; }
.gp-kv dt { color: var(--muted-foreground); }
.gp-kv dd { margin: 0; max-inline-size: 65ch; line-height: 1.7; overflow-wrap: anywhere; }
.gp-sum { display: flex; align-items: center; gap: 8px; min-block-size: 32px; font-size: 13px; font-weight: 500; cursor: pointer; }
.gp-pre { margin: 8px 0 0; padding: 16px; max-block-size: 32rem; overflow: auto; border: 1px solid var(--border); font-family: var(--font-mono); font-size: 12px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }
.gp-shell { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 8px; padding-block: 8px; border-block-end: 1px solid var(--border); font-size: 13px; }
.gp-shell > :last-child { grid-column: 2; }
.gp-shell[data-state="running"] > :first-child { color: var(--sd-ok); }
```

6. Run it and watch it pass; then the whole station-ui suite and the type check.

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx
cd station-ui && npm run check
cd station-ui && npm test
```

7. Commit: `feat(station-ui): GatePage stage report and shells`.

## Coverage

| promise | task |
|---|---|
| F11 guest 改 board 再回答，3 步，從 session 詳情 → 關卡進 gate 整頁（merged into React），最大區塊是 board 圖，done when 圖更新且答案送出 — 答案送出這一半 | Task 1 |
| F11 done when 的「圖更新」那一半（board 圖本身、工具列、改動寫回 .board） | struck — L2 組的 `Board`（索引 L2 列）；這組只把 `readOnly` 與 `src` 給它，收它的 `onChange` |
| 每頁 vitest 斷言 flow 表的 `data-action` 存在且按下後狀態變成 done when 那一格 — F11 這頁是 `data-action="answer"` 按下後「已送出」且白板唯讀 | Task 1 |
| When gate 帶著圖，guest wants to 在 gate 整頁看圖、改 board 再回答，so that 答案根據正確的圖 | Task 1（標記寫進答案、改動數隨答案說出）、Task 2（同頁的這一站報告） |
