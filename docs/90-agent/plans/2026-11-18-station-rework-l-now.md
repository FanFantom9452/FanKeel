---
status: design-intent
last_verified: 2026-11-18
---

# 現在（Now）Implementation Plan — group L

**Goal:** 把首頁（Home）與進行中（Live）併成一頁「現在」，依急迫程度回答 §0 的三題，並讓 F1「回答等你的關卡」從現在 → 關卡頁 → 送出後回到現在、toast 可復原。
**Architecture:** 新的 `Now.tsx`（default export，K 的 `App.tsx` 把 `now` 指到它）畫四塊 KPI 磚與三張工具卡（卡在你身上、額度 5h、任務進度），全部由 `PageProps.data` 的純函式算出；送出後扣住的關卡放在 `GateDrawer.tsx` 的一份模組層 store（`useSyncExternalStore`），`GatePage` 送出時寫入、`Now` 讀它把卡先藏起來。舊的 `Home.tsx`、`Live.tsx` 這組不動、也不 import：`App.tsx` 改接 `Now` 與刪舊頁是 K Task 3（排在 L 之後）。
**Tech Stack:** station-ui：React 19.3.1、TypeScript 7.0.2（target ES2022）、vitest 5.1.0 + @testing-library/react 16.3.3（jsdom 31）、Tailwind 4.3.5、lucide-react 1.72.0、sonner 2.0.8；元件由 K 的 `Dash.tsx` 提供。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

Index: [2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md)（row L；depends on K, H2）。mockup：`.fankeel/build/2026-11-18-station-rework/mockup.html` 的 `now-kpi`、`now-card-blocked`、`now-card-quota`、`now-card-progress`、`screen-gate`。

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；以下取自 `.fankeel/map.md`（HEAD d33c7abd4）、`station-ui/package.json` 與既有測試。
- `station-ui/package.json`：devDependencies 全部釘死版本（`react 19.3.1`、`vitest 5.1.0`、`lucide-react 1.72.0`、`sonner 2.0.8`…）；**不加任何依賴**。
- station-ui 原始碼不出貨：`npm run build` 寫 `../assets/station-v2/{index.html,app.js,app.css}`，那是 group V 的事；這組不跑 build、不改 `assets/`。
- 測試：在 `station-ui/` 裡 `npx vitest run src/components/<File>.test.tsx`，只跑自己的測試檔；型別檢查 `npx tsc --noEmit`（`npm run check`）。
- 每個元件檔第一行是 `// station-ui/src/components/<File>.tsx — <它是什麼>` 的註解（既有檔一律如此）。
- 介面文字繁體中文；缺值畫 `Missing`（`—`，`aria-label="沒有資料"`），第一次讀到之前數字一律不寫 0（`Home.test.tsx:106`、`Live.test.tsx:99` 的既有規則）。
- 可點的東西在 coarse pointer 下至少 44px：`min-h-11` 或 `pointer-coarse:min-h-11`（`GatePage.test.tsx:368`）。
- `sessions[].usd`/`agentUsd` 沒算出時 serialize 寫 0 或缺：花費用 `lib/live.ts` 的 `costOf`，`null` 畫 `Missing`。
- 跨組名字只用 index `## 共用介面` 列的：`Dash.tsx` 的 `KpiTile`、`ToolCard`（K）、`PageKey` 的 `'now'`、`hrefOf`、`parseRoute`、`PageProps`（K）、`series`、`quota[].out5`、`sessions[].account`（H2）。
- plan 是 `status: design-intent`；落地後改 `current` 再歸檔。

## Risks

- `ToolCard.more` 是「看全部›」的 href（index `## 共用介面`）；K 落地的 `Dash.tsx` 若簽名不同，`tsc` 會在 Task 2 step 4 掛 — Task 2、3 — 先讀 K 落地的 `station-ui/src/components/Dash.tsx`。
- `Home.tsx`、`Live.tsx` 及其測試、`Live.css` 歸 K（K Task 3 刪），這組不碰；`Now.tsx`、`Now.test.tsx` 不 import `Home` 或 `Live`，所以 K Task 3 刪檔前後本組都過 `tsc` — Task 2 — 無需先查。
- `quota[].out5` 在 serialize 的位置是 `data.quota.accounts[i].out5`（index `## 共用介面` 的 serialize 欄位位置列）；H2 落地若不同，KPI 5h 的「用完」會畫成「重設前用不完」— Task 2 — 先讀 H2 落地後的 `lib/station.js` 確認。
- 本站耗時取 `sessions[].stages` 裡最後一個 `stage === s.stage` 的 `from`；serialize 若不帶進行中那一站，本站耗時畫 `—` — Task 3 — 先讀 `lib/station.js` `stages: s.stages.map` 那段（約 1210 行），確認進行中的站有沒有 `from`。
- 撞檔讀 `sessions[].claims`（serialize 已帶，`lib/station.js:1218`）；沒有撞檔時間，所以撞檔列右欄寫 session 數而非等了多久 — Task 2 — 無需先查。
- `GateDrawer.test.tsx` 不在本組 owns；Task 1 只在 `GateDrawer.tsx` 加 store，不動抽屜本體，它的測試照舊綠。

## Task 1: 關卡頁送出回「現在」、toast 可復原；扣住的關卡 store

**Files:**
- Modify: `station-ui/src/components/GateDrawer.tsx` — 加扣住關卡的模組層 store：`heldKey`、`holdGate`、`releaseGate`、`useHeld`
- Modify: `station-ui/src/components/GatePage.tsx` — 送出改成 toast（`HeldToast`）＋回現在；麵包屑從「現在」起；加「取消」；拿掉卡內的已送出狀態
- Test: `station-ui/src/components/GatePage.test.tsx`
- Read: `station-ui/src/lib/answer.js` — `sendHeld`、`HOLD_MS`
- Read: `station-ui/src/lib/route.ts` — K 的 `hrefOf`、`PageKey` 含 `'now'`
- Read: `station-ui/src/lib/model.js` — `gateOf`、`isWaiting`

**Interfaces:**
- Consumes: `PageKey` 的 `'now'`（K，`station-ui/src/lib/route.ts`）
- Produces: `station-ui/src/components/GateDrawer.tsx` `export const heldKey: (s: { id: string; gateAt?: unknown }) => string`、`export function holdGate(key: string): void`、`export function releaseGate(key: string): void`、`export function useHeld(): ReadonlySet<string>`

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests. In `station-ui/src/components/GatePage.test.tsx`, add under the imports:

```tsx
import type { ReactElement } from 'react';
import { toast } from 'sonner';
import { useHeld } from './GateDrawer';

vi.mock('sonner', () => ({ Toaster: () => null, toast: { custom: vi.fn(), success: vi.fn(), error: vi.fn(), dismiss: vi.fn() } }));
const toastOf = () => vi.mocked(toast.custom).mock.calls[0][0] as unknown as (id: number) => ReactElement;
function HeldProbe() {
  return <p data-probe>{[...useHeld()].join(',')}</p>;
}
```

   In `station-ui/src/components/GatePage.test.tsx`, change the `page` helper, `sendBtn` and the `beforeEach` mock reset to:

```tsx
const page = (o: { session?: Partial<Session>; reload?: () => void; go?: (h: string) => void; sessions?: Session[] } = {}) =>
  render(<GatePage data={{ sessions: o.sessions ?? [{ ...SESSION, ...o.session }], nonce: 'n1' }} load={LOAD} now={NOW}
    route={parseRoute('#/s/' + ID + '/gate')} go={o.go ?? (() => {})} reload={o.reload ?? (() => {})} openGate={() => {}} />);
const sendBtn = () => card().querySelector('[data-action="answer-send"]') as HTMLButtonElement | null;
```

   and in `beforeEach` replace `fetchMock.mockClear();` with `vi.clearAllMocks();`.

   In `station-ui/src/components/GatePage.test.tsx`, replace the tests titled `answer holds HOLD_MS with 復原 and a read-only board, then POSTs /answer and reloads` and `復原 inside the hold counts down, sends nothing and gives the form and the board back` with:

```tsx
  it('F1: 送出 goes back to 現在 with a 復原 toast, holds the card there, and POSTs /answer only after HOLD_MS', async () => {
    const reload = vi.fn(), go = vi.fn();
    page({ reload, go });
    const probe = render(<HeldProbe />);
    fireEvent.click(sendBtn()!);
    expect(go).toHaveBeenCalledWith(hrefOf('now'));
    expect(probe.container.textContent).toContain(ID + '@' + SESSION.gateAt);
    expect(render(toastOf()(1)).container.textContent).toContain('已送出「Go to Plan」');
    expect(answerCalls()).toHaveLength(0);
    await hold();
    expect(answerCalls()).toHaveLength(1);
    expect(bodyOf().get('nonce')).toBe('n1');
    expect(bodyOf().get('id')).toBe(ID);
    expect(JSON.parse(bodyOf().get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect(reload).toHaveBeenCalled();
    expect(vi.mocked(toast.success)).toHaveBeenCalled();
  });
  it('復原 on the toast inside the hold sends nothing, releases the card and returns to the gate page', async () => {
    const go = vi.fn();
    page({ go });
    const probe = render(<HeldProbe />);
    fireEvent.click(sendBtn()!);
    const t = render(toastOf()(1));
    fireEvent.click(t.container.querySelector('[data-action="undo"]')!);
    await hold();
    expect(answerCalls()).toHaveLength(0);
    expect(probe.container.textContent).not.toContain(ID + '@');
    expect(go).toHaveBeenLastCalledWith(hrefOf('gate', ID));
    expect(sendBtn()!.disabled).toBe(false);
    expect(board().getAttribute('data-readonly')).toBe('false');
  });
  it('the crumb starts at 現在, and 取消 goes back there without sending', () => {
    page();
    const crumb = document.querySelector('[data-block="gate-head"] nav')!;
    expect([...crumb.querySelectorAll('a')].map((a) => a.textContent + ' ' + a.getAttribute('href')))
      .toEqual(['現在 ' + hrefOf('now'), 'TODO 全表盤點 ' + hrefOf('session', ID)]);
    expect(card().querySelector('[data-action="gate-cancel"]')!.getAttribute('href')).toBe(hrefOf('now'));
    expect(answerCalls()).toHaveLength(0);
  });
```

   In `station-ui/src/components/GatePage.test.tsx`: delete the tests titled `once the hold fires with the POST still pending, the card says it cannot be taken back and offers no 復原` and `the 已送出 card stays when the next poll clears gateAt`. In `a digit picks the single question and Ctrl+Enter sends`, replace its last line with `expect(render(toastOf()(1)).container.textContent).toContain('已送出「再改設計」');`. In `a refusal puts the form back with why and next, and the board editable again`, add as its last line `expect(vi.mocked(toast.error)).toHaveBeenCalled();`. In `gives send, mic and undo a 44px touch height`, rename it `gives send, mic and 取消 a 44px touch height`, drop `async` and replace its last three lines with:

```tsx
    expect(card().querySelector('[data-action="gate-cancel"]')!.className).toContain('pointer-coarse:min-h-11');
```

2. Run `cd station-ui && npx vitest run src/components/GatePage.test.tsx` and watch the new and edited tests fail (`answer-send`, `gate-cancel`, `useHeld` do not exist yet).

3. Write the store. In `station-ui/src/components/GateDrawer.tsx`, change the react import to `import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';` and add below `useNarrow`:

```tsx
// F1：關卡整頁送出後扣住的關卡（id@gateAt，與 App 的 heldKey 同一條）。「現在」頁先不列它們，直到被復原、被拒，
// 或 station 不再以同一個 gateAt 列它。模組層一份，換頁之後還在。
const held = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;
const changed = () => {
  version += 1;
  listeners.forEach((f) => f());
};
export const heldKey = (s: { id: string; gateAt?: unknown }) => s.id + '@' + s.gateAt;
export function holdGate(key: string) {
  held.add(key);
  changed();
}
export function releaseGate(key: string) {
  if (held.delete(key)) changed();
}
export function useHeld(): ReadonlySet<string> {
  useSyncExternalStore((f) => {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, () => version);
  return held;
}
```

4. Write the page change. In `station-ui/src/components/GatePage.tsx`, replace the header comment and imports (lines 1–16) with:

```tsx
// station-ui/src/components/GatePage.tsx — 關卡整頁 #/s/<id>/gate（design F1，mockup.html screen-gate）。左欄是頁首、白板
// （Board）與報告，右欄 sticky 是回答卡：每題的選項、自己的答案、用講的、取消、送出。送出照 answer.js 的 sendHeld
// 先扣 HOLD_MS：關卡記進 GateDrawer 的扣住清單、回到「現在」，toast 上可以復原；時間到才 POST /answer，被拒就放回並說原因。
import { useEffect, useRef, useState } from 'react';
import type { Dispatch, KeyboardEvent, SetStateAction } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, CirclePause, Mic } from 'lucide-react';
import { Board } from '@/components/Board';
import type { BoardChange } from '@/components/Board';
import { HeldToast, heldKey, holdGate, releaseGate } from '@/components/GateDrawer';
import { Button } from '@/components/ui/button';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { gateOf, isWaiting } from '@/lib/model.js';
import type { Question, Session } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './GatePage.css';
```

   In `station-ui/src/components/GatePage.tsx`, delete the line `type Phase = …` (line 20). In `GatePage`, change the signature to `export function GatePage({ data, load, now, route, reload, go }: PageProps) {` and add `go={go}` to the `<GateScreen … />` element. Replace `GateScreen` from its signature down to the end of `undo` (lines 288–335) with:

