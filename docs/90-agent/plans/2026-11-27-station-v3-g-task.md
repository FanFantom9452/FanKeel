---
status: design-intent
task: task-20261127T011637
---

# Station v3 task page and gate page Implementation Plan (group G)

**Goal:** build the v3 task page `#/task/<id>` and gate page `#/gate/<id>` under `station-ui/src/v3/task/`, and expose `GateAnswer` so the home (group F) answers gates with the same form.
**Architecture:** `GateAnswer.tsx` holds the answer form: options, typed answer, send through `postAnswer`, and the receipt. `GatePage.tsx` wraps it with the question, the plain lines and the basis. `Tabs.tsx` renders the six task tabs. 經過 comes from the `Card`. The other five each poll their own `/station/v3/s/<id>/tab/<tab>` when opened. `TaskPage.tsx` lays out the head, the route strip, the inline gate and the tabs at 1440×900 with no page scroll. `index.ts` registers both pages through E's `registerPage`.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2 (strict), Vite 8.3.8, vitest 5.1.0 with jsdom 31.0.0 and @testing-library/react 16.3.3, lucide-react 1.72.0.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

Index: [2026-11-27-station-v3-index.md](2026-11-27-station-v3-index.md), row `G task`. This group depends on E1 (`api.ts`, `types.ts`, `route.ts`, `pages.ts`) and E2 (`Shell` around every page), and exposes `GateAnswer` to F.

## Global Constraints

- Owns only `station-ui/src/v3/task/`. Everything this group imports from outside it is in the index's `## 共用介面`:
  - `station-ui/src/v3/api.ts`: `usePoll<T>(path: string|null, ms = 3000): { data: T|null, error: string|null, loading: boolean }` and `postAnswer(gate: GateSummary, answers: Record<string, string>): Promise<{ ok: boolean, status: number, text: string }>` — it calls `postForm('/answer', { id: gate.id, root: gate.root, answers })`, and `postForm` adds `nonce` from `<meta name="fk-nonce">`; pages never post directly
  - `station-ui/src/v3/types.ts`: `Card`, `GateSummary`, `TabPayload`, `SpendPayload`, `Kind`
  - `station-ui/src/v3/route.ts`: `goV3(page, id?, query?)`
  - `station-ui/src/v3/pages.ts`: `registerPage(page, component)`
  - the HTTP paths `GET /station/v3/s/<id>/card`, `/tab/<tab>` and `/gate`. `/gate` returns `gateOf`: the last gate, still waiting or already answered. Answered means `g.lastAnswer && g.lastAnswer.at > g.askedAt`. It answers 200 `null` when the session has no gate report, and a hook-held question with no filed gate block may also turn `null` once answered (group C). It answers 404 `{ "error": "no such session" }` for an unknown id. `usePoll`'s `error` is that body's `error` line, so both pages read `/404|no such session/` as gone.
  - An answered gate and a `null` gate both render the receipt, never a live `GateAnswer`. The receipt comes from `lastAnswer`, or else from this page's `lastSent(id)` (`receiptOf`). The same holds for `Card.gate` on the task page.
- v3 never fetches `/station/station-data.js`. Nothing here imports `@/lib/poll.js` (it polls station-data.js, `station-ui/src/lib/poll.js:33`), `@/lib/spend.ts` `factsOf` (:89), `@/lib/model.js` or any `@/components/*` v2 file. The only imports are `react`, `lucide-react`, `../api`, `../types`, `../route`, `../pages` and this directory.
- Answers go to `POST /answer` unchanged (`scripts/station.js:1547`), through `postAnswer` only:
  - 201 on success
  - 409 `no gate is waiting on the station for this session`
  - 400 `answers every question asked — <n> asked, <m> answered`
  - 404 `no such session on this page`
- The answer text follows v2's rule (`station-ui/src/components/GatePage.tsx:41-56`):
  - a picked option sends its label as written, `(Recommended)` included
  - typed text alone is the answer
  - both together send the label, `\n`, then the typed text
- 1440×900 with no page scroll. `main.tsx` renders `Shell` around the routed page, and these pages never render `Shell`. Each page's root is the first child of Shell's `<main data-block="screen">` and carries `data-block="task-page"` or `data-block="gate-page"` in every state (loading, empty, error, and `answered` on the gate page). Each tab panel scrolls inside its own box (`overflow-y: auto`).
- Every test file here starts with one `// covers: <render page>#<block>` line per block it asserts, on the render pages `v3-task` and `v3-gate`, before its `// <path>` comment.
- Test data stays in `task/fixtures.ts`. Nothing here imports `review/fixtures.ts`.
- Keep the current Station tokens (`station-ui/src/index.css`):
  - light `--sd-ok: oklch(0.5 0.13 155)`, `--sd-warn: oklch(0.52 0.12 70)`, `--sd-muted-ink: oklch(0.46 0 0)` (:86-88)
  - dark `--sd-ok: oklch(0.74 0.09 155)`, `--sd-warn: oklch(0.8 0.1 80)`, `--sd-muted-ink: var(--muted-foreground)` (:124-126)
  - the gold accent is `--sd-warn`
  - spacing is 4/8/16 only (`station-ui/src/components/Docs.css:1`)
  - at most 5 colours on a chart
- Real data lengths, with a truncation rule per field, all taken from the mockup:
  - task name: 2 lines, full text in `title`
  - question: 2 lines on the task page, full on the gate page
  - option description: 2 lines when `compact`, else full
  - path: cut in the middle, full text in `title`
  - chat message: full text, wrapped
- Tests: vitest `environment: 'jsdom'`, `setupFiles: ['./src/vitest-setup.ts']`, `include: ['src/**/*.test.{ts,tsx}']` (`station-ui/vite.config.ts:106-110`). The repo suite runs them through `tests/station-v2-ui.test.js` (:2). An implementer runs only their own test file, never the full suite.
- `tsconfig.json` is `strict: true`, `jsx: react-jsx`, alias `@/*` → `./src/*`. `npm run check` (`tsc --noEmit`) must pass.
- No new dependency. `station-ui/package.json` is private and has devDependencies only.
- Every source file opens with a `// <path> — <purpose>` comment, as `station-ui/src/components/GatePage.tsx:1` and `Work.tsx:1` do. The UI text is in Traditional Chinese.
- Commits: one per task. The message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Risks

- `usePoll` hands back only the error text, not the status. A 404 reads `no such session` because `getJson` takes the body's `error` line. That hits Tasks 1 and 3. Both pages test `/404|no such session/`, and Task 1 first reads `station-ui/src/v3/api.ts` to confirm the text. A 200 `null` from `/gate` is the no-gate state, not an error, and an answered gate is not a live one.
- `route.ts`'s query might not be the hash's `?…` part. That hits Task 3. Task 3 first reads `station-ui/src/v3/route.ts`, then navigates only through `goV3('task', id, URLSearchParams)` and never builds hash strings for the tabs.
- A gate whose pending file holds two or more questions gets 400 from `/answer`, because `GateSummary` carries one `question`. That hits Task 1. Task 1 shows the 400 text in the refusal receipt, and the notes file names the gap for groups A and C.
- `TabPayload` diff `text` might not be `git diff` output with `diff --git a/… b/…` heads. That hits Task 2. `splitDiff` keeps text with no head as one section with an empty path, so nothing is dropped.

## Task 1: GateAnswer and the gate page

**Flows:** F1

**Files:**
- Modify: `station-ui/src/v3/task/GateAnswer.tsx` — the answer form, `answerText`, `waitText`, `usdText`, `hourMin`, `plainLabel`, `lastSent`, `answered` and `receiptOf`
- Modify: `station-ui/src/v3/task/GatePage.tsx` — `#/gate/<id>`: question, plain lines, basis, then `GateAnswer`; the receipt once answered or `null`; registered as page `gate`
- Modify: `station-ui/src/v3/task/gate.css` — styles for the form and the gate page
- Read: `station-ui/src/v3/api.ts` — `usePoll`, `postAnswer`
- Read: `station-ui/src/v3/types.ts` — `GateSummary`
- Read: `station-ui/src/v3/pages.ts` — `registerPage`
- Read: `station-ui/src/components/GatePage.tsx` — the v2 answer rule (:41-56) and the plain-line names (:118)
- Test: `station-ui/src/v3/task/GateAnswer.test.tsx`
- Test: `station-ui/src/v3/task/fixtures.ts` — `GATE_FX`, `CARD_FX`, `QUESTION_FX`, `LONG_FX`, `atFx` for all three test files

**Interfaces:**
- Consumes: `usePoll<T>(path: string|null, ms?: number): { data: T|null, error: string|null, loading: boolean }`, `postAnswer(gate: GateSummary, answers: Record<string, string>): Promise<{ ok: boolean, status: number, text: string }>`, `registerPage(page: string, component: (props: { id: string|null, query: URLSearchParams }) => JSX.Element): void`, `GateSummary`, `Card` (all group E)
- Produces: `GateAnswer(props: { gate: GateSummary, compact?: boolean }): JSX.Element`, `answerText(pick: string, typed: string): string|null`, `waitText(ms: number|null): string`, `usdText(n: number|null): string`, `hourMin(at: number): string`, `plainLabel(label: string): string`, `lastSent(id: string): { what: string, at: number }|null`, `answered(g: GateSummary): boolean`, `receiptOf(g: GateSummary|null, id: string): { what: string, at: number }|null`, `GatePage(props: { id: string|null }): JSX.Element`, `GATE_FX: GateSummary`, `CARD_FX: Card`, `QUESTION_FX: string`, `LONG_FX: string`, `atFx(h: number, m: number): number` — the last five are the test fixtures in `fixtures.ts`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `station-ui/src/v3/task/GateAnswer.test.tsx`:

```tsx
// covers: v3-gate#gate-page
// covers: v3-gate#gate-plain
// covers: v3-gate#gate-basis
// covers: v3-gate#gate-answer
// station-ui/src/v3/task/GateAnswer.test.tsx — G 組 Task 1：回答框的送出字、回條與被拒，關卡頁的四塊；api 與 pages 都換成假的。
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ usePoll: vi.fn(), postAnswer: vi.fn() }));
vi.mock('../api', () => api);
const pages = vi.hoisted(() => [] as string[]);
vi.mock('../pages', () => ({ registerPage: (p: string) => { pages.push(p); } }));
import { GateAnswer, answerText, lastSent, usdText, waitText } from './GateAnswer';
import { GatePage } from './GatePage';
import { GATE_FX, QUESTION_FX, atFx } from './fixtures';
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(atFx(10, 50)); });
afterEach(() => { vi.useRealTimers(); api.postAnswer.mockReset(); api.usePoll.mockReset(); });
const sendBtn = () => screen.getByRole('button', { name: /送出|已送出/ });
describe('formatters', () => {
  it('answerText follows v2: label, typed, or label + newline + typed', () => {
    expect(answerText('', '  ')).toBeNull();
    expect(answerText('暫停', '')).toBe('暫停');
    expect(answerText('', ' 先改 ')).toBe('先改');
    expect(answerText('先改這塊', '任務名超過兩行時收起來')).toBe('先改這塊\n任務名超過兩行時收起來');
  });
  it('waitText and usdText use the mockup words', () => {
    expect([23 * 60e3, (8 * 60 + 53) * 60e3, (3 * 24 + 2) * 3600e3, null].map(waitText)).toEqual(['23 分', '8 時 53 分', '3 天 2 時', '—']);
    expect([312.8, 0.004, null].map(usdText)).toEqual(['$312.80', '<$0.01', '—']);
  });
});
describe('GateAnswer', () => {
  it('starts disabled, picks with a digit, sends the raw label and shows 已送出 · HH:MM', async () => {
    api.postAnswer.mockResolvedValue({ ok: true, status: 201, text: 'answered 1 question\n' });
    const { container } = render(<GateAnswer gate={GATE_FX} />);
    expect(sendBtn()).toBeDisabled();
    expect(screen.getByText(/上一關 10:20 送出/)).toBeTruthy();
    fireEvent.keyDown(container.querySelector('[data-block="gate-answer"]')!, { key: '1' });
    expect(sendBtn().textContent).toBe('送出「照這樣，畫其餘」');
    await act(async () => { fireEvent.click(sendBtn()); });
    expect(api.postAnswer).toHaveBeenCalledWith(GATE_FX, { [QUESTION_FX]: '照這樣，畫其餘 (Recommended)' });
    expect(screen.getByRole('status').textContent).toBe('已送出「照這樣，畫其餘」· 10:50');
    expect(sendBtn()).toBeDisabled();
    expect(lastSent(GATE_FX.id)).toEqual({ what: '照這樣，畫其餘', at: Date.now() });
  });
  it('sends typed text alone, and says why on 409', async () => {
    api.postAnswer.mockResolvedValue({ ok: false, status: 409, text: 'no gate is waiting on the station for this session\n' });
    render(<GateAnswer gate={GATE_FX} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '先改這塊，任務名超過兩行時收起來' } });
    expect(sendBtn().textContent).toBe('送出你打的字');
    await act(async () => { fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter', ctrlKey: true }); });
    expect(api.postAnswer).toHaveBeenCalledWith(GATE_FX, { [QUESTION_FX]: '先改這塊，任務名超過兩行時收起來' });
    expect(screen.getByRole('status').textContent).toContain('這關已經不在等了');
    expect(sendBtn()).not.toBeDisabled();
  });
  it('compact clamps descriptions to 2 lines with the full text in title', () => {
    const { container } = render(<GateAnswer gate={GATE_FX} compact />);
    const small = container.querySelector('.ga-ot small')!;
    expect(small.className).toBe('clamp2');
    expect(small.getAttribute('title')).toBe(GATE_FX.options[0].description);
    expect(screen.getByText('建議')).toBeTruthy();
  });
});
describe('GatePage', () => {
  it('reads /station/v3/s/<id>/gate and shows question, plain lines, basis and the form', () => {
    api.usePoll.mockReturnValue({ data: GATE_FX, error: null, loading: false });
    render(<GatePage id={GATE_FX.id} />);
    expect(api.usePoll).toHaveBeenCalledWith('/station/v3/s/' + GATE_FX.id + '/gate');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(QUESTION_FX);
    expect(screen.getByText('沒驗過或風險')).toBeTruthy();
    expect(screen.getByText(GATE_FX.basis[0].path)).toBeTruthy();
    expect(document.querySelector('[data-block="gate-answer"]')).toBeTruthy();
    expect(pages).toContain('gate');
  });
  it('tells 200 null (no gate report) from 404 (no such session)', () => {
    api.usePoll.mockReturnValue({ data: null, error: null, loading: false });
    const { rerender } = render(<GatePage id="ffffffff-0000" />);
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('empty');
    expect(screen.getByText(/現在沒有停在關卡/)).toBeTruthy();
    api.usePoll.mockReturnValue({ data: null, error: 'no such session', loading: false });
    rerender(<GatePage id="ffffffff-0001" />);
    expect(screen.getByText('找不到這個 session')).toBeTruthy();
  });
  it('an answered gate (lastAnswer newer than askedAt) shows the receipt from lastAnswer, never the form', () => {
    api.usePoll.mockReturnValue({ data: { ...GATE_FX, lastAnswer: { text: '暫停', at: atFx(10, 40) } }, error: null, loading: false });
    render(<GatePage id={GATE_FX.id} />);
    expect(document.querySelector('[data-block="gate-page"]')!.getAttribute('data-state')).toBe('answered');
    expect(document.querySelector('[data-block="gate-answer"]')).toBeNull();
    expect(screen.getByText('已送出「暫停」· 10:40')).toBeTruthy();
  });
});
```

In `station-ui/src/v3/task/fixtures.ts`, the real-length data the three test files share:

```ts
// station-ui/src/v3/task/fixtures.ts — G 組三個測試共用的真實長度資料（mockup.html?frame=task 的那一關與那張卡）；只給 *.test.tsx import。
// 時間用本機時區建，hourMin 印出的字在任何時區都一樣。
import type { Card, GateSummary } from '../types';
export const atFx = (h: number, m: number) => new Date(2026, 10, 27, h, m).getTime();
export const QUESTION_FX = '重畫的首頁加任務頁照這樣，接著畫回顧・花費和 Pane 嗎？';
export const LONG_FX = '不行 這邊有個盲點 你要先知道所有 SESSION 但是現在所有 SESSION 已經到了 950幾個 每次 LOADING 都要很久 你看看有沒有優化的方法';
const ID = '20e8a5f8-8952-46ed-9fc3-d05ac8782b31';
const TASK = 'Station 前端重新設計：先談使用定義、使用者場景、每個功能做什麼，分清 overview 與點進去看的 detail';
export const GATE_FX: GateSummary = {
  id: ID, sid8: '20e8a5f8', root: 'F:\\ymlab\\fankeel', task: TASK, stage: 'design', next: 'plan', header: 'Design -> Plan', question: QUESTION_FX,
  options: [
    { label: '照這樣，畫其餘 (Recommended)', description: '首頁三欄總覽與任務頁定案；回顧・花費（四類加三個檢視、30 天、模型單價、stage）和 Pane 各派一個 mockup agent（opus）同時畫，沿用這頁外殼。', recommended: true },
    { label: '先改這塊', description: '在 Other 寫要改哪裡，只重畫那一塊，其餘畫面等改完再畫。', recommended: false },
    { label: '暫停', description: '停在 design，next 設為「看完重畫的第一塊再決定」。', recommended: false },
  ],
  plain: { done: '首頁與任務頁重畫完', result: '1440×900 不捲', decide: '照這樣畫其餘嗎', risk: '320px 的等你欄會疊到在跑' },
  askedAt: atFx(10, 27),
  basis: [{ label: 'mockup 第二版', path: '.fankeel/build/2026-11-27-station-redesign/mockup-v2.html' }],
  lastAnswer: { text: LONG_FX, at: atFx(10, 20) },
};
export const CARD_FX: Card = {
  row: { id: ID, sid8: '20e8a5f8', root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: TASK, state: 'live', stage: 'design',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], usd: 38.72, waitedMs: 23 * 60e3, endedAt: null, updatedAt: atFx(11, 19),
    flags: { stuck: false, clash: false, gate: true, ask: false }, lastAnswer: LONG_FX },
  stages: [
    { name: 'survey', state: 'done', ms: 12 * 60e3, usd: 3.32, outputs: ['.fankeel/build/task-20261127T011637/survey-2.md'], decision: 'Go to Design：四件放進同一份 design' },
    { name: 'design', state: 'now', ms: 104 * 60e3, usd: 35.08, outputs: ['.fankeel/build/task-20261127T011637/design-2.md'], decision: LONG_FX },
    { name: 'plan', state: 'todo', ms: null, usd: null, outputs: [], decision: null },
  ],
  gate: null, notes: ['圖圖=TODO：使用者要把相關 TODO 拉進來'], counts: { files: 13, diffLines: 2552, chat: 76, dispatch: 27 },
};
```

2. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/task/GateAnswer.test.tsx
```

Expected: fails on `Failed to resolve import "./GateAnswer"`.

3. Write the minimal implementation.

In `station-ui/src/v3/task/GateAnswer.tsx`:

```tsx
// station-ui/src/v3/task/GateAnswer.tsx — 回答一關（design §5，mockup.html?frame=task 的 task-gate）：選項、自己打字、送出、回條。
// 首頁（F 組）用 compact，選項說明收兩行；任務頁與關卡頁給全文。送出只走 api.ts 的 postAnswer(gate, …)（POST /answer，id 與 root 都從 gate 來）。
import { useId, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { CircleCheck, Send, Star } from 'lucide-react';
import { postAnswer } from '../api';
import type { GateSummary } from '../types';
import './gate.css';
export const plainLabel = (label: string) => label.replace(/\s*\(Recommended\)\s*$/i, '');
export const hourMin = (at: number) => { const d = new Date(at); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
/** 等了多久、用了多久：「23 分」「8 時 53 分」「3 天 2 時」；沒有是「—」。 */
export function waitText(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '—';
  const m = Math.floor(ms / 60e3);
  if (m < 60) return m + ' 分';
  if (m < 1440) return Math.floor(m / 60) + ' 時 ' + (m % 60) + ' 分';
  return Math.floor(m / 1440) + ' 天 ' + Math.floor((m % 1440) / 60) + ' 時';
}
export function usdText(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '—';
  if (n > 0 && n < 0.01) return '<$0.01';
  return '$' + n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
/** 送出的字（v2 GatePage answersOf 同一條）：選了選項是選項，有打字接在下一行；只打字就是那段字；都沒有是 null。 */
export function answerText(pick: string, typed: string): string | null {
  const t = typed.trim();
  if (pick) return t ? pick + '\n' + t : pick;
  return t || null;
}
type Sent = { what: string; at: number };
const sent = new Map<string, Sent>();
/** 這頁最後一次替這個 session 送出的答案：關卡在下一輪輪詢消失之後，任務頁與關卡頁拿它畫回條。 */
export const lastSent = (id: string): Sent | null => sent.get(id) ?? null;
/** 答過了：lastAnswer 比 askedAt 新。回條：還在等是 null；答過用 lastAnswer，沒有關卡（null）用這頁的 lastSent。 */
export const answered = (g: GateSummary) => !!g.lastAnswer && g.lastAnswer.at > g.askedAt;
export const receiptOf = (g: GateSummary | null, id: string): Sent | null => (g && !answered(g) ? null : g?.lastAnswer ? { what: g.lastAnswer.text, at: g.lastAnswer.at } : lastSent(id));
type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'sent'; s: Sent } | { kind: 'refused'; why: string };
function whyOf(status: number, text: string): string {
  if (status === 409) return '這關已經不在等了：可能在終端或別頁答過';
  if (status === 0) return '連不上 station serve，確認它還在跑再送一次';
  return 'station 回了 ' + status + (text.trim() ? '：' + text.trim().split('\n')[0] : '');
}
/** 關卡換了（另一個 askedAt）就是新的一張表單，選的、打的字與回條都重來。 */
export function GateAnswer(p: { gate: GateSummary; compact?: boolean }) {
  return <GateForm key={p.gate.id + '@' + p.gate.askedAt} {...p} />;
}
function GateForm({ gate, compact = false }: { gate: GateSummary; compact?: boolean }) {
  const uid = useId();
  const [pick, setPick] = useState('');
  const [typed, setTyped] = useState('');
  const [st, setSt] = useState<State>({ kind: 'idle' });
  const text = answerText(pick, typed);
  const locked = st.kind === 'busy' || st.kind === 'sent';
  const send = async () => {
    if (!text || locked) return;
    setSt({ kind: 'busy' });
    let r: { ok: boolean; status: number; text: string };
    try { r = await postAnswer(gate, { [gate.question]: text }); } catch { r = { ok: false, status: 0, text: '' }; }
    if (!r.ok) return setSt({ kind: 'refused', why: whyOf(r.status, r.text) });
    const s = { what: pick ? plainLabel(pick) : '你打的字', at: Date.now() };
    sent.set(gate.id, s);
    setSt({ kind: 'sent', s });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); return void send(); }
    if (locked || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
    const o = /^[1-9]$/.test(e.key) ? gate.options[Number(e.key) - 1] : undefined;
    if (o) { e.preventDefault(); setPick(o.label); }
  };
  const label = st.kind === 'busy' ? '送出中…' : st.kind === 'sent' ? '已送出'
    : pick ? '送出「' + plainLabel(pick) + '」' + (typed.trim() ? '＋你打的字' : '') : typed.trim() ? '送出你打的字' : '送出回答';
  const prev = gate.lastAnswer ? '上一關 ' + hourMin(gate.lastAnswer.at) + ' 送出：「' + gate.lastAnswer.text + '」' : '';
  const receipt = st.kind === 'sent' ? <><b>已送出</b>「{st.s.what}」· {hourMin(st.s.at)}</>
    : st.kind === 'refused' ? '沒有送出：' + st.why
    : !text ? '選一項或打字之後才能送出' + (prev ? '；' + prev : '') : '這關還沒送出，Ctrl/⌘+Enter 也可以送' + (prev ? '；' + prev : '');
  return (
    <div className="ga" data-block="gate-answer" data-compact={compact || undefined} onKeyDown={onKey}>
      <fieldset className="ga-opts" disabled={locked}>
        <legend className="ga-leg">選一項 <span>按 1–{Math.min(9, gate.options.length)} 也可以</span>
          {pick && !locked && <button type="button" className="ga-link" data-action="clear-pick" onClick={() => setPick('')}>清除選擇</button>}</legend>
        {gate.options.map((o, i) => (
          <label key={o.label} className="ga-opt">
            <input type="radio" name={uid} value={o.label} checked={pick === o.label} data-action="pick" onChange={() => setPick(o.label)} />
            <span className="ga-ot">
              <b dir="auto">{plainLabel(o.label)}{o.recommended && <span className="ga-rec"><Star aria-hidden="true" />建議</span>}</b>
              {o.description && <small dir="auto" className={compact ? 'clamp2' : undefined} title={compact ? o.description : undefined}>{o.description}</small>}
            </span>
            {i < 9 && <kbd className="ga-k" aria-hidden="true">{i + 1}</kbd>}
          </label>
        ))}
      </fieldset>
      <div className="ga-own">
        <label htmlFor={uid + 'own'}>或自己打字回答 <span>沒選選項時這段就是答案；選了，附在後面送出</span></label>
        <div className="ga-row">
          <textarea id={uid + 'own'} rows={1} dir="auto" value={typed} disabled={locked} onChange={(e) => setTyped(e.target.value)} />
          <button type="button" className="ga-send" data-action="answer" disabled={!text || locked} aria-busy={st.kind === 'busy' || undefined}
            aria-describedby={uid + 'rc'} onClick={() => void send()}><Send aria-hidden="true" /><span>{label}</span></button>
        </div>
      </div>
      <p className="ga-rcpt" id={uid + 'rc'} role="status" aria-live="polite" data-state={st.kind}>
        <CircleCheck aria-hidden="true" /><span className="clamp1" title={st.kind === 'idle' ? prev || undefined : undefined}>{receipt}</span>
      </p>
    </div>
  );
}
```

In `station-ui/src/v3/task/GatePage.tsx`:

```tsx
// station-ui/src/v3/task/GatePage.tsx — v3 關卡頁 #/gate/<id>（design §5）：題目、白話四行、依據、選項、自己打字、送出與回條。
// 只抓 /station/v3/s/<id>/gate；答過的關卡與 200 null 只畫回條、不畫表單，找不到 session（404）另外說。
import { usePoll } from '../api';
import { registerPage } from '../pages';
import type { GateSummary } from '../types';
import { GateAnswer, answered, hourMin, receiptOf, waitText } from './GateAnswer';
const PLAIN = [['done', '做了什麼'], ['result', '結果'], ['decide', '要你決定'], ['risk', '沒驗過或風險']] as const;
export function GatePage({ id }: { id: string | null }) {
  const { data: g, error, loading } = usePoll<GateSummary | null>(id ? '/station/v3/s/' + encodeURIComponent(id) + '/gate' : null);
  if (id && loading && !g && !error) {
    return <div className="gp3" data-block="gate-page" data-state="loading" aria-busy="true"><div className="gp3-skel" /><span className="sr-only">讀取中</span></div>;
  }
  if (!id || !g || answered(g)) {
    const s = id ? receiptOf(g, id) : null;
    const gone = !id || /404|no such session/.test(error ?? '');
    const lost = !!error && !gone;
    return (
      <div className="gp3" data-block="gate-page" data-state={lost ? 'error' : g ? 'answered' : 'empty'}>
        <h1 className="gp3-q">{lost ? '讀不到這一關' : gone ? '找不到這個 session' : g ? '這一關已經答過了' : '這個 session 現在沒有停在關卡'}</h1>
        <p className="gp3-help" role={lost ? 'alert' : undefined}>{lost ? error + '；確認 station serve 還在跑，頁面每 3 秒會再試。' : gone ? '連結可能過期了，或 session 已經清掉。'
          : s ? '已送出「' + s.what + '」· ' + hourMin(s.at) + (g ? '' : '，session 收到後關卡就不在了。') : '它可能已經答完了。'}</p>
        <p className="gp3-help"><a href="#/">回首頁</a>{id && <> · <a href={'#/task/' + encodeURIComponent(id)}>看這個任務</a></>}</p>
      </div>
    );
  }
  return (
    <div className="gp3" data-block="gate-page">
      <header className="gp3-head" data-block="gate-head">
        <nav aria-label="位置" className="gp3-crumb"><a href="#/">首頁</a><span aria-hidden="true">›</span>
          <a href={'#/task/' + encodeURIComponent(g.id)} dir="auto" className="clamp1" title={g.task}>{g.task || '沒有任務名 ' + g.sid8}</a><span aria-hidden="true">›</span><span aria-current="page">關卡</span></nav>
        <p className="gp3-meta"><span>{g.stage + (g.next ? ' → ' + g.next : '')}</span><span className="mono">{g.sid8}</span><b>等了 {waitText(Date.now() - g.askedAt)}</b>{g.header && <span dir="auto">{g.header}</span>}</p>
        <h1 className="gp3-q" dir="auto">{g.question}</h1>
      </header>
      <div className="gp3-body">
        <div className="gp3-read">
          <section data-block="gate-plain" aria-labelledby="gp3-ph"><h2 id="gp3-ph">這一站的報告</h2>
            {g.plain ? <dl className="gp3-kv">{PLAIN.map(([k, t]) => g.plain![k] ? <div key={k}><dt>{t}</dt><dd dir="auto">{g.plain![k]}</dd></div> : null)}</dl>
              : <p className="gp3-help">這一站的報告沒寫白話四行；看下面的依據檔。</p>}
          </section>
          <section data-block="gate-basis" aria-labelledby="gp3-bh"><h2 id="gp3-bh">依據 <span className="gp3-n">{g.basis.length}</span></h2>
            {g.basis.length ? <ul className="gp3-basis">{g.basis.map((b) => <li key={b.path}><span dir="auto">{b.label}</span><code className="mono" dir="ltr" title={b.path}>{b.path}</code></li>)}</ul>
              : <p className="gp3-help">這關沒有附依據檔。</p>}
          </section>
        </div>
        <section className="gp3-ans" aria-label="回答這關"><GateAnswer gate={g} /></section>
      </div>
    </div>
  );
}
registerPage('gate', (p) => <GatePage id={p.id} />);
```

In `station-ui/src/v3/task/gate.css`:

```css
/* station-ui/src/v3/task/gate.css — 回答框（ga-）與關卡頁（gp3-）：mockup.html 的 hm-opt、hm-own、hm-rcpt；間距 4/8/16，金色 --sd-warn。 */
.clamp1 { display: block; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clamp2 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; min-inline-size: 0; }
.mono { font-family: var(--font-mono); font-size: 13px; }
.ga { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.ga-opts { margin: 0; padding: 0; border: 0; min-inline-size: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 8px; }
.ga[data-compact] .ga-opts { grid-template-columns: minmax(0, 1fr); gap: 4px; }
.ga-leg { display: flex; align-items: baseline; gap: 8px; margin-block-end: 4px; font-size: 13px; font-weight: 500; }
.ga-leg span { font-weight: 400; color: var(--sd-muted-ink); }
.ga-link { margin-inline-start: auto; min-block-size: 32px; padding-inline: 8px; font-size: 13px; color: var(--sd-muted-ink); text-decoration: underline; text-underline-offset: 3px; border-radius: 6px; }
.ga-opt { display: grid; grid-template-columns: 16px minmax(0, 1fr) auto; align-items: start; gap: 8px; padding: 8px; border: 1px solid color-mix(in oklch, var(--foreground) 25%, var(--card)); border-radius: 6px; cursor: pointer; transition: background-color 150ms ease-out, border-color 150ms ease-out; }
.ga-opt:hover { background: color-mix(in oklch, var(--muted) 70%, transparent); }
.ga-opt:has(input:checked) { border-color: var(--sd-warn); background: color-mix(in oklch, var(--sd-warn) 10%, transparent); }
.ga-opt:has(input:disabled) { opacity: .6; cursor: not-allowed; }
.ga-opt:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: 2px; }
.ga-opt input { margin: 4px 0 0; inline-size: 16px; block-size: 16px; accent-color: var(--sd-warn); }
.ga-ot { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.ga-ot b { font-size: 13px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
.ga-ot small { font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); overflow-wrap: anywhere; }
.ga-rec { display: inline-flex; align-items: center; gap: 4px; margin-inline-start: 8px; font-size: 12px; font-weight: 500; color: var(--sd-warn); white-space: nowrap; }
.ga-rec svg { inline-size: 12px; block-size: 12px; }
.ga-k { font-family: var(--font-mono); font-size: 12px; color: var(--sd-muted-ink); }
.ga-own { display: flex; flex-direction: column; gap: 4px; }
.ga-own label { display: flex; flex-wrap: wrap; gap: 4px 8px; font-size: 13px; font-weight: 500; }
.ga-own label span { font-weight: 400; color: var(--sd-muted-ink); }
.ga-row { display: flex; align-items: flex-start; gap: 8px; }
.ga-row textarea { flex: 1; min-inline-size: 0; block-size: 40px; padding: 8px; border: 1px solid color-mix(in oklch, var(--foreground) 40%, var(--card)); border-radius: 6px; background: transparent; font-size: 14px; line-height: 1.5; color: var(--foreground); resize: none; box-sizing: border-box; }
.ga-row textarea:disabled { opacity: .6; cursor: not-allowed; }
.ga-send { flex-shrink: 0; display: inline-flex; align-items: center; gap: 8px; min-block-size: 40px; padding-inline: 16px; border-radius: 6px; background: var(--primary); color: var(--primary-foreground); font-size: 14px; font-weight: 500; }
.ga-send svg, .ga-rcpt svg { inline-size: 16px; block-size: 16px; flex-shrink: 0; }
.ga-send:disabled { opacity: .5; cursor: not-allowed; }
.ga-rcpt { margin: 0; display: flex; align-items: center; gap: 8px; min-inline-size: 0; font-size: 13px; line-height: 1.5; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; }
.ga-rcpt svg { color: var(--sd-ok); }
.ga-rcpt[data-state=sent] { color: var(--foreground); }
.ga-rcpt b { color: var(--sd-ok); font-weight: 600; }
.ga-rcpt[data-state=refused], .ga-rcpt[data-state=refused] svg { color: var(--destructive); }
.gp3 { display: flex; flex-direction: column; gap: 16px; block-size: 100%; min-block-size: 0; padding: 16px; box-sizing: border-box; overflow: hidden; }
.gp3-skel { block-size: 160px; border-radius: 10px; background: var(--muted); }
.gp3-head { display: flex; flex-direction: column; gap: 4px; flex-shrink: 0; }
.gp3-crumb { display: flex; align-items: center; gap: 8px; min-inline-size: 0; font-size: 13px; color: var(--sd-muted-ink); }
.gp3-crumb a { color: inherit; text-decoration: underline; text-underline-offset: 3px; }
.gp3-meta { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; color: var(--sd-muted-ink); }
.gp3-meta b { color: var(--sd-warn); font-weight: 600; }
.gp3-q { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.gp3-body { flex: 1; min-block-size: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
.gp3-read, .gp3-ans { min-block-size: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 16px; }
.gp3-ans { padding: 16px; border: 1px solid color-mix(in oklch, var(--sd-warn) 45%, var(--border)); border-radius: 10px; background: var(--card); }
.gp3 h2 { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
.gp3-n { font-weight: 400; color: var(--sd-muted-ink); }
.gp3-kv { margin: 0; display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 16px; font-size: 14px; line-height: 1.6; }
.gp3-kv div { display: contents; }
.gp3-kv dt { color: var(--sd-muted-ink); }
.gp3-kv dd { margin: 0; overflow-wrap: anywhere; }
.gp3-basis { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
.gp3-basis li { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.gp3-basis code { overflow-wrap: anywhere; color: var(--sd-muted-ink); }
.gp3-help { margin: 0; font-size: 14px; color: var(--sd-muted-ink); }
@media (prefers-reduced-motion: reduce) { .ga-opt { transition: none; } }
```

4. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/task/GateAnswer.test.tsx && npx tsc --noEmit
```

Expected: 8 tests pass, and tsc prints nothing.

5. Commit.

```
cd F:/ymlab/fankeel && git add station-ui/src/v3/task/GateAnswer.tsx station-ui/src/v3/task/GatePage.tsx station-ui/src/v3/task/gate.css station-ui/src/v3/task/GateAnswer.test.tsx station-ui/src/v3/task/fixtures.ts && git commit -m "feat(station-v3): GateAnswer and the v3 gate page" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: the six task tabs

**Flows:** F3

**Files:**
- Modify: `station-ui/src/v3/task/Tabs.tsx` — `TASK_TABS`, `tabKeyOf`, `tabBadge`, `splitDiff`, `midCut`, `TabPanel` (經過 from the `Card`; files, diff, chat, dispatch and spend each from their own tab endpoint)
- Modify: `station-ui/src/v3/task/tabs.css` — panel, table, diff, chat and spend-bar styles
- Read: `station-ui/src/v3/api.ts` — `usePoll`
- Read: `station-ui/src/v3/types.ts` — `Card`, `TabPayload`, `SpendPayload`, `Kind`
- Read: `station-ui/src/v3/task/GateAnswer.tsx` — `usdText`, `waitText`, `hourMin`
- Read: `station-ui/src/v3/task/fixtures.ts` — `CARD_FX`, `LONG_FX`, `atFx`
- Test: `station-ui/src/v3/task/Tabs.test.tsx`

**Interfaces:**
- Consumes: `usePoll<T>(path: string|null, ms?: number): { data: T|null, error: string|null, loading: boolean }`, `Card`, `TabPayload`, `SpendPayload`, `Kind` (group E); from Task 1 `usdText(n: number|null): string`, `waitText(ms: number|null): string`, `hourMin(at: number): string`, `CARD_FX: Card`, `LONG_FX: string`, `atFx(h: number, m: number): number`
- Produces: `TabKey`, `TASK_TABS: { key: TabKey, label: string }[]`, `tabKeyOf(s: string|null): TabKey`, `tabBadge(card: Card, k: TabKey): string|null`, `splitDiff(text: string): DiffFile[]`, `DiffFile`, `midCut(p: string, n?: number): string`, `TabPanel(props: { card: Card, tab: TabKey, pick: string|null, onPick(path: string): void }): JSX.Element`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `station-ui/src/v3/task/Tabs.test.tsx`:

```tsx
// covers: v3-task#card-trail
// covers: v3-task#card-files
// covers: v3-task#card-diff
// covers: v3-task#card-chat
// covers: v3-task#card-dispatch
// covers: v3-task#card-spend
// station-ui/src/v3/task/Tabs.test.tsx — G 組 Task 2：六個分頁；usePoll 換成依路徑回固定 TabPayload 的假的。
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TabPayload } from '../types';
const tabs = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../api', () => ({ usePoll: (p: string | null) => ({ data: (p && tabs.get(p)) ?? null, error: p && !tabs.has(p) ? 'HTTP 500' : null, loading: false }), postAnswer: vi.fn() }));
import { TabPanel, tabBadge, midCut, splitDiff, tabKeyOf } from './Tabs';
import { CARD_FX, LONG_FX, atFx } from './fixtures';
const ID = '20e8a5f8-8952-46ed-9fc3-d05ac8782b31';
const T = (tab: string) => '/station/v3/s/' + ID + '/tab/' + tab;
const DIFF = 'diff --git a/.fankeel/build/task-20261127T011637/design.md b/.fankeel/build/task-20261127T011637/design.md\nnew file mode 100644\n@@ -0,0 +1,2 @@\n+# Design\n+line\ndiff --git a/lib/a.js b/lib/a.js\n@@ -1,2 +1,2 @@\n ctx\n-old\n+new';
tabs.set(T('files'), { tab: 'files', items: [{ path: '.fankeel/build/2026-11-27-station-redesign/sketch-A.html', adds: 195, dels: 0 }] } satisfies TabPayload);
tabs.set(T('diff'), { tab: 'diff', text: DIFF, truncated: true } satisfies TabPayload);
tabs.set(T('chat'), { tab: 'chat', items: [{ who: 'user', at: atFx(10, 50), text: LONG_FX }, { who: 'assistant', at: atFx(10, 51), text: '我在找你說的「上個版本」。' }], truncated: true } satisfies TabPayload);
tabs.set(T('dispatch'), { tab: 'dispatch', items: [{ agent: 'fankeel-mockup', model: 'opus', at: atFx(10, 57), usd: 12.53, desc: 'redraw mockup first piece' }] } satisfies TabPayload);
describe('pure helpers', () => {
  it('tabKeyOf falls back to 經過, tabBadge uses the card counts', () => {
    expect(['chat', 'nope', null].map(tabKeyOf)).toEqual(['chat', 'trail', 'trail']);
    expect(tabBadge(CARD_FX, 'diff')).toBe('2,552 行');
    expect(tabBadge(CARD_FX, 'spend')).toBe('$38.72');
    expect(tabBadge(CARD_FX, 'trail')).toBeNull();
  });
  it('splitDiff cuts per file and tags lines; midCut keeps head and tail', () => {
    const f = splitDiff(DIFF);
    expect(f.map((x) => x.path)).toEqual(['.fankeel/build/task-20261127T011637/design.md', 'lib/a.js']);
    expect(f[1].lines.map((l) => l.k)).toEqual(['h', 'c', 'd', 'a']);
    expect(splitDiff('plain text')[0].path).toBe('');
    const p = '.fankeel/build/task-20261127T011637/scratch/mk2/build-mockup-2.js';
    expect(midCut(p).length).toBe(52);
    expect(midCut(p).startsWith('.fankeel/build/task-2026')).toBe(true);
    expect(midCut(p).endsWith('build-mockup-2.js')).toBe(true);
    expect(midCut('lib/a.js')).toBe('lib/a.js');
  });
});
describe('TabPanel', () => {
  const show = (tab: Parameters<typeof TabPanel>[0]['tab'], onPick = vi.fn()) => render(<TabPanel card={CARD_FX} tab={tab} pick={null} onPick={onPick} />);
  it('經過 lists every stage with output, decision, time and cost, no fetch', () => {
    show('trail');
    const rows = document.querySelectorAll('[data-block="card-trail"] tbody tr');
    expect([...rows].map((r) => r.getAttribute('data-at'))).toEqual(['done', 'now', 'todo']);
    expect(rows[0].textContent).toContain('survey-2.md');
    expect(rows[0].textContent).toContain('12 分');
    expect(rows[1].textContent).toContain('1 時 44 分');
    expect(rows[1].querySelector('.clamp2')!.getAttribute('title')).toBe(LONG_FX);
  });
  it('改的檔 cuts long paths and opens the diff', () => {
    const onPick = vi.fn();
    show('files', onPick);
    fireEvent.click(screen.getByTitle('.fankeel/build/2026-11-27-station-redesign/sketch-A.html'));
    expect(onPick).toHaveBeenCalledWith('.fankeel/build/2026-11-27-station-redesign/sketch-A.html');
  });
  it('diff shows the file list, the lines and the cap note', () => {
    show('diff');
    expect(document.querySelectorAll('[data-block="card-diff"] [data-file]').length).toBe(2);
    expect(document.querySelectorAll('.ln[data-k="a"]').length).toBe(3);
    expect(screen.getByText(/超過 200 KB/)).toBeTruthy();
  });
  it('對話 shows full messages and the 300 cap', () => {
    show('chat');
    expect(screen.getByText(LONG_FX)).toBeTruthy();
    expect(screen.getByText(/只載最後 300 則/)).toBeTruthy();
  });
  it('派工 and a failed tab', () => {
    show('dispatch');
    expect(screen.getByText('redraw mockup first piece')).toBeTruthy();
    expect(screen.getByText('$12.53')).toBeTruthy();
    show('spend');
    expect(screen.getByText(/讀不到這個分頁：HTTP 500/)).toBeTruthy();
  });
});
```

2. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/task/Tabs.test.tsx
```

Expected: fails on `Failed to resolve import "./Tabs"`.

3. Write the minimal implementation.

In `station-ui/src/v3/task/Tabs.tsx`:

```tsx
// station-ui/src/v3/task/Tabs.tsx — 任務頁的六個分頁（design §5，mockup.html?frame=task&tab=…）：經過從 Card 來，
// 其餘五個點開才抓 /station/v3/s/<id>/tab/<tab>（每 3 秒 ETag 輪詢，沒變是 304）；每個分頁在自己的框裡捲。
import { useEffect, useMemo, useRef } from 'react';
import { usePoll } from '../api';
import type { Card, Kind, SpendPayload, TabPayload } from '../types';
import { hourMin, usdText, waitText } from './GateAnswer';
import './tabs.css';
export type TabKey = 'trail' | 'files' | 'diff' | 'chat' | 'dispatch' | 'spend';
export const TASK_TABS: { key: TabKey; label: string }[] = [
  { key: 'trail', label: '經過' }, { key: 'files', label: '改的檔' }, { key: 'diff', label: 'diff' },
  { key: 'chat', label: '對話' }, { key: 'dispatch', label: '派工' }, { key: 'spend', label: '花費' },
];
export const tabKeyOf = (s: string | null): TabKey => (TASK_TABS.find((t) => t.key === s)?.key ?? 'trail');
export function tabBadge(card: Card, k: TabKey): string | null {
  const c = card.counts;
  return { trail: null, files: String(c.files), diff: c.diffLines.toLocaleString('en') + ' 行', chat: String(c.chat), dispatch: String(c.dispatch), spend: card.row.usd === null ? null : usdText(card.row.usd) }[k];
}
/** 長路徑從中間省略（mockup 改的檔欄）：留頭 24 字與尾巴，總長 n；全名放 title。 */
export const midCut = (p: string, n = 52) => (p.length <= n ? p : p.slice(0, 24) + '…' + p.slice(p.length - (n - 25)));
export type DiffFile = { path: string; lines: { k: 'h' | 'a' | 'd' | 'c'; t: string }[] };
/** diff 全文切成每個檔一段（`diff --git a/<p> b/<p>` 開頭）；檔頭與 @@ 是 h，+ 是 a，- 是 d，其餘 c。沒有檔頭的字留成路徑空白的一段。 */
export function splitDiff(text: string): DiffFile[] {
  const out: DiffFile[] = [];
  for (const t of text.split('\n')) {
    const m = /^diff --git a\/(.+?) b\//.exec(t);
    if (m) { out.push({ path: m[1], lines: [] }); continue; }
    if (!out.length) out.push({ path: '', lines: [] });
    const k = /^(@@|index |--- |\+\+\+ |new file|deleted file)/.test(t) ? 'h' : t[0] === '+' ? 'a' : t[0] === '-' ? 'd' : 'c';
    out[out.length - 1].lines.push({ k, t });
  }
  return out.filter((f) => f.path || f.lines.some((l) => l.t));
}
const KIND: Record<Kind, string> = { input: '輸入', output: '輸出', cacheRead: '快取讀', cacheWrite5m: '快取寫 5 分', cacheWrite1h: '快取寫 1 時' };
const DASH = <span className="dash" aria-label="沒有">—</span>;
const base = (p: string) => p.split('/').pop() || p;
const Empty = ({ children }: { children: string }) => <p className="tp-empty">{children}</p>;
function Trail({ card }: { card: Card }) {
  return (
    <table className="tc-trail">
      <thead><tr><th scope="col">站</th><th scope="col">產出</th><th scope="col">決定</th><th scope="col" className="num">用時</th><th scope="col" className="num">花費</th></tr></thead>
      <tbody>{card.stages.map((s) => (
        <tr key={s.name} data-at={s.state}>
          <th scope="row">{s.name}{s.state === 'now' && <small>{card.gate ? '進行中・等你' : '進行中'}</small>}</th>
          <td>{s.outputs.length ? s.outputs.map((o, i) => <span key={o}>{i ? '、' : ''}<code className="mono" dir="ltr" title={o}>{base(o)}</code></span>) : DASH}</td>
          <td>{s.decision ? <span className="clamp2" dir="auto" title={s.decision}>{s.decision}</span> : DASH}</td>
          <td className="num">{s.ms === null ? DASH : waitText(s.ms)}</td>
          <td className="num">{s.usd === null ? DASH : usdText(s.usd)}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}
function Files({ items, onPick }: { items: { path: string; adds: number; dels: number }[]; onPick(p: string): void }) {
  if (!items.length) return <Empty>這個任務還沒有改到檔案。</Empty>;
  return (
    <>
      <p className="tp-older">共 {items.length} 個檔；路徑太長從中間省略，滑過看全名，點一個看它的 diff</p>
      <table className="tc-trail">
        <thead><tr><th scope="col">檔案</th><th scope="col" className="num">加</th><th scope="col" className="num">刪</th></tr></thead>
        <tbody>{items.map((f) => (
          <tr key={f.path}>
            <th scope="row"><button type="button" className="tp-fn mono" dir="ltr" title={f.path} data-action="open-diff" onClick={() => onPick(f.path)}>{midCut(f.path)}</button></th>
            <td className="num add">+{f.adds.toLocaleString('en')}</td><td className="num del">{f.dels ? '−' + f.dels.toLocaleString('en') : 0}</td>
          </tr>
        ))}</tbody>
      </table>
    </>
  );
}
function Diff({ text, truncated, pick, onPick }: { text: string; truncated: boolean; pick: string | null; onPick(p: string): void }) {
  const files = useMemo(() => splitDiff(text), [text]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pick) [...(box.current?.querySelectorAll<HTMLElement>('[data-file]') ?? [])].find((e) => e.dataset.file === pick)?.scrollIntoView({ block: 'start' });
  }, [pick, files]);
  if (!files.length) return <Empty>沒有可顯示的差異。</Empty>;
  return (
    <div className="tp-diff">
      <ul className="tp-dl" aria-label="改的檔">{files.map((f) => (
        <li key={f.path}><button type="button" data-action="pick-file" aria-current={f.path === pick || undefined} onClick={() => onPick(f.path)}>
          <span className="mono" dir="ltr" title={f.path}>{base(f.path) || '（沒有檔名）'}</span>
          <span className="tp-ad"><span className="add">+{f.lines.filter((l) => l.k === 'a').length}</span> <span className="del">−{f.lines.filter((l) => l.k === 'd').length}</span></span>
        </button></li>
      ))}</ul>
      <div className="tp-dv" ref={box}>
        {truncated && <p className="tp-older">diff 超過 200 KB，只載前面一段；整個檔用 ⌘K 打開看</p>}
        {files.map((f) => (
          <section key={f.path} data-file={f.path}>
            <p className="tp-dvh"><code className="mono" dir="ltr" title={f.path}>{f.path || 'diff'}</code></p>
            <pre className="tp-code" tabIndex={0} aria-label={(f.path || 'diff') + ' 的 diff'}>{f.lines.map((l, i) => <span key={i} className="ln" data-k={l.k}>{l.t || ' '}</span>)}</pre>
          </section>
        ))}
      </div>
    </div>
  );
}
function Chat({ items, truncated }: { items: { who: 'user' | 'assistant'; at: number; text: string }[]; truncated: boolean }) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => { const p = box.current?.closest('.tp-panel'); if (p) p.scrollTop = p.scrollHeight; }, [items.length]);
  if (!items.length) return <Empty>這個 session 還沒有對話。</Empty>;
  return (
    <>
      {truncated && <p className="tp-older">只載最後 300 則；更早的在 session 的對話紀錄檔</p>}
      <ol className="tp-msgs" ref={box}>{items.map((m, i) => (
        <li key={i} data-who={m.who}><p className="tp-mh"><b>{m.who === 'user' ? '你' : 'Claude'}</b><time>{hourMin(m.at)}</time></p><p className="tp-mx" dir="auto">{m.text}</p></li>
      ))}</ol>
    </>
  );
}
function Dispatch({ items }: { items: { agent: string; model: string | null; at: number; usd: number | null; desc: string }[] }) {
  if (!items.length) return <Empty>這個任務沒有派過 agent。</Empty>;
  return (
    <table className="tc-trail">
      <thead><tr><th scope="col" className="num">開始</th><th scope="col">agent</th><th scope="col">模型</th><th scope="col">做什麼</th><th scope="col" className="num">花費</th></tr></thead>
      <tbody>{items.map((d, i) => (
        <tr key={i}><td className="num">{hourMin(d.at)}</td><th scope="row" className="mono">{d.agent}</th><td>{d.model ?? DASH}</td>
          <td dir="auto"><span className="clamp2" title={d.desc}>{d.desc}</span></td><td className="num">{d.usd === null ? DASH : usdText(d.usd)}</td></tr>
      ))}</tbody>
    </table>
  );
}
type Part = { label: string; usd: number | null };
function Share({ caption, rows }: { caption: string; rows: Part[] }) {
  const total = rows.reduce((n, r) => n + (r.usd ?? 0), 0);
  return (
    <table className="tc-trail tp-sp">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">項目</th><th scope="col" className="num">金額</th><th scope="col">占比</th></tr></thead>
      <tbody>{rows.map((r) => {
        const pct = r.usd === null || !total ? null : Math.round((r.usd / total) * 100);
        return (
          <tr key={r.label}><th scope="row" dir="auto">{r.label}</th><td className="num">{usdText(r.usd)}</td>
            <td>{pct === null ? <span className="dash">還沒到</span> : <><span className="tp-bar" aria-hidden="true"><span style={{ inlineSize: Math.max(1, pct) + '%' }} /></span><span className="tp-pct">{pct < 1 ? '<1%' : pct + '%'}</span></>}</td></tr>
        );
      })}</tbody>
    </table>
  );
}
function Spend({ card, spend }: { card: Card; spend: SpendPayload }) {
  const desc = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  return (
    <div className="tp-spend">
      <Share caption="依 stage" rows={card.stages.map((s) => ({ label: s.name, usd: s.usd }))} />
      <Share caption="依模型" rows={desc(spend.detail.models).map(([k, v]) => ({ label: k, usd: v }))} />
      <Share caption="依種類" rows={desc(spend.detail.kinds).map(([k, v]) => ({ label: KIND[k as Kind] ?? k, usd: v }))} />
      <p className="tp-sp-n"><a href="#/review/spend" data-action="open-spend">在回顧・花費看近 30 天全部任務 ›</a></p>
    </div>
  );
}
function Loaded({ card, tab, pick, onPick }: { card: Card; tab: Exclude<TabKey, 'trail'>; pick: string | null; onPick(p: string): void }) {
  const { data, error } = usePoll<TabPayload>('/station/v3/s/' + encodeURIComponent(card.row.id) + '/tab/' + tab);
  if (!data || data.tab !== tab) return <p className="tp-empty" data-state={error ? 'error' : 'loading'} aria-busy={!error || undefined}>{error ? '讀不到這個分頁：' + error : '讀取中…'}</p>;
  if (data.tab === 'files') return <Files items={data.items} onPick={onPick} />;
  if (data.tab === 'diff') return <Diff text={data.text} truncated={data.truncated} pick={pick} onPick={onPick} />;
  if (data.tab === 'chat') return <Chat items={data.items} truncated={data.truncated} />;
  if (data.tab === 'dispatch') return <Dispatch items={data.items} />;
  return <Spend card={card} spend={data.spend} />;
}
export function TabPanel({ card, tab, pick, onPick }: { card: Card; tab: TabKey; pick: string | null; onPick(path: string): void }) {
  const label = TASK_TABS.find((t) => t.key === tab)!.label;
  return (
    <section className={'tp-panel' + (tab === 'diff' ? ' tp-panel-diff' : '')} data-block={'card-' + tab} aria-label={label}>
      {tab === 'trail' ? <Trail card={card} /> : <Loaded key={tab} card={card} tab={tab} pick={pick} onPick={onPick} />}
    </section>
  );
}
```

In `station-ui/src/v3/task/tabs.css`:

```css
/* station-ui/src/v3/task/tabs.css — 任務頁分頁內容（mockup.html 的 tp-panel、tc-trail、tp-diff、tp-msgs、tp-spend）；每個分頁在自己的框裡捲。 */
.tp-panel { flex: 1; min-block-size: 0; overflow-y: auto; overscroll-behavior: contain; }
.tp-panel-diff { overflow: hidden; display: flex; }
.tp-empty, .tp-older { margin: 0 0 8px; font-size: 13px; color: var(--sd-muted-ink); }
.dash { color: var(--sd-muted-ink); }
.tc-trail { inline-size: 100%; border-collapse: collapse; font-size: 14px; }
.tc-trail caption { padding-block: 8px; font-size: 13px; font-weight: 600; text-align: start; }
.tc-trail th, .tc-trail td { padding: 8px 16px; border-block-end: 1px solid var(--border); text-align: start; vertical-align: top; line-height: 1.5; }
.tc-trail thead th { position: sticky; inset-block-start: 0; background: var(--background); font-size: 12px; font-weight: 500; color: var(--sd-muted-ink); }
.tc-trail tbody th { font-weight: 600; white-space: nowrap; }
.tc-trail .num { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
.tc-trail small { display: block; font-size: 12px; font-weight: 400; color: var(--sd-muted-ink); }
.tc-trail td .clamp2 { max-inline-size: 60ch; }
.tc-trail tr[data-at=todo] th, .tc-trail tr[data-at=todo] td { padding-block: 4px; color: var(--sd-muted-ink); font-weight: 500; }
.tc-trail tr[data-at=now] th { color: var(--sd-warn); }
.add { color: var(--sd-ok); }
.del { color: var(--destructive); }
.tp-fn { font-weight: 400; text-align: start; text-decoration: underline; text-decoration-color: color-mix(in oklch, var(--foreground) 35%, transparent); text-underline-offset: 3px; min-block-size: 24px; }
.tp-diff { flex: 1; min-block-size: 0; display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 16px; }
.tp-dl { list-style: none; margin: 0; padding: 0; overflow-y: auto; border-inline-end: 1px solid var(--border); }
.tp-dl button { inline-size: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; min-block-size: 40px; padding-inline: 8px; border-radius: 6px; text-align: start; }
.tp-dl button:hover { background: var(--muted); }
.tp-dl button[aria-current] { background: var(--muted); font-weight: 600; }
.tp-dl .mono { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tp-ad { flex-shrink: 0; font-size: 12px; font-variant-numeric: tabular-nums; }
.tp-dv { min-inline-size: 0; min-block-size: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 8px; }
.tp-dvh { margin: 0; font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
.tp-code { margin: 0; padding: 8px 0; border: 1px solid var(--border); border-radius: 6px; font-family: var(--font-mono); font-size: 13px; line-height: 1.7; }
.tp-code .ln { display: block; padding-inline: 16px; white-space: pre-wrap; overflow-wrap: anywhere; }
.tp-code .ln[data-k=a] { background: color-mix(in oklch, var(--sd-ok) 14%, transparent); }
.tp-code .ln[data-k=d] { background: color-mix(in oklch, var(--destructive) 14%, transparent); }
.tp-code .ln[data-k=h] { color: var(--sd-muted-ink); background: var(--muted); }
.tp-msgs { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 16px; }
.tp-msgs li { display: flex; flex-direction: column; gap: 4px; padding-inline-start: 16px; border-inline-start: 1px solid var(--border); }
.tp-msgs li[data-who=user] { border-inline-start-color: var(--sd-warn); }
.tp-mh { margin: 0; display: flex; gap: 8px; font-size: 12px; color: var(--sd-muted-ink); }
.tp-mh b { color: var(--foreground); font-weight: 600; }
.tp-mx { margin: 0; font-size: 14px; line-height: 1.7; max-inline-size: 72ch; white-space: pre-wrap; overflow-wrap: anywhere; }
.tp-spend { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; align-items: start; }
.tp-sp th, .tp-sp td { padding-inline: 8px; }
.tp-bar { display: inline-block; vertical-align: middle; inline-size: 64px; block-size: 8px; margin-inline-end: 8px; border-radius: 4px; background: var(--muted); overflow: hidden; }
.tp-bar > span { display: block; block-size: 100%; background: var(--muted-foreground); }
.tp-pct { font-size: 12px; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; }
.tp-sp-n { grid-column: 1 / -1; margin: 0; font-size: 13px; text-decoration: underline; text-underline-offset: 3px; }
```

4. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/task/Tabs.test.tsx && npx tsc --noEmit
```

Expected: 7 tests pass, and tsc prints nothing.

5. Commit.

```
cd F:/ymlab/fankeel && git add station-ui/src/v3/task/Tabs.tsx station-ui/src/v3/task/tabs.css station-ui/src/v3/task/Tabs.test.tsx && git commit -m "feat(station-v3): the six task-page tabs, each loaded on open" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: the task page and page registration

**Flows:** F1, F3

**Files:**
- Modify: `station-ui/src/v3/task/TaskPage.tsx` — `#/task/<id>`: head, route strip, inline gate (`GateAnswer compact`), tab strip and `TabPanel`, registered as page `task`
- Modify: `station-ui/src/v3/task/task.css` — the page frame at 1440×900, head, route strip, gate box and tab strip
- Modify: `station-ui/src/v3/task/index.ts` — imports `./TaskPage` and `./GatePage`; `main.tsx` imports `./task`
- Read: `station-ui/src/v3/api.ts` — `usePoll`
- Read: `station-ui/src/v3/route.ts` — `goV3`
- Read: `station-ui/src/v3/pages.ts` — `registerPage`
- Read: `station-ui/src/v3/types.ts` — `Card`
- Read: `station-ui/src/v3/task/GateAnswer.tsx` — `GateAnswer`, `answered`, `receiptOf`, `waitText`, `usdText`, `hourMin`
- Read: `station-ui/src/v3/task/Tabs.tsx` — `TASK_TABS`, `TabPanel`, `tabBadge`, `tabKeyOf`
- Read: `station-ui/src/v3/task/fixtures.ts` — `CARD_FX`, `GATE_FX`
- Test: `station-ui/src/v3/task/TaskPage.test.tsx`

**Interfaces:**
- Consumes: `usePoll<T>(path: string|null, ms?: number): { data: T|null, error: string|null, loading: boolean }`, `goV3(page, id?, query?)`, `registerPage(page: string, component: (props: { id: string|null, query: URLSearchParams }) => JSX.Element): void`, `Card` (group E); from Task 1 `GateAnswer(props: { gate: GateSummary, compact?: boolean }): JSX.Element`, `answered(g: GateSummary): boolean`, `receiptOf(g: GateSummary|null, id: string): { what: string, at: number }|null`, `waitText(ms: number|null): string`, `usdText(n: number|null): string`, `hourMin(at: number): string`, `GATE_FX: GateSummary`, `CARD_FX: Card`; from Task 2 `TASK_TABS: { key: TabKey, label: string }[]`, `tabKeyOf(s: string|null): TabKey`, `tabBadge(card: Card, k: TabKey): string|null`, `TabPanel(props: { card: Card, tab: TabKey, pick: string|null, onPick(path: string): void }): JSX.Element`
- Produces: `TaskPage(props: { id: string|null, query: URLSearchParams }): JSX.Element`; `index.ts` re-exports `GateAnswer` for group F, as the index's 共用介面 lists it

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `station-ui/src/v3/task/TaskPage.test.tsx`:

```tsx
// covers: v3-task#task-page
// covers: v3-task#card-head
// covers: v3-task#card-route
// covers: v3-task#task-gate
// covers: v3-task#card-tabs
// station-ui/src/v3/task/TaskPage.test.tsx — G 組 Task 3：任務頁的頁首、路線、關卡、分頁切換與兩頁註冊；api、route、pages 換成假的。
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Card } from '../types';
const api = vi.hoisted(() => ({ usePoll: vi.fn(), postAnswer: vi.fn() }));
vi.mock('../api', () => api);
const route = vi.hoisted(() => ({ goV3: vi.fn() }));
vi.mock('../route', () => route);
const pages = vi.hoisted(() => [] as string[]);
vi.mock('../pages', () => ({ registerPage: (p: string) => { pages.push(p); } }));
import './index';
import { TaskPage } from './TaskPage';
import { CARD_FX, GATE_FX } from './fixtures';
const WITH_GATE: Card = { ...CARD_FX, gate: GATE_FX };
beforeEach(() => { api.usePoll.mockReset(); route.goV3.mockReset(); });
const poll = (card: Card | null, error: string | null = null) => api.usePoll.mockImplementation((p: string | null) => ({ data: p && p.endsWith('/card') ? card : null, error, loading: false }));
describe('TaskPage', () => {
  it('registers both pages, fetches only the card, shows the long name clamped, the route strip and the inline gate', () => {
    expect(pages).toEqual(expect.arrayContaining(['task', 'gate']));
    poll(WITH_GATE);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect(api.usePoll).toHaveBeenCalledWith('/station/v3/s/' + CARD_FX.row.id + '/card');
    expect(api.usePoll.mock.calls.every(([p]) => !String(p).includes('station-data.js'))).toBe(true);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.className).toContain('clamp2');
    expect(h1.getAttribute('title')).toBe(CARD_FX.row.task);
    const strip = document.querySelectorAll('[data-block="card-route"] li');
    expect([...strip].map((li) => li.getAttribute('data-at'))).toEqual(['done', 'now', 'todo']);
    expect(strip[1].textContent).toContain('關卡 · 等你');
    expect(document.querySelector('[data-block="task-gate"] [data-block="gate-answer"]')!.hasAttribute('data-compact')).toBe(true);
    expect(screen.getByText('完整關卡頁 ›').getAttribute('href')).toBe('#/gate/' + CARD_FX.row.id);
  });
  it('tab strip shows counts and switches through goV3; the query picks the panel', () => {
    poll(CARD_FX);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams('tab=chat')} />);
    expect(document.querySelector('[data-block="task-gate"]')).toBeNull();
    expect(screen.getByRole('button', { name: /對話/ }).getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('[data-block="card-chat"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /改的檔 13/ }));
    expect(route.goV3.mock.calls[0].slice(0, 2)).toEqual(['task', CARD_FX.row.id]);
    expect(String(route.goV3.mock.calls[0][2])).toBe('tab=files');
  });
  it('tells a gone task (404) from a failed read', () => {
    poll(null, 'no such session');
    render(<TaskPage id="ffffffff" query={new URLSearchParams()} />);
    expect(document.querySelector('[data-block="task-page"]')!.getAttribute('data-state')).toBe('empty');
    expect(screen.getByText('找不到這個任務')).toBeTruthy();
  });
  it('says why when station is not reachable', () => {
    poll(null, 'network');
    render(<TaskPage id="ffffffff" query={new URLSearchParams()} />);
    expect(document.querySelector('[data-block="task-page"]')!.getAttribute('data-state')).toBe('error');
    expect(screen.getByRole('alert').textContent).toContain('network');
  });
});
```

2. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/task/TaskPage.test.tsx
```

Expected: fails on `Failed to resolve import "./index"`.

3. Write the minimal implementation.

In `station-ui/src/v3/task/TaskPage.tsx`:

```tsx
// station-ui/src/v3/task/TaskPage.tsx — v3 任務頁 #/task/<id>（design §5，mockup.html?frame=task）：頁首、每站用時與花費的路線、
// 停在關卡時的回答框、六個分頁。只抓 /station/v3/s/<id>/card；分頁點開才抓自己的 tab。1440×900 不捲，分頁在自己的框裡捲。
import { ChevronLeft } from 'lucide-react';
import { usePoll } from '../api';
import { registerPage } from '../pages';
import { goV3 } from '../route';
import type { Card } from '../types';
import { GateAnswer, answered, hourMin, receiptOf, usdText, waitText } from './GateAnswer';
import { TASK_TABS, TabPanel, tabBadge, tabKeyOf } from './Tabs';
import './task.css';
const STATE = { live: '在跑', stale: '停了', down: '已結束' } as const;
export function TaskPage({ id, query }: { id: string | null; query: URLSearchParams }) {
  const { data: card, error, loading } = usePoll<Card>(id ? '/station/v3/s/' + encodeURIComponent(id) + '/card' : null);
  if (!id || !card) {
    if (id && loading && !error) return <div className="tp" data-block="task-page" data-state="loading" aria-busy="true"><div className="tp-skel" /><span className="sr-only">讀取中</span></div>;
    const gone = !id || /404|no such session/.test(error ?? '');
    return (
      <div className="tp" data-block="task-page" data-state={gone ? 'empty' : 'error'}>
        <h1 className="tp-q">{gone ? '找不到這個任務' : '讀不到這個任務'}</h1>
        <p className="tp-empty" role={gone ? undefined : 'alert'}>{gone ? '連結可能過期了，或 session 已經清掉。' : error + '；確認 station serve 還在跑，頁面每 3 秒會再試。'}</p>
        <p className="tp-empty"><a href="#/">回首頁</a> · <a href="#/list">任務清單</a></p>
      </div>
    );
  }
  const tab = tabKeyOf(query.get('tab'));
  const go = (q: Record<string, string>) => goV3('task', id, new URLSearchParams(q));
  const r = card.row;
  const g = card.gate && !answered(card.gate) ? card.gate : null;
  const sent = receiptOf(card.gate, id);
  const waited = g ? waitText(Date.now() - g.askedAt) : '';
  return (
    <div className="tp" data-block="task-page">
      <header className="tp-head" data-block="card-head">
        <a className="tp-back" href="#/" data-action="back-home"><ChevronLeft aria-hidden="true" />回首頁</a>
        <div className="tp-ht">
          <h1 dir="auto" className="clamp2" title={r.task || undefined}>{r.task || <>沒有任務名 <span className="mono">{r.sid8}</span> · {r.flags.ask ? '只問答（ask）' : r.stage ?? ''}</>}</h1>
          <p className="tp-meta"><span dir="auto">{r.project}</span><span className="mono">session {r.sid8}</span><span>{STATE[r.state]}{r.stage ? ' · ' + r.stage : ''}</span>
            <span>最後動靜 {hourMin(r.endedAt ?? r.updatedAt)}</span><span>花費 <b>{usdText(r.usd)}</b></span></p>
          {card.notes.length > 0 && <p className="tp-note" title={card.notes.join('\n')}><span>筆記 {card.notes.length}</span><span className="clamp1" dir="auto">{card.notes[card.notes.length - 1]}</span></p>}
        </div>
      </header>
      <ol className="tc-route" data-block="card-route" style={{ gridTemplateColumns: 'repeat(' + Math.max(1, card.stages.length) + ', minmax(0, 1fr))' }}
        aria-label={'路線：' + card.stages.length + ' 站，用時與花費'}>
        {card.stages.map((s) => (
          <li key={s.name} data-at={s.state}>
            <b><span className="tp-dot" data-at={s.state} aria-hidden="true" />{s.name}</b>
            <span>{s.state === 'todo' ? '還沒到' : waitText(s.ms) + ' · ' + usdText(s.usd)}</span>
            {s.state === 'now' && g && <span className="w">關卡 · 等你 {waited}</span>}
          </li>
        ))}
      </ol>
      {g ? (
        <section className="tp-gate" data-block="task-gate" aria-labelledby="tp-gq">
          <p className="tp-gate-h"><span>{g.stage} 關卡 · 等你 {waited}</span>
            {g.basis.length > 0 && <span className="tp-basis" data-block="gate-basis">依據 {g.basis.slice(0, 3).map((b) => <code key={b.path} className="mono" dir="ltr" title={b.path}>{b.label}</code>)}</span>}</p>
          <h2 id="tp-gq" className="tp-q clamp2" dir="auto" title={g.question}>{g.question}</h2>
          <GateAnswer gate={g} compact />
          <a className="tp-full" href={'#/gate/' + id} data-action="expand-gate">完整關卡頁 ›</a>
        </section>
      ) : sent ? (
        <p className="tp-sent" role="status" data-block="task-gate" data-state="sent"><b>已送出</b>「{sent.what}」· {hourMin(sent.at)}，session 收到後接著做</p>
      ) : null}
      <section className="tp-detail" data-block="card-detail" aria-label="任務細節分頁">
        <nav className="tp-tabs" data-block="card-tabs" aria-label="任務細節">
          {TASK_TABS.map((t) => {
            const n = tabBadge(card, t.key);
            return (
              <button key={t.key} type="button" className="tp-tab" data-action="tab" data-tab={t.key} aria-current={t.key === tab ? 'page' : undefined} onClick={() => go({ tab: t.key })}>
                <span>{t.label}</span>{n && <span className="tp-n"> {n}</span>}
              </button>
            );
          })}
        </nav>
        <TabPanel card={card} tab={tab} pick={query.get('f')} onPick={(f) => go({ tab: 'diff', f })} />
      </section>
    </div>
  );
}
registerPage('task', (p) => <TaskPage id={p.id} query={p.query} />);
```

In `station-ui/src/v3/task/index.ts`:

```ts
// station-ui/src/v3/task/index.ts — 任務組（G）的頁：main.tsx import './task' 時註冊 task 與 gate；GateAnswer 給首頁（F 組）用。
import './TaskPage';
import './GatePage';
export { GateAnswer } from './GateAnswer';
```

In `station-ui/src/v3/task/task.css`:

```css
/* station-ui/src/v3/task/task.css — 任務頁外框（mockup.html 的 tp、tp-head、tc-route、tp-gate、tp-tabs）：填滿 Shell 的 screen，不捲；分頁區吃剩下的高度。 */
.tp { display: flex; flex-direction: column; gap: 16px; block-size: 100%; min-block-size: 0; padding: 16px; box-sizing: border-box; overflow: hidden; }
.tp-skel { block-size: 160px; border-radius: 10px; background: var(--muted); }
.tp-head { display: flex; align-items: flex-start; gap: 16px; min-inline-size: 0; flex-shrink: 0; }
.tp-back { display: inline-flex; align-items: center; gap: 4px; min-block-size: 36px; padding-inline: 8px 16px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; color: var(--sd-muted-ink); flex-shrink: 0; }
.tp-back svg { inline-size: 16px; block-size: 16px; }
.tp-ht { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.tp-head h1 { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.4; }
.tp-meta { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; line-height: 1.5; color: var(--sd-muted-ink); }
.tp-meta b { color: var(--foreground); font-weight: 600; font-variant-numeric: tabular-nums; }
.tp-note { margin: 0; display: flex; gap: 8px; min-inline-size: 0; font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); }
.tp-note > span:first-child { flex-shrink: 0; color: var(--foreground); }
.tc-route { list-style: none; margin: 0; padding: 0; display: grid; border: 1px solid var(--border); border-radius: 10px; overflow: clip; flex-shrink: 0; }
.tc-route li { display: flex; flex-direction: column; gap: 4px; padding: 8px 16px; font-size: 12px; line-height: 1.7; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; min-inline-size: 0; }
.tc-route li + li { border-inline-start: 1px solid var(--border); }
.tc-route li b { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: var(--foreground); }
.tc-route li[data-at=todo] b { color: var(--sd-muted-ink); font-weight: 500; }
.tc-route li[data-at=now] { background: color-mix(in oklch, var(--sd-warn) 10%, transparent); }
.tc-route .w { color: var(--sd-warn); font-weight: 600; }
.tp-dot { inline-size: 8px; block-size: 8px; border-radius: 50%; border: 1px solid var(--sd-muted-ink); flex-shrink: 0; }
.tp-dot[data-at=done] { background: var(--sd-ok); border-color: var(--sd-ok); }
.tp-dot[data-at=now] { background: var(--sd-warn); border-color: var(--sd-warn); }
.tp-gate { display: flex; flex-direction: column; gap: 8px; padding: 16px; border: 1px solid color-mix(in oklch, var(--sd-warn) 45%, var(--border)); border-radius: 10px; background: var(--card); flex-shrink: 0; }
.tp-gate-h { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: 13px; font-weight: 600; color: var(--sd-warn); }
.tp-basis { margin-inline-start: auto; display: inline-flex; flex-wrap: wrap; gap: 4px 16px; font-weight: 400; color: var(--sd-muted-ink); }
.tp-basis code { color: var(--foreground); }
.tp-q { margin: 0; font-size: 16px; font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
.tp-full, .tp-sent a { align-self: flex-start; min-block-size: 24px; font-size: 13px; text-decoration: underline; text-underline-offset: 3px; }
.tp-sent { margin: 0; flex-shrink: 0; font-size: 13px; color: var(--foreground); }
.tp-sent b { color: var(--sd-ok); }
.tp-detail { flex: 1; min-block-size: 0; display: flex; flex-direction: column; gap: 8px; }
.tp-tabs { flex-shrink: 0; display: flex; gap: 8px; overflow-x: auto; padding-block-end: 8px; border-block-end: 1px solid var(--border); }
.tp-tab { flex: none; display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; padding-inline: 16px; border-radius: 6px; font-size: 14px; color: var(--sd-muted-ink); white-space: nowrap; }
.tp-back:hover, .tp-tab:hover { background: var(--muted); color: var(--foreground); }
.tp-tab[aria-current=page] { color: var(--foreground); font-weight: 600; background: color-mix(in oklch, var(--sd-warn) 12%, transparent); }
.tp-n { font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; }
```

4. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/v3/task/TaskPage.test.tsx src/v3/task/GateAnswer.test.tsx src/v3/task/Tabs.test.tsx && npx tsc --noEmit
```

Expected: 5 TaskPage tests pass, the 15 from Tasks 1–2 still pass, and tsc prints nothing.

5. Commit.

```
cd F:/ymlab/fankeel && git add station-ui/src/v3/task/TaskPage.tsx station-ui/src/v3/task/task.css station-ui/src/v3/task/index.ts station-ui/src/v3/task/TaskPage.test.tsx && git commit -m "feat(station-v3): the v3 task page with route, inline gate and tabs" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| The task page matches `mockup.html?frame=task`: the six-stage route with time and cost, the inline gate, and the tabs 經過｜改的檔｜diff｜對話｜派工｜花費. Each tab loads on open and scrolls inside its own box. | Task 3 (route, inline gate, tab strip), Task 2 (the six panels, each polled on open, `.tp-panel` overflow-y auto) |
| The gate page shows the question, options, plain lines, basis, typed answer, send, and the receipt of 已送出 and its time. It posts to `/answer`. | Task 1 (an answered gate or `null` shows only the receipt, from `lastAnswer` or `lastSent`); Task 3 does the same for the inline gate |
| Every v3 page at 1440×900 has no page scroll | Task 1 (`.gp3`), Task 3 (`.tp`): each root is `block-size: 100%; overflow: hidden` and panels scroll inside. The render check at 1440×900 belongs to group M (`v3-task`, `v3-gate`). |
| A task card and the list's first page each load ≤100 KB | Task 3 fetches only `/card` on open, and Task 2 fetches each tab on open. The size itself is C's payload and M's network log. |