```tsx
function GateScreen({ s, now, nonce, reload, go }: { s: GateSession; now: number; nonce?: string; reload(): void; go(hash: string): void }) {
  const gate = gateOf([s], s.id, now);
  const qs = gate ? gate.questions : [];
  const waiting = isWaiting(s);
  const [picks, setPicks] = useState<Picks>(() => Object.fromEntries(qs.map((q, i) => [i, q.multiSelect ? [] : optionsOf(q).slice(0, 1).map((o) => o.label)])));
  const [free, setFree] = useState('');
  const [changes, setChanges] = useState<BoardChange[]>([]);
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<{ why: string; next: string } | null>(null);
  const mic = useMic(free, setFree);
  const got = useDetail(s.id);

  useEffect(() => setFree((f) => markLine(f, changes.filter((c) => c.kind === MARK_KIND))), [changes]);

  const answers = answersOf(qs, picks, free);
  const short = shortOf(qs, picks);
  const send = () => {
    if (!gate || !answers || sending) return;
    const key = heldKey(s);
    setRefusal(null);
    setSending(true);
    sendHeld({ gate, answers, short, nonce }, {
      fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
      setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
      clearTimeout: (t: number) => window.clearTimeout(t),
      notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') {
          holdGate(key);
          toast.custom((t) => (
            <HeldToast short={short} task={s.task ?? null} seconds={HOLD_MS / 1000}
              onUndo={() => {
                if (p.cancel && p.cancel()) {
                  releaseGate(key);
                  setSending(false);
                  go(hrefOf('gate', s.id));
                }
                toast.dismiss(t);
              }}
              onDismiss={() => toast.dismiss(t)} />
          ), { duration: HOLD_MS });
          go(hrefOf('now'));
        } else if (kind === 'sent') {
          toast.success('「' + short + '」送到了', { description: (s.task || s.id.slice(0, 8)) + ' 會接著做' });
          reload();
        } else {
          releaseGate(key);
          setSending(false);
          setRefusal({ why: p.why ?? '沒有送出', next: p.next ?? '' });
          toast.error(p.why ?? '沒有送出', { description: p.next });
        }
      },
    });
  };
```

   In `station-ui/src/components/GatePage.tsx`: in `onKey` change `|| phase.kind !== 'form') return;` to `|| sending) return;`; change `const readOnly = !waiting || phase.kind !== 'form';` to `const readOnly = !waiting || sending;`. Replace the send `<Button data-action="answer" …>…</Button>` in the footer with:

```tsx
        <span className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" className="pointer-coarse:min-h-11"><a href={hrefOf('now')} data-action="gate-cancel">取消</a></Button>
          <Button data-action="answer-send" aria-describedby="gq-attach" disabled={!answers || sending} onClick={send} className="min-w-0 whitespace-normal pointer-coarse:min-h-11">
            {!answers ? '每一題選一個答案才能送出' : qs.length === 1 ? '送出「' + short + '」' : '送出 ' + qs.length + ' 個答案'}
          </Button>
        </span>
```

   In `station-ui/src/components/GatePage.tsx`, replace the `<section data-block="gate-card" …>…</section>` and the `<ChangeList … />` line in the rail with:

```tsx
          <section data-block="gate-card" data-state={sending ? 'sent' : gate ? undefined : waiting ? 'elsewhere' : 'idle'} aria-labelledby="gate-h" className="gp-card">
            {form || <NoAnswer waiting={waiting} id={s.id} />}
          </section>
          <ChangeList changes={changes} sent={sending} />
```

   In `station-ui/src/components/GatePage.tsx`, replace the `<nav aria-label="位置" …>…</nav>` in `GateHead` with the mockup's crumb (現在 › 任務 › 關卡):

```tsx
      <nav aria-label="位置" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <a href={hrefOf('now')} className={crumb}>現在</a><span aria-hidden="true">›</span>
        <a href={hrefOf('session', s.id)} dir="auto" className={crumb}>{task}</a><span aria-hidden="true">›</span>
        <span aria-current="page">關卡</span>
      </nav>
```

   Delete the `Sent` function (lines 472–494) whole; nothing calls it any more.

5. Run `cd station-ui && npx vitest run src/components/GatePage.test.tsx` and `npx vitest run src/components/GateDrawer.test.tsx`, then `npx tsc --noEmit`; all pass.

6. Commit: `station-ui: gate page sends back to 現在 with an undo toast (F1)`.

## Task 2: 「現在」頁 — KPI 四磚與「卡在你身上」

**Files:**
- Modify: `station-ui/src/components/Now.tsx` — 新檔：`Now` default export、`blockedOf`、`quotaOf`、`inUseOf`、`when`、KPI 磚、卡在你身上卡
- Test: `station-ui/src/components/Now.test.tsx`
- Read: `station-ui/src/components/Dash.tsx` — K 的 `KpiTile`、`ToolCard`
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`
- Read: `station-ui/src/lib/live.ts` — `clock`、`dur`、`lastOf`、`ms`、`usdText`、`LiveSession`
- Read: `station-ui/src/lib/fetch.ts` — `postForm`
- Read: `station-ui/src/lib/model.js` — `isWaiting`
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`parseRoute`、`PageProps`
- Read: `lib/station.js` — `quota.accounts[].out5`、`series` 的位置（見 Risks）

**Interfaces:**
- Consumes: `KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] })`、`ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`（K）；station data `series: { days: string[], landed: number[], usd: number[], sessions: number[] }`、`quota[].out5: number | null`、`sessions[].account`（H2）；`heldKey`、`useHeld`（Task 1）
- Produces: `station-ui/src/components/Now.tsx` `export default function Now(p: PageProps): JSX.Element`；`export type NowSession`；`export function blockedOf(sessions: NowSession[], now: number, held: ReadonlySet<string>): Blocked[]`；`export function quotaOf(data: PageProps['data'], now: number): Quota[]`；`export function inUseOf(sessions: NowSession[], qs: Quota[]): Quota | null`；`export const nameOf: (s: NowSession) => string`；`export const when: (t: number, now: number) => string`

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. Create `station-ui/src/components/Now.test.tsx`:

```tsx
// station-ui/src/components/Now.test.tsx — 「現在」（design §0、F1，mockup.html now-*）：KPI 四磚、卡在你身上、額度、任務進度。
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { postForm } from '@/lib/fetch';
import { hrefOf, parseRoute } from '@/lib/route';
import { heldKey, holdGate, releaseGate } from './GateDrawer';
import Now, { blockedOf, inUseOf, quotaOf } from './Now';
import type { NowSession } from './Now';

vi.mock('@/lib/fetch', () => ({ postForm: vi.fn() }));
const post = vi.mocked(postForm);
const MIN = 60e3;
const NOW = new Date(2026, 10, 18, 14, 2).getTime();
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const S = (o: Partial<NowSession>): NowSession => ({
  id: 'aaaaaaaa-0001', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ROUTE,
  started: NOW - 90 * MIN, updated: NOW - MIN, usd: 1.5, agentUsd: 0.5, ...o,
});
type L = { loading: boolean; hasData: boolean; error: null; readAt: number | null };
const LOAD: L = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(sessions: NowSession[], extra: Record<string, unknown> = {}, load: L = LOAD) {
  const props = { data: { sessions, nonce: 'n1', ...extra }, load, now: NOW, route: parseRoute('#/now'), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Now {...props} />), props };
}
const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`) as HTMLElement;
const GATES = [S({ id: 'g1', task: '週報改讀 token', gateAt: NOW - 48 * MIN }), S({ id: 'g2', task: '把 groupsOf 拆三組', gateAt: NOW - 72 * MIN })];
const QUOTA = { accounts: [
  { key: 'k1', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: at(18, 14), v: 20 }, { from: at(18, 14), to: NOW, v: 38 }] }],
    forecast: { pct: 65, resets: at(21, 9), out: at(19, 22) }, out5: at(18, 17, 40) },
  { key: 'k2', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: NOW, v: 8 }] }], forecast: { pct: 29, resets: at(21, 9), out: null }, out5: null },
] };
beforeEach(() => post.mockReset());

describe('Now — 卡在你身上 (F1)', () => {
  it('orders gates longest-waiting first, then files two running sessions claim, then one row for every stopped session', () => {
    const rows = blockedOf([...GATES, S({ id: 'c1', task: 'A', claims: ['lib/station.js'] }), S({ id: 'c2', task: 'B', claims: ['lib/station.js', 'x.js'] }),
      S({ id: 's1', state: 'stale', task: '舊', updated: NOW - 180 * MIN, started: NOW - 200 * MIN, claims: ['x.js'] })], NOW, new Set());
    expect(rows.map((r) => r.kind)).toEqual(['gate', 'gate', 'clash', 'stop']);
    expect(rows[0]).toMatchObject({ id: 'g2', waitedMs: 72 * MIN, meta: 'fankeel · build' });
    expect(rows[2]).toMatchObject({ file: 'lib/station.js', holders: [{ id: 'c1', task: 'A' }, { id: 'c2', task: 'B' }] });
    expect(rows[3]).toMatchObject({ oldest: '舊', idleMs: 180 * MIN });
  });
  it('done when: 回答 opens the gate page, the longest-waiting one solid; a held gate leaves the card', () => {
    const { container, props } = draw(GATES);
    const answer = [...block(container, 'now-card-blocked').querySelectorAll('[data-action="answer"]')];
    expect(answer).toHaveLength(2);
    expect(answer[0].className).toContain('bg-primary');
    expect(answer[1].className).not.toContain('bg-primary');
    fireEvent.click(answer[0]);
    expect(props.go).toHaveBeenCalledWith(hrefOf('gate', 'g2'));
    act(() => holdGate(heldKey(GATES[1])));
    expect(block(container, 'now-card-blocked').querySelectorAll('[data-action="answer"]')).toHaveLength(1);
    act(() => releaseGate(heldKey(GATES[1])));
    expect(block(container, 'now-card-blocked').querySelectorAll('[data-action="answer"]')).toHaveLength(2);
  });
  it('lists at most five rows and counts every one', () => {
    const many = Array.from({ length: 7 }, (_, i) => S({ id: 'w' + i, task: 't' + i, gateAt: NOW - (i + 1) * MIN }));
    const card = block(draw(many).container, 'now-card-blocked');
    expect(card.querySelectorAll('li[data-kind]')).toHaveLength(5);
    expect(card.textContent).toContain('7');
  });
  it('清掉這 N 個 posts /clear for each stopped session, says how many went and reloads', async () => {
    post.mockResolvedValue({ ok: true, data: '{"ok":true}' });
    const { container, props } = draw([S({ id: 's1', state: 'stale' }), S({ id: 's2', state: 'stale', root: 'F:/q' })]);
    const btn = block(container, 'now-card-blocked').querySelector('[data-action="clear-stale"]')!;
    expect(btn.textContent).toBe('清掉這 2 個');
    await act(async () => { fireEvent.click(btn); });
    expect(post.mock.calls).toEqual([['/clear', { root: 'F:/r', id: 's1', nonce: 'n1' }], ['/clear', { root: 'F:/q', id: 's2', nonce: 'n1' }]]);
    await waitFor(() => expect(container.querySelector('[data-clear-said]')!.textContent).toBe('清掉 2 個停了的 session；全部清單裡仍查得到。'));
    expect(props.reload).toHaveBeenCalled();
  });
  it('with nothing on you the card says so', () => {
    expect(block(draw([S({})]).container, 'now-card-blocked').querySelector('[data-state="empty"]')!.textContent).toContain('沒有在等你的');
  });
});

describe('Now — KPI 四磚', () => {
  it('等你 counts gates, the longest wait and the stopped ones', () => {
    const k = block(draw([...GATES, S({ id: 's1', state: 'stale' })]).container, 'now-kpi').textContent;
    for (const t of ['2 個關卡', '最久 1 時 12 分', '另有 1 個停了']) expect(k).toContain(t);
  });
  it('5h and 7d read the account in use: what is left, when it runs out, when it resets', () => {
    const k = block(draw([S({ account: 'k1' })], { quota: QUOTA }).container, 'now-kpi').textContent;
    for (const t of ['剩 62%', '約 17:40 用完', '18:00 重設', '剩 35%', '約週四 22:00 用完', '週六 09:00 重設']) expect(k).toContain(t);
  });
  it("今日落地 is today's count, its cost per landing and yesterday's", () => {
    const series = { days: ['2026-11-17', '2026-11-18'], landed: [5, 3], usd: [40, 28.2], sessions: [9, 6] };
    expect(block(draw([], { series }).container, 'now-kpi').textContent).toMatch(/3 件.*每件 \$9\.40.*昨天 5 件/);
  });
  it('before the first read every tile is a dash, never 0', () => {
    const k = block(draw([], {}, { loading: true, hasData: false, error: null, readAt: null }).container, 'now-kpi').textContent!;
    expect(k).not.toContain('0 個關卡');
    expect(k.match(/—/g)!.length).toBeGreaterThanOrEqual(4);
  });
  it('quotaOf: a closed 5h window is no reading; inUseOf falls back to the first account that has one', () => {
    const qs = quotaOf({ sessions: [], quota: { accounts: [{ key: 'old', windows: [{ end: NOW - MIN, steps: [{ from: 0, to: 1, v: 50 }] }] }, ...QUOTA.accounts] } }, NOW);
    expect(qs.map((q) => q.left5)).toEqual([null, 62, 92]);
    expect(qs.map((q) => q.name)).toEqual(['帳號 1', '帳號 2', '帳號 3']);
    expect(inUseOf([], qs)!.key).toBe('k1');
  });
});
```

2. Run `cd station-ui && npx vitest run src/components/Now.test.tsx` and watch it fail: the Now module does not exist yet.

3. Write `station-ui/src/components/Now.tsx`:

```tsx
// station-ui/src/components/Now.tsx — 「現在」（design §0、F1；mockup.html 的 now-kpi 與 now-card-*）：首頁與進行中併成一頁。
// 依急迫程度回答三題：有沒有事卡在我身上（關卡 → 撞檔 → 停了）、額度今天夠不夠、任務進度怎樣。
// 上面四塊 KPI 磚，下面工具卡；卡在你身上最多 5 列，其餘進「看全部」。
import { useState } from 'react';
import { CircleAlert, Hourglass, Pause, Trash2 } from 'lucide-react';
import { BlockState } from '@/components/BlockState';
import { KpiTile, ToolCard } from '@/components/Dash';
import { heldKey, useHeld } from '@/components/GateDrawer';
import { Button } from '@/components/ui/button';
import { postForm } from '@/lib/fetch';
import { clock, dur, lastOf, ms, usdText } from '@/lib/live';
import type { LiveSession } from '@/lib/live';
import { isWaiting } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';

type Stage = { stage: string; from: number; to?: number | null; waited?: number | null };
export type NowSession = LiveSession & { claims?: string[]; stages?: Stage[] | null; account?: string | null };
type Series = { days: string[]; landed: number[]; usd: number[]; sessions: number[] };
type Step = { from: number; to: number; v: number };
type QAcc = { key: string; windows?: { end: number; steps: Step[] }[]; forecast?: { pct: number | null; resets: number | null; out: number | null } | null; out5?: number | null };
export type Blocked =
  | { kind: 'gate'; id: string; task: string; meta: string; waitedMs: number }
  | { kind: 'clash'; file: string; holders: { id: string; task: string }[] }
  | { kind: 'stop'; list: NowSession[]; oldest: string; idleMs: number };
type Gate = Extract<Blocked, { kind: 'gate' }>;
type Stop = Extract<Blocked, { kind: 'stop' }>;
export type Quota = {
  key: string; name: string; left5: number | null; out5: number | null; reset5: number | null; steps5: Step[];
  left7: number | null; out7: number | null; reset7: number | null;
};

const ROWS = 5;
const WD = '日一二三四五六';
export const nameOf = (s: NowSession) => s.task || s.id.slice(0, 8);
/** 今天的寫「今天 21:00」，其他天寫「週四 22:00」（mockup now-7d:out）。 */
export const when = (t: number, now: number) =>
  (new Date(t).toDateString() === new Date(now).toDateString() ? '今天 ' : '週' + WD[new Date(t).getDay()] + ' ') + clock(t);
const pctText = (n: number) => Math.round(n) + '%';
const toneOf = (left: number | null): 'ok' | 'warn' | 'bad' | undefined => (left === null ? undefined : left < 20 ? 'bad' : left < 50 ? 'warn' : 'ok');
const line = (...xs: (string | false | null)[]) => xs.filter(Boolean).join(' · ') || undefined;
const lastIn = <T,>(xs: T[] | undefined): T | undefined => (xs && xs.length ? xs[xs.length - 1] : undefined);

/** 卡在你身上：關卡（等最久的在前）→ 兩個以上在跑的 session 宣告同一個檔 → 停了沒收（併成一列）。held 裡的關卡剛送出，先不列。 */
export function blockedOf(sessions: NowSession[], now: number, held: ReadonlySet<string>): Blocked[] {
  const gates: Gate[] = sessions.filter((s) => isWaiting(s) && !held.has(heldKey(s)))
    .map((s) => ({ kind: 'gate' as const, id: s.id, task: nameOf(s), meta: [s.project, s.stage].filter(Boolean).join(' · '), waitedMs: Math.max(0, now - (ms(s.gateAt) || now)) }))
    .sort((a, b) => b.waitedMs - a.waitedMs);
  const by = new Map<string, NowSession[]>();
  for (const s of sessions) if (s.state === 'live') for (const f of new Set(s.claims ?? [])) by.set(f, [...(by.get(f) ?? []), s]);
  const clashes = [...by].filter(([, h]) => h.length > 1)
    .map(([file, h]) => ({ kind: 'clash' as const, file, holders: h.map((x) => ({ id: x.id, task: nameOf(x) })) }));
  const stale = sessions.filter((s) => s.state === 'stale' && !isWaiting(s)).sort((a, b) => lastOf(a) - lastOf(b));
  const stop: Stop[] = stale.length ? [{ kind: 'stop', list: stale, oldest: nameOf(stale[0]), idleMs: Math.max(0, now - lastOf(stale[0])) }] : [];
  return [...gates, ...clashes, ...stop];
}

/** 機器 profile 的 station.accounts（`key=名字;…`）；沒取名的帳號叫「帳號 N」。 */
function namesOf(data: PageProps['data']): Record<string, string> {
  const raw = (data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values?.['station.accounts'];
  return Object.fromEntries(String(raw ?? '').split(';').map((p) => p.split('=')).filter((p) => p.length === 2 && p[0].trim()).map(([k, v]) => [k.trim(), v.trim()]));
}

/** 每個帳號：5h 只看還開著的窗（最後一步的已用 %），7d 讀 lib/quota.js forecast，5h 用完時刻是 H2 的 out5。 */
export function quotaOf(data: PageProps['data'], now: number): Quota[] {
  const names = namesOf(data);
  const list = (data?.quota as { accounts?: QAcc[] } | undefined)?.accounts ?? [];
  return list.map((a, i) => {
    const w = lastIn(a.windows);
    const open = w && w.end > now ? w : undefined;
    const last = lastIn(open?.steps);
    const f = a.forecast ?? null;
    return {
      key: a.key, name: names[a.key] || '帳號 ' + (i + 1),
      left5: last ? Math.max(0, 100 - last.v) : null, out5: typeof a.out5 === 'number' ? a.out5 : null, reset5: open ? open.end : null, steps5: open?.steps ?? [],
      left7: f && typeof f.pct === 'number' ? Math.max(0, 100 - f.pct) : null, out7: f?.out ?? null, reset7: f?.resets ?? null,
    };
  });
}

/** 「使用中」：最近有動靜、還在跑的 session 的帳號（sessions[].account）；沒有就取第一個有 5h 讀數的。 */
export function inUseOf(sessions: NowSession[], qs: Quota[]): Quota | null {
  const s = sessions.filter((x) => x.state === 'live' && x.account).sort((a, b) => lastOf(b) - lastOf(a))[0];
  return qs.find((q) => q.key === s?.account) ?? qs.find((q) => q.left5 !== null) ?? qs[0] ?? null;
}

function Kpis({ has, blocked, use, series, now }: { has: boolean; blocked: Blocked[]; use: Quota | null; series: Series | null; now: number }) {
  const gates = blocked.filter((b): b is Gate => b.kind === 'gate');
  const stop = blocked.find((b): b is Stop => b.kind === 'stop');
  const n = series ? series.days.length : 0;
  const today = series && n ? series.landed[n - 1] : null;
  const spent = series && n ? series.usd[n - 1] : null;
  const yest = series && n > 1 ? series.landed[n - 2] : null;
  const none = has ? '讀不到額度' : undefined;
  return (
    <div data-block="now-kpi" role="group" aria-label="現在的四個數字：等你、5h 額度、7d 額度、今日落地" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <KpiTile label="等你" value={has ? gates.length + ' 個關卡' : '—'} emphasis={gates.length > 0}
        sub={has ? line(gates.length > 0 && '最久 ' + dur(gates[0].waitedMs), stop !== undefined && '另有 ' + stop.list.length + ' 個停了') : undefined} />
      <KpiTile label="5h 額度" value={use && use.left5 !== null ? '剩 ' + pctText(use.left5) : '—'} tone={toneOf(use ? use.left5 : null)}
        sub={!use ? none : line(use.left5 !== null && (use.out5 !== null ? '約 ' + clock(use.out5) + ' 用完' : '重設前用不完'), use.reset5 !== null && clock(use.reset5) + ' 重設')} />
      <KpiTile label="7d 額度" value={use && use.left7 !== null ? '剩 ' + pctText(use.left7) : '—'} tone={toneOf(use ? use.left7 : null)}
        sub={!use ? none : line(use.left7 !== null && (use.out7 !== null ? '約' + when(use.out7, now) + ' 用完' : '重設前用不完'), use.reset7 !== null && when(use.reset7, now) + ' 重設')} />
      <KpiTile label="今日落地" value={today === null ? '—' : today + ' 件'} spark={series ? series.landed : undefined}
        sub={today === null ? undefined : line('每件 ' + (today > 0 && spent !== null ? usdText(spent / today) : '—'), yest !== null && '昨天 ' + yest + ' 件')} />
    </div>
  );
}

const ROW = 'grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-1 border-b py-2 text-sm last:border-b-0';
const BTN = 'h-auto min-h-8 whitespace-normal pointer-coarse:min-h-11';

function BlockedCard({ rows, load, nonce, reload, go }: { rows: Blocked[]; load: PageProps['load']; nonce: string; reload(): void; go(hash: string): void }) {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const lead = rows.findIndex((r) => r.kind === 'gate');
  // 一個一個清（scripts/station.js 的 /clear 一次一個）；被拒的不強制，留給 Sessions 頁說原因。
  async function clear(list: NowSession[]) {
    setBusy(true);
    let done = 0;
    for (const s of list) if ((await postForm('/clear', { root: s.root, id: s.id, nonce })).ok) done += 1;
    setBusy(false);
    setSaid(done === list.length ? `清掉 ${done} 個停了的 session；全部清單裡仍查得到。` : `清掉 ${done} 個，${list.length - done} 個沒清掉：到 Sessions 看原因。`);
    reload();
  }
  return (
    <ToolCard title="卡在你身上" count={rows.length} more={hrefOf('sessions')} block="now-card-blocked">
      <BlockState load={load} empty={rows.length === 0} emptyText="沒有在等你的。關卡、撞檔和停了的 session 會排在這裡，等最久的在最上面。" rows={1}>
        <ul aria-label="卡在你身上的事：先關卡，再撞檔，再停了的 session；同一類等最久的在最上面" className="flex flex-col">
          {rows.slice(0, ROWS).map((r, i) => (
            <li key={r.kind === 'gate' ? r.id : r.kind === 'clash' ? 'c:' + r.file : 'stop'} data-kind={r.kind} className={ROW}>
              {r.kind === 'gate' ? (
                <>
                  <Pause className="size-4" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span dir="auto" className="break-words font-medium">{r.task}</span>
                    <span dir="auto" className="text-xs text-muted-foreground">關卡{r.meta && ' · ' + r.meta}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground"><span className="sr-only">等了 </span>{dur(r.waitedMs)}</span>
                  <Button size="sm" variant={i === lead ? 'default' : 'outline'} data-action="answer" className={BTN} onClick={() => go(hrefOf('gate', r.id))}>
                    回答<span className="sr-only">「{r.task}」</span>
                  </Button>
                </>
              ) : r.kind === 'clash' ? (
                <>
                  <CircleAlert className="size-4 text-sd-warn" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span className="break-words"><code dir="ltr" className="font-mono">{r.file}</code> 有不只一個 session 在改</span>
                    <span dir="auto" className="text-xs text-muted-foreground">撞檔 · {r.holders.map((h) => h.task).join('、')}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">{r.holders.length} 個 session</span>
                  <Button asChild size="sm" variant="outline" className={BTN}><a href={hrefOf('session', r.holders[0].id)} data-action="open-clash">看是誰在改</a></Button>
                </>
              ) : (
                <>
                  <Hourglass className="size-4 text-sd-warn" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span><span className="tabular-nums">{r.list.length}</span> 個 session 停了沒收</span>
                    <span dir="auto" className="text-xs text-muted-foreground">停了 · 最久的是 {r.oldest}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground"><span className="sr-only">停了 </span>{dur(r.idleMs)}</span>
                  <Button size="sm" variant="outline" data-action="clear-stale" disabled={busy} aria-busy={busy || undefined} className={BTN} onClick={() => void clear(r.list)}>
                    <Trash2 aria-hidden="true" />{busy ? '清除中…' : '清掉這 ' + r.list.length + ' 個'}
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      </BlockState>
      <p role="status" data-clear-said className={said ? 'text-sm text-muted-foreground' : 'sr-only'}>{said}</p>
    </ToolCard>
  );
}

export default function Now({ data, load, now, reload, go }: PageProps) {
  const held = useHeld();
  const sessions = (data?.sessions ?? []) as NowSession[];
  const blocked = blockedOf(sessions, now, held);
  const qs = quotaOf(data, now);
  const use = inUseOf(sessions, qs);
  const series = (data?.series as Series | undefined) ?? null;
  return (
    <div data-block="now-page" className="flex flex-col gap-6">
      <h1 className="sr-only">現在</h1>
      <Kpis has={load.hasData} blocked={blocked} use={use} series={series} now={now} />
      <div data-block="now-cards" className="grid gap-6 xl:grid-cols-2">
        <BlockedCard rows={blocked} load={load} nonce={typeof data?.nonce === 'string' ? data.nonce : ''} reload={reload} go={go} />
      </div>
    </div>
  );
}
```

4. Run `cd station-ui && npx vitest run src/components/Now.test.tsx`, then `npx tsc --noEmit`; both pass. Leave `Home.tsx` and `Live.tsx` as they are; K Task 3 removes them.

5. Commit: `station-ui: 現在 page — KPI tiles and 卡在你身上 (§0, F1)`.

## Task 3: 「現在」頁 — 額度 5h 卡與任務進度卡

**Files:**
- Modify: `station-ui/src/components/Now.tsx` — 加 `mediansOf`、`progressOf`、`QuotaCard`（走勢＋預估線、各帳號）、`ProgressCard`（全列、卡內捲），放進卡片格
- Test: `station-ui/src/components/Now.test.tsx`
- Read: `station-ui/src/components/Dash.tsx` — `ToolCard` 的 `scroll`
- Read: `station-ui/src/components/BlockState.tsx` — `Missing`、`BlockState`
- Read: `station-ui/src/lib/live.ts` — `costOf`、`places`
- Read: `lib/station.js` — `stages: s.stages.map` 進行中那一站有沒有 `from`（Risks）

**Interfaces:**
- Consumes: `NowSession`、`Quota`、`quotaOf`、`inUseOf`、`nameOf`（Task 2）；`ToolCard`（K）
- Produces: `station-ui/src/components/Now.tsx` `export type Progress = { s: NowSession; need: 'wait' | 'run' | 'quiet'; spentMs: number | null; median: number | null; over: boolean }`；`export function mediansOf(sessions: NowSession[]): Map<string, number>`；`export function progressOf(sessions: NowSession[], now: number): Progress[]`

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests. In `station-ui/src/components/Now.test.tsx`, change the import from the Now module to `import Now, { blockedOf, inUseOf, progressOf, quotaOf } from './Now';` and append:

```tsx
describe('Now — 額度 5h 與任務進度', () => {
  it('the quota card lists every account, marks the one in use and draws its projection to 100%', () => {
    const card = block(draw([S({ account: 'k1' })], { quota: QUOTA }).container, 'now-card-quota');
    expect([...card.querySelectorAll('tbody tr')].map((r) => r.textContent)).toEqual(['帳號 1使用中62%35%約 17:40 用完', '帳號 292%71%重設前用不完']);
    expect(card.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toBe('帳號 1 這個 5 小時窗已用 38%，照最近 1 小時的速度約 17:40 用到 100%，18:00 重設');
    expect(card.querySelector('[data-proj]')).not.toBeNull();
  });
  it('progressOf: medians come from finished stages; a task over its median goes first', () => {
    const done = { stage: 'build', from: NOW - 1000 * MIN, to: NOW - 990 * MIN, waited: 0 };
    const rows = progressOf([
      S({ id: 'r1', stages: [{ stage: 'build', from: NOW - 3 * MIN }] }),
      S({ id: 'r2', stages: [done, { stage: 'build', from: NOW - 44 * MIN }] }),
      S({ id: 'q1', stage: 'plan', updated: NOW - 30 * MIN, started: NOW - 40 * MIN }),
      S({ id: 'w1', gateAt: NOW - MIN }),
      S({ id: 'd1', state: 'down' }),
    ], NOW);
    expect(rows.map((r) => [r.s.id, r.need, r.over])).toEqual([['r2', 'run', true], ['r1', 'run', false], ['q1', 'quiet', false], ['w1', 'wait', false]]);
    expect(rows[0]).toMatchObject({ spentMs: 44 * MIN, median: 10 * MIN });
  });
  it('the progress card lists every task with no cap: route, time against median, cost; a down session is not a task', () => {
    const list = Array.from({ length: 15 }, (_, i) => S({ id: 'p' + i, task: 't' + i }));
    const card = block(draw([...list, S({ id: 'gone', state: 'down' })]).container, 'now-card-progress');
    expect(card.querySelectorAll('tbody tr')).toHaveLength(15);
    const first = card.querySelector('tbody tr')!;
    expect(first.querySelector('[data-route]')!.getAttribute('aria-label')).toBe('第 4 站，共 6 站：survey（完成）、design（完成）、plan（完成）、build（目前）、verify、land');
    expect(first.textContent).toContain('$2.00');
    expect(first.querySelector('a')!.getAttribute('href')).toBe(hrefOf('session', 'p0'));
  });
  it('an over-median row carries the warning, spoken as well as drawn', () => {
    const done = { stage: 'build', from: NOW - 1000 * MIN, to: NOW - 990 * MIN };
    const row = block(draw([S({ stages: [done, { stage: 'build', from: NOW - 44 * MIN }] })]).container, 'now-card-progress').querySelector('tr[data-over]')!;
    expect(row.textContent).toContain('超過這站的中位，44 分 / 10 分');
  });
});
```

2. Run `cd station-ui && npx vitest run src/components/Now.test.tsx` and watch the four new tests fail.

3. Write the cards. In `station-ui/src/components/Now.tsx`, change three import lines to:

```tsx
import { Activity, CircleAlert, Hourglass, Pause, Trash2, TriangleAlert } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { clock, costOf, dur, lastOf, ms, places, usdText } from '@/lib/live';
```

   In `station-ui/src/components/Now.tsx`, add above `export default function Now`:

```tsx
export type Progress = { s: NowSession; need: 'wait' | 'run' | 'quiet'; spentMs: number | null; median: number | null; over: boolean };
const QUIET = 10 * 60e3;
const FIVE_H = 5 * 3600e3;
const mid = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

/** 每一站做事時間的中位：頭尾都有計時的停留，扣掉等你的時間（Project.tsx stageMedians 的同一條）。 */
export function mediansOf(sessions: NowSession[]): Map<string, number> {
  const by = new Map<string, number[]>();
  for (const s of sessions) {
    for (const x of s.stages ?? []) {
      if (!x || typeof x.from !== 'number' || typeof x.to !== 'number' || !(x.to > x.from)) continue;
      by.set(x.stage, [...(by.get(x.stage) ?? []), x.to - x.from - Math.min(Math.max(x.waited ?? 0, 0), x.to - x.from)]);
    }
  }
  return new Map([...by].map(([g, xs]) => [g, mid(xs)]));
}

/** 任務進度：每個沒結束的 session 一列；本站耗時從這一站最後一次開始算；超過中位的排最上面，同類耗時久的在前。 */
export function progressOf(sessions: NowSession[], now: number): Progress[] {
  const med = mediansOf(sessions);
  return sessions.filter((s) => s.state === 'live' || s.state === 'stale' || isWaiting(s)).map((s): Progress => {
    const cur = [...(s.stages ?? [])].reverse().find((x) => x && x.stage === s.stage);
    const spentMs = cur && typeof cur.from === 'number' ? Math.max(0, now - cur.from) : null;
    const median = s.stage ? med.get(s.stage) ?? null : null;
    const need = isWaiting(s) ? 'wait' : s.state === 'stale' || now - lastOf(s) > QUIET ? 'quiet' : 'run';
    return { s, need, spentMs, median, over: spentMs !== null && median !== null && spentMs > median };
  }).sort((a, b) => Number(b.over) - Number(a.over) || (b.spentMs ?? -1) - (a.spentMs ?? -1));
}

const outText = (q: Quota) =>
  q.left5 === null ? '沒有 5h 讀數' : q.left5 <= 0 ? '已用完' + (q.reset5 !== null ? '，' + clock(q.reset5) + ' 重設' : '') : q.out5 !== null ? '約 ' + clock(q.out5) + ' 用完' : '重設前用不完';

/** 使用中帳號這個 5h 窗：已用的階梯線，加照最近 1 小時速度推到 100% 的虛線（H2 的 out5）。 */
function QuotaPlot({ q, now }: { q: Quota; now: number }) {
  const lastStep = q.steps5[q.steps5.length - 1];
  if (q.reset5 === null || q.left5 === null || !lastStep) return null;
  const end = q.reset5, t0 = end - FIVE_H;
  const x = (t: number) => ((Math.min(Math.max(t, t0), end) - t0) / FIVE_H) * 300;
  const y = (v: number) => 100 - Math.min(100, Math.max(0, v));
  const pts = [...q.steps5.flatMap((p) => [[x(p.from), y(p.v)], [x(p.to), y(p.v)]]), [x(now), y(lastStep.v)]];
  const used = 100 - q.left5;
  const label = `${q.name} 這個 5 小時窗已用 ${Math.round(used)}%` + (q.out5 !== null ? `，照最近 1 小時的速度約 ${clock(q.out5)} 用到 100%` : '') + `，${clock(end)} 重設`;
  return (
    <figure data-plot className="flex flex-col gap-1">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label={label} className="h-24 w-full text-foreground">
        <line x1="0" y1="0" x2="300" y2="0" stroke="currentColor" strokeOpacity="0.2" vectorEffect="non-scaling-stroke" />
        <polyline data-used points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {q.out5 !== null && (
          <line data-proj x1={x(now)} y1={y(used)} x2={x(q.out5)} y2="0" stroke="currentColor" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" className="text-muted-foreground" />
        )}
      </svg>
      <figcaption className="flex justify-between text-xs text-muted-foreground"><span>{clock(t0)}</span><span>{clock(end)} 重設</span></figcaption>
    </figure>
  );
}

function QuotaCard({ qs, use, load, now }: { qs: Quota[]; use: Quota | null; load: PageProps['load']; now: number }) {
  return (
    <ToolCard title="額度 5h" count={qs.length} more={hrefOf('spend')} block="now-card-quota">
      <BlockState load={load} empty={qs.length === 0} emptyText="讀不到額度：還沒有 session 回報 5h 或 7d 的用量。" rows={1}>
        {use && <QuotaPlot q={use} now={now} />}
        <table className="w-full text-sm">
          <caption className="sr-only">各帳號剩下的額度</caption>
          <thead>
            <tr><th scope="col" className="text-start">帳號</th><th scope="col" className="text-end">5h 剩</th><th scope="col" className="text-end">7d 剩</th><th scope="col" className="ps-4 text-start">照現在速度</th></tr>
          </thead>
          <tbody>
            {qs.map((q) => (
              <tr key={q.key} data-low={q.left5 !== null && q.left5 < 20 ? '' : undefined}>
                <th scope="row" className="text-start font-normal">{q.name}{q.key === use?.key && <span className="ms-2 text-xs text-muted-foreground">使用中</span>}</th>
                <td className="text-end tabular-nums">{q.left5 === null ? <Missing /> : pctText(q.left5)}</td>
                <td className="text-end tabular-nums">{q.left7 === null ? <Missing /> : pctText(q.left7)}</td>
                <td className="ps-4">{outText(q)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </BlockState>
    </ToolCard>
  );
}

const NEED = { wait: { Icon: Pause, word: '等你回答' }, run: { Icon: Activity, word: '在跑' }, quiet: { Icon: Hourglass, word: '10 分以上沒動靜' } } as const;

function ProgressRow({ r }: { r: Progress }) {
  const { s } = r;
  const { Icon, word } = NEED[r.need];
  const p = places(s.route ?? undefined, s.stage, r.need === 'wait');
  const at = p ? p.findIndex((x) => x === 'cur' || x === 'gate') : -1;
  const k = costOf(s);
  return (
    <tr data-need={r.need} data-over={r.over ? '' : undefined} className="border-b last:border-b-0">
      <td className="py-2 pe-4">
        <span className="flex items-center gap-2">
          <Icon className={'size-4 shrink-0' + (r.need === 'quiet' ? ' text-sd-warn' : '')} aria-hidden="true" /><span className="sr-only">{word}：</span>
          <a href={hrefOf('session', s.id)} dir="auto" className="min-w-0 break-words hover:underline">{nameOf(s)}</a>
        </span>
      </td>
      <td dir="auto" className="pe-4 text-muted-foreground" title={s.project || undefined}>{s.project || <Missing />}</td>
      <td className="pe-4">
        {p && s.route ? (
          <span className="inline-flex items-center gap-2">
            <span data-route role="img" className="inline-flex gap-1"
              aria-label={`第 ${at + 1} 站，共 ${p.length} 站：` + s.route.map((n, i) => n + (p[i] === 'done' ? '（完成）' : i === at ? '（目前）' : '')).join('、')}>
              {p.map((x, i) => <span key={i} data-at={x === 'done' ? 'done' : i === at ? 'now' : 'todo'} className={'size-2 rounded-full ' + (x === 'todo' ? 'border border-muted-foreground' : 'bg-foreground')} />)}
            </span>
            <span>{s.stage}</span><span className="tabular-nums text-muted-foreground">{at + 1}/{p.length}</span>
          </span>
        ) : <span className="text-muted-foreground">初始化中，還沒有路線</span>}
      </td>
      <td className="pe-4 text-end tabular-nums">
        {r.over && <><TriangleAlert className="me-1 inline size-4 text-sd-warn" aria-hidden="true" /><span className="sr-only">超過這站的中位，</span></>}
        <b className="font-medium">{r.spentMs === null ? <Missing /> : dur(r.spentMs)}</b>
        <span className="text-muted-foreground"> / {r.median === null ? '—' : dur(r.median)}</span>
      </td>
      <td className="text-end tabular-nums">{k ? usdText(k.all) : <Missing />}</td>
    </tr>
  );
}

function ProgressCard({ rows, load }: { rows: Progress[]; load: PageProps['load'] }) {
  return (
    <ToolCard title="任務進度" count={rows.length} more={hrefOf('sessions')} block="now-card-progress" scroll>
      <BlockState load={load} empty={rows.length === 0} emptyText="沒有任務在跑。在任何專案打 /fankeel 開一個任務，3 秒內就會出現在這裡。">
        <table className="w-full text-sm">
          <caption className="sr-only">每個進行中的任務走到哪一站、本站耗時與花費，全部列出、在卡片裡捲；超過這站中位的排在最上面</caption>
          <thead>
            <tr><th scope="col" className="text-start">任務</th><th scope="col" className="text-start">專案</th><th scope="col" className="text-start">路線</th>
              <th scope="col" className="text-end">本站耗時 / 中位</th><th scope="col" className="text-end">花費</th></tr>
          </thead>
          <tbody>{rows.map((r) => <ProgressRow key={r.s.id} r={r} />)}</tbody>
        </table>
      </BlockState>
    </ToolCard>
  );
}
```

   In `station-ui/src/components/Now.tsx`, replace the `<div data-block="now-cards" …>…</div>` in `Now` with:

```tsx
      <div data-block="now-cards" className="grid gap-6 xl:grid-cols-2">
        <BlockedCard rows={blocked} load={load} nonce={typeof data?.nonce === 'string' ? data.nonce : ''} reload={reload} go={go} />
        <QuotaCard qs={qs} use={use} load={load} now={now} />
        <div className="xl:col-span-2"><ProgressCard rows={progressOf(sessions, now)} load={load} /></div>
      </div>
```

4. Run `cd station-ui && npx vitest run src/components/Now.test.tsx`, then `npx tsc --noEmit`; both pass.

5. Commit: `station-ui: 現在 page — 5h quota card with projection and task progress card (§0)`.

## Coverage

| promise | task |
|---|---|
| 用 fankeel 做自動化開發的 PM／系統開發者：同時跑好幾個任務，人不在電腦前，任務之間抽空看 30 秒。首頁依急迫程度回答三題 | Task 2, Task 3 |
| 有沒有事卡在我身上？哪些關卡等我、等多久；哪些 session 停了或互搶檔案。 | Task 2 |
| 額度今天夠不夠？各帳號 5h／7d 剩多少、照現在速度幾點用完。 | Task 2, Task 3 |
| 任務進度怎樣？每個任務走到第幾站、本站耗時比該站中位多還少、今天落地幾件、每件多少錢。 | Task 3（今天落地與每件在 Task 2 的 KPI） |
| 首頁 KPI 四磚：等你（最久等多久）· 5h 剩 %（約幾點用完）· 7d 剩 %（約哪天用完）· 今日落地（件數 · 每件 $）。 | Task 2 |
| 下方：卡在你身上（關卡＋停了＋衝突）· 額度 5h（走勢＋預估線、各帳號）· 任務進度（每任務一列：route 圓點、本站、本站耗時/中位、花費；超過中位標 ⚠）。 | Task 2, Task 3 |
| gate 上定：任務進度是首頁主體，例外於「最多 5 列」，全列、卡片內捲；卡在你身上排序為關卡 → 衝突 → 停了，同類按等待時間。 | Task 2, Task 3 |
| 手機首屏至少露出最逾時的一個任務（含 ⚠）。 | struck — group T（§0 手機首屏，`Mobile.tsx`） |
| 已有資料：各帳號 5h／7d 額度（Spend.tsx spend-quota）、各站中位（Project.tsx project-rail）、落地數與每筆落地（Projects.tsx）。 | Task 2, Task 3 |
| assumed：5h「約幾點用完」的預估（目前沒有人在算），KPI 走勢線的歷史計數。 | Task 2 讀 H2 的 `out5` 與 `series` |
| 關卡：它在問什麼、它做了什麼、我選哪個 | Task 1 |
| F1 guest 回答等你的關卡：現在 → 卡片「回答」→ 選項 → 送出；卡片離開「等你」，toast 出現復原；`data-action="answer"` | Task 1, Task 2 |
| removed screens: home 與 live 併成「現在」 | Task 2（新頁）；刪 Home／Live 是 K Task 3 |
| mockup.html：now-kpi、now-card-blocked、now-card-quota、now-card-progress、screen-gate | Task 1, Task 2, Task 3 |
