---
status: design-intent
last_verified: 2026-11-17
---

# station 整套搬到 React — K1 mobile（/m 手機頁）Implementation Plan

**Goal:** 新寫 `Mobile`（`station-ui/src/components/Mobile.tsx`），照 `mockup-F10.html` 在 412px 的手機框裡畫等你卡片、回答 sheet、總覽、開著的 session 與底部四個分頁，讓 F10「手機回 gate」在 React 裡走完：`data-action="open-gate"` 打開 sheet，送出後卡片標「已送出」。
**Architecture:** `Mobile` 不包 Shell，自己每 5 秒讀 `GET /station/mobile.json`、每 2 秒讀選中 session 的 `GET /station/phone.json?id=`（`usePoll`），回答走 `station-ui/src/lib/answer.js` 的 `sendHeld`（先扣 `HOLD_MS` 可復原再 `POST /answer`）。總覽依 `lib/overview-fields.json` 的 `fields` 陣列逐欄畫，每欄一個 `data-field="<key>"` 元素；手機上拿不到 `station-data.js`（`scripts/station.js:1071`），所以 `props.data` 只有在電腦本機開 /m 時才補上撞檔、下一步、model、花費與版本。K2 的 `Composer` 放在總覽下面、`ScanQr` 放在配對區。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vite 8.3.8、vitest 5.1.0（jsdom 31.0.0）、@testing-library/react 16.3.3、vaul 1.1.2、lucide-react 1.72.0、tailwindcss 4.3.5（`station-ui/package.json`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

索引：[2026-11-17-station-react-index.md](2026-11-17-station-react-index.md)，本組是 `K1 mobile`，等 A、K2、P1 做完再動（build order）。

## Global Constraints

- 來源：`node F:/ymlab/fankeel-dist/scripts/map.js` 印 `2727 markdown files, 12 planned, not built, 634 retired, 853 undeclared`，map 是 HEAD `e9a7cd3e7` 的快照；本計畫的行號都在 `e9a7cd3e7` 讀過。專案根沒有 CLAUDE.md（`CONTRIBUTING.md:8`），慣例取自 `CONTRIBUTING.md`、`station-ui/` 既有程式與本組的索引。
- 只改本組 owns 的三個檔：`station-ui/src/components/Mobile.tsx`、`station-ui/src/components/Mobile.test.tsx`、`station-ui/src/components/Mobile.css`。其餘一律只讀；別組的檔只透過索引 `## 共用介面` 的形狀使用。
- 不加依賴（`CONTRIBUTING.md:41`「no new dependency」）；只用 `station-ui/package.json` 已有的套件，版本照上面 Tech Stack。
- `station-ui/package.json` scripts：`"check": "tsc --noEmit"`、`"test": "vitest run"`、`"build": "vite build"`。implementer 只跑自己的測試：`cd station-ui && npx vitest run src/components/Mobile.test.tsx`；組做完時 `cd station-ui && npm run check` 與 `cd station-ui && npm test` 都要綠。
- 不重建 `assets/station-v2/`（只有 W 組重建）：本組不跑 `npm run build`，也不 commit `assets/station-v2/*`。
- vitest 設定（`station-ui/vite.config.ts:61-65`）：`environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`、`include: ['src/**/*.test.tsx']`；別名 `@` → `station-ui/src`（`vite.config.ts:44`）。`vitest-setup.ts` 每個測試後 `cleanup()`，並補了 `ResizeObserver`、`matchMedia`、pointer capture（Vaul 要的）。
- TypeScript（`station-ui/tsconfig.json`）：`strict: true`、`allowJs: true`、`checkJs: false`、`resolveJsonModule: true`、`moduleResolution: "bundler"`、`jsx: "react-jsx"`、`include: ["src", "vite.config.ts"]`；React 19 的型別沒有全域 `JSX` 命名空間，元件回傳值寫 `ReactNode`。
- 檔頭一行註解寫檔名與職責，照 `station-ui/src/components/GateDrawer.tsx:1-3`；2 格縮排、單引號、分號，照 `station-ui/src` 現狀。
- 畫面文字一律繁體中文，照 `mockup-F10.html`；按鈕寫動作（mockup-review.md universal 3、4）。
- `data-action` 照 mockup：`open-gate`、`answer`、`close-sheet`、`undo`、`expand-q`、`show-overview`、`all-sessions`、`retry`、`theme`；`data-block` 照 mockup：`m-phone`、`m-topbar`、`m-gates`、`m-gate-sheet`、`m-overview`、`m-sessions`、`m-tabbar`。
- 頁面樣式放 `Mobile.css`，由 `Mobile.tsx` `import`；不改 `station-ui/src/index.css`（索引 `## 共用介面` 的 `index.css` 列）。`--sd-ok`、`--sd-muted-ink`、`--m-warn` 由 A 組在 `index.css` 淺深各定義一次，本組只引用。
- `Mobile` 的簽名逐字照索引「頁元件」列：`Mobile(props: { data: StationData | null; load: Load; now: number; reload(): void })`，不包 Shell。
- 回答的扣住時間用 `HOLD_MS`（`station-ui/src/lib/answer.js:6`，5000）；mockup 寫的「8 秒」不另立常數。
- Commit 訊息照 `git log`：`feat: …`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。升版不在本組（索引第 19 行：升版在 land 時做）。

## Risks

- `lib/overview-fields.json` 在 `station-ui/` 之外：`Mobile.tsx` 與測試用 `import … from '../../../lib/overview-fields.json'`。`tsconfig.json` 開了 `resolveJsonModule`，`include` 之外的檔被 import 時 tsc 照樣收進來；vite build 由 Rollup 解析，不經 `server.fs.allow`；vitest 的 module runner 走 transform、不經 dev server 的 fs 中介層，所以預期讀得到。**沒有實際跑過**：`e9a7cd3e7` 的 `station-ui/` 沒有 `node_modules`，寫這份 plan 時 vitest 跑不起來 — Task 2 — Step 2 跑測試時若失敗訊息是解析不到這個 JSON 或 `outside of Vite serving allow list`，停下回報（要改的是 `station-ui/vite.config.ts` 的 `server.fs.allow`，不歸本組）。
- 上游還不存在：`station-ui/src/lib/fetch.ts`、`station-ui/src/lib/route.ts`（A 組）、`station-ui/src/components/MobileMedia.tsx`（K2 組）、`lib/overview-fields.json`（P1 組）在 `e9a7cd3e7` 都沒有 — Task 1、Task 2 — 開工先打開這幾個檔，確認匯出名與索引 `## 共用介面` 的形狀一字不差（`getJson`、`postForm`、`Got<T>`、`StationData`、`Composer`、`ScanQr`、`{"fields":[…]}`）；不符就停下回報，不在本組補。
- `getJson` 的 `fetchImpl` 預設值若在模組載入時就抓住 `fetch`，測試的 `vi.stubGlobal('fetch', …)` 會打不到 — Task 1 — 第一條 render 測試若一直停在「讀取中…」，先看 `fetch.ts` 的預設參數；呼叫時才求值的寫法就沒有這個問題。
- Vaul 的 Drawer 在 jsdom 下配假計時器可能卡住動畫 — Task 1 — 測試全程用真計時器，只在 sheet 打開之後、按「送出」之前切 `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })`，之後不用 `findBy*`／`waitFor`（它們靠 setTimeout），改用 `act(() => vi.advanceTimersByTimeAsync(...))`。
- 手機拿不到的欄位：`/station/mobile.json` 與 `/station/phone.json` 沒有撞檔、下一步、model·effort、遠端、花費、版本 — Task 2 — 有 `props.data` 時從 `data.sessions[]`（`lib/station.js:1191-1225` 的 `claims`、`next`、`model`、`effort`、`bridge`、`version`、`usd`、`agentUsd`、`notes`）補；沒有時那格寫灰色「—」或說為什麼，不寫成 0（mockup-review.md operate 8）。計畫步驟、待辦四類與 route 環在 /m 不畫，見 Coverage 的 struck 列。
- ctx 的分母：伺服端送 `context.window: null`（`lib/mobile.js:345-352`），所以 ctx 條以 `context.at`（profile 的 `compact.at`）為 100%，不是 mockup 的 1M 視窗 — Task 2 — 測試釘 `412k/800k`。
- 舊 /m（`assets/station/mobile.js`，2464 行）有、F10 mockup 沒畫、本組也不做的：session 的六個分頁（對話、概覽、計畫、派工、事件、關卡）、接手／交還電腦、多台電腦切換與帳號篩選、未登記 session 與 RC 對話詳情、報告流程圖標記 — 不影響本組任務；交給派工的 session 決定要不要另開一組。

## Task 1: /m 首頁：讀清單、等你卡片、回答 sheet、開著的 session、分頁列

**Flows:** F10

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — 新檔：型別、`usePoll`、`leftOf`、`durOf`、`hhmm`、`answersOf`、`stateOf`、`tabOf`、`Problem`、`GateCard`、`GateSheet`、`Gates`、`Sessions`、`RcList`、`DoneList`、`Mobile`
- Modify: `station-ui/src/components/Mobile.css` — 新檔：手機框、頂列、分頁列、卡片、sheet、清單
- Test: `station-ui/src/components/Mobile.test.tsx`
- Read: `station-ui/src/lib/fetch.ts` — `getJson<T>(url, fetchImpl?) → Promise<Got<T>>`（A 組，索引 `## 共用介面`）
- Read: `station-ui/src/lib/route.ts` — `StationData`（`nonce?: string`、`sessions`）（A 組）
- Read: `station-ui/src/lib/answer.js` — `HOLD_MS`（:6）、`optionsOf`（:13）、`sendHeld`（:77，`notify('held'|'sent'|'refused', …)`）、`refusalOf`（:58，409 的字）
- Read: `station-ui/src/lib/model.js` — `usd`（:154）
- Read: `station-ui/src/lib/poll.js` — `Load` 型別（:8）
- Read: `station-ui/src/components/ui/button.tsx` — `Button`（`variant="outline"|"ghost"`）
- Read: `station-ui/src/components/ui/drawer.tsx` — `Drawer`、`DrawerContent`、`DrawerHeader`、`DrawerTitle`、`DrawerDescription`、`DrawerFooter`
- Read: `station-ui/src/components/GateDrawer.tsx` — Vaul 抽屜的用法與 `/f/<id>/gate` 報告連結（:90）
- Read: `lib/mobile.js` — `mobileModel` 的形狀（:183-231）：`gates`（`base` 加 `questions, since, until`）、`tasks`／`stopped`（`rowOf`，:93-105）、`done`、`rc`
- Read: `assets/station/mobile.js` — 舊 `answersOf`（:381-393）的規則
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F10.html` — 版面與字（`m-gates`、`m-gate-sheet`、`m-sessions`、`m-tabbar`、`m-states`）

**Interfaces:**
- Consumes: `getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`（A）；`StationData`（A）；`Load`（`@/lib/poll.js`）；`sendHeld({ gate, answers, short, nonce }, { fetchImpl, notify, setTimeout, clearTimeout })`、`optionsOf(question)`、`HOLD_MS`（`@/lib/answer.js`）
- Produces: `export function Mobile(props: { data: StationData | null; load: Load; now: number; reload(): void }): ReactNode`；`export function usePoll<T>(url: string | null, ms: number): Poll<T>`，`Poll<T> = { url: string | null; data: T | null; error: { status: number; why: string } | null; at: number | null; loading: boolean; retry(): void }`；`export type MQuestion, MGate, MAway, MRow, MDone, MRc, MobileModel, SentState, Tab, Poll`；`leftOf(until: number, now: number): number`、`durOf(ms: number): string`、`hhmm(at: number | null): string`、`answersOf(qs: MQuestion[], picks: Record<number, string[]>, own: Record<number, string>): Record<string, string> | null`、`stateOf(r: MRow): 'gate' | 'run' | 'idle'`、`tabOf(hash: string): Tab`、`Problem({ why, next, act, onRetry })`；內部元件 `Gates`、`Sessions`、`RcList({ m })`、`DoneList({ m })` 由 Task 2 沿用

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. **Write the failing test.** 先確認 `station-ui/src/lib/fetch.ts`、`station-ui/src/lib/route.ts` 存在且匯出 `getJson`、`StationData`（Risks 第二條）。

   Create `station-ui/src/components/Mobile.test.tsx`:

   ```tsx
   import { act, fireEvent, render, screen, within } from '@testing-library/react';
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
   import { HOLD_MS } from '@/lib/answer.js';
   import { Mobile, answersOf, durOf, leftOf, tabOf } from './Mobile';

   const T0 = Date.now();
   const Q = 'Design -> Plan | fankeel : TODO 全表盤點，照這份設計進 plan？';
   const GATE = {
     id: '1f5af144-0000-4000-8000-000000000001', root: 'F:\\ymlab\\fankeel', task: 'TODO 全表盤點', project: 'fankeel', stage: 'design',
     route: ['survey', 'design', 'plan'], since: T0 - 4 * 60e3, until: T0 + 98e3,
     questions: [{ header: 'Design -> Plan', question: Q, options: [{ label: '再改設計', description: '留在 design' }, { label: 'Go to Plan (Recommended)', description: '照 design.md 拆任務' }, { label: '收工' }] }],
   };
   const row = (id: string, task: string, state: string, more: object = {}) => ({ id, root: 'F:\\ymlab\\fankeel', task, project: 'fankeel', stage: 'build', route: [], gate: false, state, updated: T0 - 60e3, away: null, ...more });
   const model = (more: object = {}) => ({
     host: 'sh-pro6000', at: T0, gates: [GATE], stopped: [], rc: { live: [], ended: [] },
     tasks: [row(GATE.id, 'TODO 全表盤點', 'gate', { gate: true, stage: 'design' }), row('529b3329', '合成聲音資料', 'running')],
     done: [{ id: 'ee045276', task: '桌機 ZIP 轉換', kind: 'end', stage: 'land', at: T0 - 3600e3, usd: 4.21 }], ...more,
   });
   type Hit = { url: string; init?: RequestInit };
   function stub(routes: Record<string, () => Response>) {
     const hits: Hit[] = [];
     vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
       hits.push({ url, init });
       const key = Object.keys(routes).find((k) => url.startsWith(k));
       return key ? routes[key]() : new Response('no route', { status: 404 });
     }));
     return hits;
   }
   const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status });
   const text = (t: string, status: number) => () => new Response(t, { status });
   const LOAD = { loading: false, hasData: false, error: null, readAt: null };
   const mount = () => render(<Mobile data={null} load={LOAD} now={T0} reload={() => {}} />);
   const sheet = () => document.querySelector('[data-block="m-gate-sheet"]') as HTMLElement | null;
   const card = () => document.querySelector('[data-gate="' + GATE.id + '"]') as HTMLElement;
   const pass = async (ms: number) => { await act(() => vi.advanceTimersByTimeAsync(ms)); await act(() => vi.advanceTimersByTimeAsync(10)); };
   async function sendGoToPlan() {
     fireEvent.click(await screen.findByRole('button', { name: '打開關卡：TODO 全表盤點' }));
     vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
     fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }));
   }

   beforeEach(() => { window.location.hash = ''; }); afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

   describe('Mobile helpers', () => {
     it('seconds left, wait words, tabs, answersOf', () => {
       expect([leftOf(T0 + 98_400, T0), leftOf(T0 - 5, T0)]).toEqual([98, 0]);
       expect([durOf(20e3), durOf(4 * 60e3), durOf(90 * 60e3), durOf(26 * 3600e3)]).toEqual(['不到 1 分', '4 分', '1 時 30 分', '1 天 2 時']);
       expect(['', '#/ask', '#/rc', '#/done', '#/pair/AB12CD34'].map(tabOf)).toEqual(['home', 'ask', 'rc', 'done', 'home']);
       const qs = [{ question: 'a', options: [] }, { question: 'b', options: [], multiSelect: true }];
       expect(answersOf(qs, { 0: ['x'], 1: ['p', 'q'] }, { 0: ' 自己寫 ', 1: 'r' })).toEqual({ a: '自己寫', b: 'p, q, r' });
       expect([answersOf(qs, { 0: ['x'] }, {}), answersOf([], {}, {})]).toEqual([null, null]);
     });
   });

   describe('Mobile — F10 手機回 gate', () => {
     it('draws the gate card and the 等你 tab count', async () => {
       stub({ '/station/mobile.json': json(model()) });
       mount();
       await screen.findByText(Q);
       expect(within(card()).getByText('3 個選項：再改設計 · Go to Plan (Recommended) · 收工')).toBeTruthy();
       expect(card().textContent).toContain('還 98 秒 可以從手機答');
       expect(card().textContent).toContain('等 4 分');
       expect(screen.getByRole('link', { name: '等你：1 個關卡' }).getAttribute('href')).toBe('#/ask');
     });
     it('open-gate puts the recommended option first and checked; answer marks the card 已送出 and posts after HOLD_MS', async () => {
       const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
       mount();
       fireEvent.click(await screen.findByRole('button', { name: '打開關卡：TODO 全表盤點' }));
       const radios = within(sheet()!).getAllByRole('radio') as HTMLInputElement[];
       expect(radios.map((r) => r.value)).toEqual(['Go to Plan (Recommended)', '再改設計', '收工']);
       expect(radios[0].checked).toBe(true);
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(within(sheet()!).getByRole('button', { name: '送出「Go to Plan」' }));
       expect(card().getAttribute('data-gate-state')).toBe('sent');
       expect(card().textContent).toContain('已送出「Go to Plan」');
       expect(card().textContent).toContain('5 秒內可以復原');
       expect(hits.some((h) => h.url === '/answer')).toBe(false);
       await pass(HOLD_MS);
       const body = new URLSearchParams(hits.find((h) => h.url === '/answer')!.init!.body as URLSearchParams);
       expect(JSON.parse(body.get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
       expect(card().textContent).toContain('session 收到了，正從下一站接著跑。');
     });
     it('undo inside the hold sends nothing and reopens the sheet', async () => {
       const hits = stub({ '/station/mobile.json': json(model()), '/answer': text('', 201) });
       mount();
       await sendGoToPlan();
       fireEvent.click(within(card()).getByRole('button', { name: '復原' }));
       await pass(HOLD_MS);
       expect(hits.some((h) => h.url === '/answer')).toBe(false);
       expect(sheet()).not.toBeNull();
     });
     it('a 409 reopens the sheet with the reason, and the card is not marked sent', async () => {
       stub({ '/station/mobile.json': json(model()), '/answer': text('no pending gate', 409) });
       mount();
       await sendGoToPlan();
       await pass(HOLD_MS);
       expect(within(sheet()!).getByRole('alert').textContent).toContain('沒送到：這個關卡已經不在等了（no pending gate）');
       expect(card().getAttribute('data-gate-state')).toBeNull();
     });
     it('a gate past its time is 交回終端 and its open-gate is off', async () => {
       stub({ '/station/mobile.json': json(model({ gates: [{ ...GATE, until: T0 - 1000 }] })) });
       mount();
       await screen.findByText('交回終端');
       expect((card().querySelector('[data-action="open-gate"]') as HTMLButtonElement).disabled).toBe(true);
     });
   });

   describe('Mobile — list, errors, tabs', () => {
     it('lists open sessions, picks one for the overview, and folds past eight', async () => {
       const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', i === 0 ? 'idle' : 'running'));
       stub({ '/station/mobile.json': json(model({ gates: [], tasks: many })) });
       mount();
       await screen.findByText('第 0 個');
       expect(document.querySelectorAll('[data-action="show-overview"]')).toHaveLength(8);
       expect(document.querySelector('[data-state="idle"]')!.textContent).toBe('停下來');
       fireEvent.click(screen.getByRole('button', { name: /第 3 個/ }));
       expect(screen.getByRole('button', { name: /第 3 個/ }).getAttribute('aria-current')).toBe('true');
       fireEvent.click(screen.getByRole('button', { name: '再顯示 1 個' }));
       expect(document.querySelectorAll('[data-action="show-overview"]')).toHaveLength(9);
       expect(screen.getByText('沒有在等你答的關卡。')).toBeTruthy();
     });
     it('a 500 says when the computer last answered; a 401 says to pair', async () => {
       stub({ '/station/mobile.json': text('boom', 500) });
       const { unmount } = mount();
       expect((await screen.findByRole('alert')).textContent).toContain('連不到電腦：station 上次回應在 —。');
       unmount();
       stub({ '/station/mobile.json': text('pair this phone first', 401) });
       mount();
       expect((await screen.findByRole('alert')).textContent).toContain('這支手機還沒配對');
     });
     it('the 完成 tab lists what finished', async () => {
       stub({ '/station/mobile.json': json(model()) });
       window.location.hash = '#/done';
       mount();
       await screen.findByText('桌機 ZIP 轉換');
       expect(document.querySelector('[data-block="m-done"]')!.textContent).toMatch(/任務結束[\s\S]*\$4\.21/);
     });
   });
   ```

2. **Run it and watch it fail.**

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   ```

   Expected: fails because the component file named in Files does not exist yet.

3. **Write the minimal implementation.**

   Create `station-ui/src/components/Mobile.tsx`:

   ```tsx
   // station-ui/src/components/Mobile.tsx — /m 手機頁（mockup-F10.html，412px）：等你卡片與回答 sheet、開著的 session、
   // 底部四個分頁。清單每 5 秒讀 /station/mobile.json（lib/mobile.js mobileModel）；手機上不讀 station-data.js
   // （scripts/station.js:1071），所以 props.data 只在電腦本機開 /m 時才有東西。回答走 answer.js 的 sendHeld。
   import { useEffect, useState } from 'react';
   import type { ReactNode } from 'react';
   import { Check, ChevronRight, CircleAlert, CircleCheck, CirclePause, House, Moon, Smartphone, Sun, X } from 'lucide-react';
   import { Button } from '@/components/ui/button';
   import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
   import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
   import { getJson } from '@/lib/fetch';
   import { usd } from '@/lib/model.js';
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
   export type SentState = { short: string; at: number; phase: 'held' | 'sent'; cancel(): boolean };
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
   export function durOf(ms: number) {
     const m = Math.max(0, Math.round(ms / 60e3));
     if (m < 1) return '不到 1 分';
     if (m < 60) return m + ' 分';
     if (m < 1440) return Math.floor(m / 60) + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
     const h = Math.floor((m % 1440) / 60);
     return Math.floor(m / 1440) + ' 天' + (h ? ' ' + h + ' 時' : '');
   }
   const two = (n: number) => String(n).padStart(2, '0');
   export const hhmm = (at: number | null) => (at === null ? '—' : two(new Date(at).getHours()) + ':' + two(new Date(at).getMinutes()));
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
     { key: 'home', label: '首頁', href: '#/', Icon: House }, { key: 'ask', label: '等你', href: '#/ask', Icon: CirclePause },
     { key: 'rc', label: '遠端', href: '#/rc', Icon: Smartphone }, { key: 'done', label: '完成', href: '#/done', Icon: CircleCheck },
   ];
   const STATE_WORD = { gate: '等你', run: '在跑', idle: '停下來' };

   export function Problem({ why, next, act, onRetry }: { why: string; next: string; act: string; onRetry(): void }) {
     return <div className="m-problem" role="alert"><p className="sd-p font-medium">{why}</p><p className="sd-p text-muted-foreground">{next}</p><Button variant="outline" className="m-btn" data-action="retry" onClick={onRetry}>{act}</Button></div>;
   }

   function GateCard({ g, now, sent, onOpen, onUndo }: { g: MGate; now: number; sent?: SentState; onOpen(): void; onUndo(): void }) {
     const [open, setOpen] = useState(false);
     const q = g.questions[0];
     const route = q?.header ?? g.stage;
     if (sent) {
       const secs = Math.ceil((sent.at + HOLD_MS - Math.max(now, sent.at)) / 1000);
       const held = sent.phase === 'held' && secs > 0;
       return (
         <article className="sd-gate m-card" data-gate={g.id} data-gate-state="sent" aria-labelledby={'gq-' + g.id}>
           <div className="m-card-meta"><span className="sd-badge sd-badge-ok"><Check aria-hidden="true" />已送出</span><span className="sd-gate-route">{route}</span><span className="m-card-wait text-muted-foreground tabular-nums">{hhmm(sent.at)}</span></div>
           <p className="m-card-task" dir="auto">{g.task}</p>
           <h3 id={'gq-' + g.id} className="m-card-q" dir="auto">已送出「{sent.short}」</h3>
           <div className="m-sent" role="status"><span className="text-muted-foreground">{held ? secs + ' 秒內可以復原' : 'session 收到了，正從下一站接著跑。'}</span>{held && <Button variant="outline" className="m-btn" data-action="undo" onClick={onUndo}>復原</Button>}</div>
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
             : <span className="m-hold text-muted-foreground">還 <span className="tabular-nums">{left.toLocaleString('zh-Hant')} 秒</span> 可以從手機答</span>}
           <Button variant="outline" className="m-btn m-open" data-action="open-gate" disabled={left <= 0} aria-describedby={left <= 0 ? 'gx-' + g.id : undefined} aria-label={left > 0 ? '打開關卡：' + g.task : undefined} onClick={onOpen}>打開關卡<ChevronRight aria-hidden="true" /></Button>
         </div>
       </article>
     );
   }

   function GateSheet({ g, error, onClose, onAnswer }: { g: MGate | null; error: string | null; onClose(): void; onAnswer(answers: Record<string, string>, short: string): void }) {
     const [picks, setPicks] = useState<Record<number, string[]>>({});
     const [own, setOwn] = useState<Record<number, string>>({});
     useEffect(() => {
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
       <Drawer open onOpenChange={(o) => { if (!o) onClose(); }}>
         <DrawerContent data-block="m-gate-sheet" className="m-sheet max-h-[92dvh]">
           <DrawerHeader className="m-sheet-head text-start">
             <div className="m-sheet-top">
               <div className="m-card-meta"><span className="sd-badge sd-badge-wait"><CirclePause aria-hidden="true" />等你回答</span><span className="sd-gate-route">{g.questions[0]?.header ?? g.stage}</span></div>
               <Button variant="outline" className="m-icon-btn" data-action="close-sheet" aria-label="關閉，不送出" onClick={onClose}><X aria-hidden="true" /></Button>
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

   function Gates({ poll, rows, now, sent, onOpen, onUndo }: { poll: Poll<MobileModel>; rows: number; now: number; sent: Record<string, SentState>; onOpen(id: string): void; onUndo(id: string): void }) {
     const gates = poll.data ? poll.data.gates : [];
     const host = poll.data ? poll.data.host : 'station';
     return (
       <section data-block="m-gates" className="m-sec" aria-labelledby="m-gates-h" aria-busy={poll.loading || undefined}>
         <div className="m-sec-head"><h2 id="m-gates-h" className="sd-h2">等你</h2>{poll.data && <span className="text-muted-foreground tabular-nums">{gates.filter((g) => !sent[g.id]).length} 個關卡</span>}</div>
         {poll.error && (poll.error.status === 401
           ? <Problem why="這支手機還沒配對，或配對失效了。" next="到「遠端」分頁掃桌機 設定 › 手機遠端 的 QR，配對好這頁會自己接上。" act="重新連線" onRetry={poll.retry} />
           : <Problem why={'連不到電腦：' + host + ' 上次回應在 ' + hhmm(poll.at) + '。'} next={'電腦睡著了，或 station 關了；電腦醒來後這頁會自己接上，卡片照 ' + hhmm(poll.at) + ' 的樣子留著。'} act="重新連線" onRetry={poll.retry} />)}
         {poll.loading && <p className="sd-p text-muted-foreground">讀取中…</p>}
         {poll.data && gates.length === 0 && <><p className="sd-p">沒有在等你答的關卡。</p><p className="sd-p text-muted-foreground">有 session 停在 gate 時，卡片會排在這裡，下面的「等你」分頁也會掛數字。</p><a className="sd-link" href="#m-sessions-h">看 {rows} 個開著的 session</a></>}
         {gates.length > 0 && <div className="m-cards">{gates.map((g) => <GateCard key={g.id} g={g} now={now} sent={sent[g.id]} onOpen={() => onOpen(g.id)} onUndo={() => onUndo(g.id)} />)}</div>}
       </section>
     );
   }

   function Sessions({ rows, selected, now, onPick }: { rows: MRow[]; selected: string | null; now: number; onPick(id: string): void }) {
     const [all, setAll] = useState(false);   const MAX = 8;
     return (
       <section data-block="m-sessions" className="m-sec" aria-labelledby="m-sessions-h">
         <div className="m-sec-head"><h2 id="m-sessions-h" className="sd-h2">開著的 session</h2><span className="text-muted-foreground tabular-nums">{rows.length} 個</span></div>
         {rows.length === 0 && <p className="sd-p text-muted-foreground">電腦上沒有開著的 session。在電腦開 Claude Code、打 /fankeel 開一個任務，這裡就會列出來。</p>}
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

   function RcList({ m }: { m: MobileModel | null }) {
     const items = m ? [...m.rc.live.map((x) => ({ x, on: true })), ...m.rc.ended.map((x) => ({ x, on: false }))] : [];
     return (
       <section data-block="m-rc" className="m-sec" aria-labelledby="m-rc-h">
         <div className="m-sec-head"><h2 id="m-rc-h" className="sd-h2">RC 對話</h2><span className="text-muted-foreground tabular-nums">{m ? m.rc.live.length : 0} 個連著</span></div>
         <p className="sd-p text-muted-foreground">{items.length ? '每台電腦上開過 Remote Control 的 session，含已結束的。' : '沒有開過 Remote Control 的 session'}</p>
         <ul className="m-rows">{items.map(({ x, on }) => (
           <li key={x.id + on} className="m-row"><span className="m-row-1"><span className="m-row-name" dir="auto" title={x.task || x.name}>{x.task || x.name || x.id.slice(0, 8)}</span><span className="m-state" data-state={on ? 'run' : 'idle'}>{on ? '連著' : '已結束'}</span></span><span className="m-row-2">{x.machine}</span></li>
         ))}</ul>
       </section>
     );
   }

   function DoneList({ m }: { m: MobileModel | null }) {
     const done = m ? m.done : [];
     return (
       <section data-block="m-done" className="m-sec" aria-labelledby="m-done-h">
         <div className="m-sec-head"><h2 id="m-done-h" className="sd-h2">48 小時內完成的</h2><span className="text-muted-foreground tabular-nums">{done.length} 筆</span></div>
         {done.length === 0 && <p className="sd-p text-muted-foreground">48 小時內沒有完成的</p>}
         <ul className="m-rows">{done.map((d) => (
           <li key={d.id + d.kind + d.stage + d.at} className="m-row"><span className="m-row-1"><span className="m-row-name" dir="auto" title={d.task}>{d.task || '未命名的任務'}</span><span className="m-state">{d.kind === 'end' ? '任務結束' : d.stage + ' 完成'}</span></span><span className="m-row-2 tabular-nums">{hhmm(d.at)} · {usd(d.usd) ?? '—'}</span></li>
         ))}</ul>
       </section>
     );
   }

   export function Mobile({ data, now, reload }: { data: StationData | null; load: Load; now: number; reload(): void }): ReactNode {
     const list = usePoll<MobileModel>('/station/mobile.json', 5000);
     const [tab, setTab] = useState<Tab>(() => tabOf(window.location.hash));
     useEffect(() => { const on = () => setTab(tabOf(window.location.hash)); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
     const [sheet, setSheet] = useState<{ id: string; error: string | null } | null>(null);
     const [sent, setSent] = useState<Record<string, SentState>>({});
     const [picked, setPicked] = useState<string | null>(null);
     const m = list.data;
     const gates = m ? m.gates : [];
     const rows = m ? [...m.stopped, ...m.tasks] : [];
     const selected = picked && rows.some((r) => r.id === picked) ? picked : (rows.find((r) => gates.some((g) => g.id === r.id))?.id ?? rows[0]?.id ?? null);
     const open = sheet ? (gates.find((g) => g.id === sheet.id) ?? null) : null;
     const waiting = gates.filter((g) => !sent[g.id]).length;
     const drop = (id: string) => setSent((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== id)));
     const answer = (g: MGate, answers: Record<string, string>, short: string) => {
       setSheet(null);
       sendHeld({ gate: { id: g.id, root: g.root }, answers, short, nonce: data?.nonce }, {
         fetchImpl: (u: string, i: RequestInit) => fetch(u, i),
         setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
         clearTimeout: (t: number) => window.clearTimeout(t),
         notify(kind: string, d: { cancel?: () => boolean; why?: string; next?: string }) {
           if (kind === 'held') setSent((p) => ({ ...p, [g.id]: { short, at: Date.now(), phase: 'held', cancel: d.cancel ?? (() => false) } }));
           else if (kind === 'sent') { setSent((p) => (p[g.id] ? { ...p, [g.id]: { ...p[g.id], phase: 'sent' } } : p)); list.retry(); reload(); }
           else { drop(g.id); setSheet({ id: g.id, error: '沒送到：' + d.why + '。' + d.next }); }
         },
       });
     };
     const undo = (id: string) => { if (sent[id]?.cancel()) { drop(id); setSheet({ id, error: null }); } };
     return (
       <div className="m-frame">
         <div data-block="m-phone" className="m-phone">
           <header data-block="m-topbar" className="m-top">
             <h1>{TABS.find((t) => t.key === tab)!.label}</h1>
             <span className="m-live">{list.error ? <><span className="m-live-dot" data-off="" />連不到電腦</> : <><span className="m-live-dot" />電腦連著</>}</span>
             <Button variant="ghost" className="m-icon-btn" data-action="theme" aria-label="切換深淺色" onClick={() => document.documentElement.classList.toggle('dark')}><Sun className="m-theme-light" aria-hidden="true" /><Moon className="m-theme-dark" aria-hidden="true" /></Button>
           </header>
           <main className="m-main">
             {(tab === 'home' || tab === 'ask') && <Gates poll={list} rows={rows.length} now={now} sent={sent} onOpen={(id) => setSheet({ id, error: null })} onUndo={undo} />}
             {tab === 'home' && <Sessions rows={rows} selected={selected} now={now} onPick={setPicked} />}
             {tab === 'rc' && <RcList m={m} />}
             {tab === 'done' && <DoneList m={m} />}
           </main>
           <nav data-block="m-tabbar" className="m-tabs" aria-label="分頁">
             {TABS.map(({ key, label, href, Icon }) => <a key={key} className="m-tab" href={href} aria-current={tab === key ? 'page' : undefined} aria-label={key === 'ask' && waiting ? '等你：' + waiting + ' 個關卡' : undefined}>
               <Icon aria-hidden="true" />{label}{key === 'ask' && waiting > 0 && <span className="m-tab-n" aria-hidden="true">{waiting}</span>}</a>)}
           </nav>
           <GateSheet g={open} error={sheet?.error ?? null} onClose={() => setSheet(null)} onAnswer={(a, s) => open && answer(open, a, s)} />
         </div>
       </div>
     );
   }
   ```

   Create `station-ui/src/components/Mobile.css`:

   ```css
   /* station-ui/src/components/Mobile.css — /m 手機頁（mockup-F10.html）。間距 4/8/16/24/32；外框圓角 10、裡面的徽章 0（mockup-review universal 1）。
      --sd-ok、--sd-muted-ink、--m-warn 由 index.css（A 組）淺深各定義一次。 */
   .m-frame { display: flex; justify-content: center; min-block-size: 100dvh; background: var(--muted); }
   .m-phone { position: relative; display: flex; flex-direction: column; inline-size: 100%; max-inline-size: 412px; min-block-size: 100dvh; background: var(--background); color: var(--foreground); font-size: 14px; line-height: 1.7; }
   .m-top, .m-tabs { position: sticky; z-index: 20; background: var(--background); }
   .m-top { inset-block-start: 0; display: flex; align-items: center; gap: 8px; min-block-size: 48px; padding-inline: 16px 8px; padding-block-start: env(safe-area-inset-top); border-block-end: 1px solid var(--border); }
   .m-top h1, .sd-h2, .sd-gate-q { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
   .m-live { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted-foreground); white-space: nowrap; } .m-live-dot { inline-size: 8px; block-size: 8px; border-radius: 999px; background: var(--sd-ok); } .m-live-dot[data-off] { background: var(--destructive); }
   .m-icon-btn { inline-size: 44px; block-size: 44px; padding: 0; flex-shrink: 0; }
   .m-theme-light, :root:not(.dark) .m-theme-dark { display: none; } :root:not(.dark) .m-theme-light { display: inline; }
   .m-main { flex: 1; display: flex; flex-direction: column; gap: 32px; padding: 16px 16px 32px; min-inline-size: 0; }
   .m-tabs { inset-block-end: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); padding-block-end: max(8px, env(safe-area-inset-bottom)); border-block-start: 1px solid var(--border); }
   .m-tab { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-block-size: 56px; font-size: 12px; line-height: 1.3; color: var(--muted-foreground); }
   .m-tab svg { inline-size: 20px; block-size: 20px; } .m-tab[aria-current="page"] { color: var(--foreground); font-weight: 600; }
   .m-tab-n { position: absolute; inset-block-start: 4px; inset-inline-start: calc(50% + 4px); min-inline-size: 20px; padding-inline: 4px; border-radius: 999px; background: var(--primary); color: var(--primary-foreground); font-size: 12px; font-weight: 600; line-height: 20px; text-align: center; }
   .m-sec, .m-problem, .m-sheet-head, .m-sheet-foot, .sd-gate-form, .sd-opts, .sd-opt-body, .m-row { display: flex; flex-direction: column; min-inline-size: 0; }
   .m-sec { gap: 16px; } .m-problem { align-items: flex-start; gap: 8px; }
   .m-sec-head { display: flex; align-items: baseline; gap: 8px; }
   .m-sec-head > span, .m-card-meta, .m-hold, .m-row-2, .m-state { font-size: 12px; line-height: 1.5; }
   .sd-p { margin: 0; max-inline-size: 65ch; }
   .sd-link { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; color: var(--primary); text-decoration: underline; text-underline-offset: 4px; }
   .m-btn, .m-send { min-block-size: 44px; padding-inline: 16px; }
   .m-btn:active, .m-row:active, .m-send:active, .m-tab:active, .sd-link:active, .m-opt:active { transform: scale(0.97); transition: transform 120ms ease-out; }
   .m-cards, .m-rows { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; list-style: none; } .m-rows { gap: 4px; }
   .sd-gate { position: relative; display: flex; flex-direction: column; gap: 8px; padding: 16px; background: var(--card); color: var(--card-foreground); border: 1px solid var(--border); border-radius: 10px; min-inline-size: 0; }
   .m-card-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-inline-size: 0; }
   .m-card-wait { margin-inline-start: auto; white-space: nowrap; }
   .sd-gate-route, .sd-stage { font-family: var(--font-mono); font-size: 12px; }
   .sd-badge { display: inline-flex; align-items: center; gap: 4px; padding-inline: 8px; font-size: 12px; font-weight: 500; line-height: 24px; white-space: nowrap; }
   .sd-badge svg { inline-size: 14px; block-size: 14px; } .sd-badge-wait { background: var(--primary); color: var(--primary-foreground); }
   .sd-badge-ok, .m-badge-muted { box-shadow: inset 0 0 0 1px currentColor; } .sd-badge-ok { color: var(--sd-ok); }
   .m-badge-muted, .m-card-task, .m-row-2, .sd-opt-desc { color: var(--muted-foreground); }
   .m-card-task { margin: 0; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
   .m-card-q { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; overflow: hidden; }
   .m-card-q[data-open] { display: block; overflow: visible; } .m-expand { position: relative; z-index: 1; align-self: flex-start; padding: 0; border: 0; background: transparent; font: inherit; font-size: 13px; cursor: pointer; }
   .m-card-opts, .m-row-name { margin: 0; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .m-card-opts { font-size: 13px; } .m-card-foot, .m-sent, .m-sheet-top, .m-sheet-acts, .m-row-1 { display: flex; align-items: center; gap: 8px; min-inline-size: 0; }
   .m-card-foot { margin-block-start: 8px; }
   .m-sent, .m-sheet-acts { gap: 16px; font-size: 13px; }
   .m-hold, .m-row-name, .m-sheet-top .m-card-meta, .sd-opt-body, .m-sheet-body { flex: 1; min-inline-size: 0; }
   .m-open:not(:disabled)::after { content: ""; position: absolute; inset: 0; border-radius: 10px; }
   .m-sheet { inline-size: 100%; max-inline-size: 412px; margin-inline: auto; }
   .m-sheet-head { gap: 8px; padding: 8px 16px 16px; border-block-end: 1px solid var(--border); }
   .m-sheet-body { min-block-size: 0; overflow-y: auto; overscroll-behavior: contain; padding: 16px; }
   .sd-gate-form { gap: 32px; }
   .sd-q { margin: 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
   .sd-q-legend { padding: 0; margin-block-end: 8px; font-weight: 500; overflow-wrap: anywhere; }
   .sd-opts { border-block: 1px solid var(--border); } .sd-opt { display: flex; align-items: flex-start; gap: 16px; padding: 8px; min-block-size: 44px; cursor: pointer; }
   .sd-opt + .sd-opt { border-block-start: 1px solid var(--border); } .sd-opt:has(input:checked) { background: var(--muted); }
   .sd-opt:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: -2px; }
   .sd-opt input { margin: 4px 0 0; inline-size: 20px; block-size: 20px; accent-color: var(--primary); flex-shrink: 0; }
   .sd-opt-body { gap: 4px; } .sd-opt-label, .sd-opt-desc { overflow-wrap: anywhere; }
   .sd-opt-label, .m-row-name { font-weight: 500; }
   .sd-opt:has(input:checked) .sd-opt-desc { color: var(--sd-muted-ink); }
   .m-own { min-block-size: 44px; padding: 8px; border: 1px solid var(--border); border-radius: 6px; background: transparent; color: inherit; font: inherit; }
   .m-sheet-foot { gap: 8px; padding: 16px; padding-block-end: max(16px, env(safe-area-inset-bottom)); border-block-start: 1px solid var(--border); }
   .m-send { margin-inline-start: auto; block-size: auto; min-inline-size: 0; padding-block: 8px; white-space: normal; overflow-wrap: anywhere; }
   .m-field-err { margin: 0; display: flex; gap: 4px; font-size: 13px; color: var(--destructive); }
   .m-row { gap: 4px; inline-size: 100%; padding: 8px; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
   .m-row[aria-current] { background: var(--muted); } .m-state { white-space: nowrap; }
   .m-state[data-state="gate"] { color: var(--m-warn); font-weight: 600; } .m-state[data-state="run"] { color: var(--sd-ok); }
   .m-cur { margin-inline-start: 8px; color: var(--foreground); }
   @media (prefers-reduced-motion: reduce) { .m-phone *, .m-phone *::before, .m-phone *::after { transition-duration: 0ms !important; animation: none !important; } }
   ```

4. **Run it and watch it pass.**

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   cd station-ui && npm run check
   ```

   Expected: every test in `Mobile.test.tsx` passes; `tsc --noEmit` prints nothing.

5. **Commit.**

   ```
   git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.css station-ui/src/components/Mobile.test.tsx
   git commit -m "feat: station v2 /m — gate cards, answer sheet, open sessions, tab bar"
   ```

## Task 2: 總覽依 overview-fields.json 排序、phone.json 的額度、Composer 與配對

**Flows:** F10

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — 加 `FIELDS`、`MPhone`、`paceOf`、`kilo`、`clashOf`、`codeIn`、`deviceName`、`sayRefusal`、`Meter`、`Meters`、`Counts`、`Overview`、`Pair`；`Mobile` 多讀 `/station/phone.json?id=`，`<main>` 換成含總覽、Composer 與配對的版本
- Modify: `station-ui/src/components/Mobile.css` — 總覽、額度條、計數列、摺疊區、配對區
- Test: `station-ui/src/components/Mobile.test.tsx`
- Read: `lib/overview-fields.json` — `{"fields":["gate","clash","away","task","limits","summary","spend","foot"]}`（P1 組，索引 `## 共用介面`）
- Read: `station-ui/src/components/MobileMedia.tsx` — `Composer(props: { sessionId: string; root: string; nonce?: string; onSend(text: string): void })`、`ScanQr(props: { onCode(text: string): void; onCancel(): void })`（K2 組）
- Read: `station-ui/src/lib/fetch.ts` — `postForm(url, fields, fetchImpl?) → Promise<Got<string>>`（A 組）
- Read: `station-ui/src/lib/route.ts` — `StationData`（測試把 fixture 轉成它）
- Read: `lib/mobile.js` — `phoneModel`（:317-343）、`contextOf`（:348，`window: null`）、`limitsOf`（:356-374）
- Read: `scripts/station.js` — `/station/phone.json` 填 `context`、`limits`（:1132-1145）；`POST /station/remote/pair`（:1015-1021，欄位 `code`、`name`，201 設 cookie）
- Read: `lib/station.js` — `serialize` 的 session 欄位（:1191-1225：`claims`、`notes`、`next`、`model`、`effort`、`bridge`、`version`、`usd`、`agentUsd`）
- Read: `lib/phone.js` — `background` 每一筆 `{ id, type, status, description, command, since }`（:142-148）
- Read: `assets/station/mobile.js` — 舊的 `refusal`（:292-297）、`codeIn`（:372-376）、`paceOf`（:330）
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F10.html` — `m-overview` 的字與順序（照 F12 總覽）
- Read: `.fankeel/build/task-20261116T163417/scratch/f10/ov.js` — mockup 總覽的畫法（:86-177）

**Interfaces:**
- Consumes: Task 1 的 `Mobile`、`usePoll`、`Poll`、`Problem`、`MRow`、`MGate`、`MQuestion`、`leftOf`、`hhmm`、`Gates`、`Sessions`、`RcList`、`DoneList`；`postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>>`（A）；`Composer`、`ScanQr`（K2）；`lib/overview-fields.json`（P1）
- Produces: `export const FIELDS: readonly string[]`（就是 `overview-fields.json` 的 `fields`）；`export type MPhone`；`paceOf(resets: number | null, span: number, now: number): number | null`、`kilo(n: number): string`、`clashOf(me: Extra | null, all: Extra[]): { file: string; holders: Extra[] }[]`、`codeIn(text: string): string | null`、`deviceName(ua: string): string`、`sayRefusal(status: number, why: string): string`；DOM：`[data-block="m-overview"]` 裡每個欄位一個 `[data-field="<key>"]`，順序同 `FIELDS`（沒有資料的 `gate`、`clash`、`away` 不出現，其餘五個一定出現）

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. **Write the failing test.** 先確認 `lib/overview-fields.json`、`station-ui/src/components/MobileMedia.tsx` 存在且形狀照索引（Risks 第二條）。

   In `station-ui/src/components/Mobile.test.tsx`, replace the line that imports from the component (`import { Mobile, answersOf, durOf, leftOf, tabOf } …`) with:

   ```tsx
   import overview from '../../../lib/overview-fields.json';
   import type { StationData } from '@/lib/route';
   import { FIELDS, Mobile, answersOf, clashOf, codeIn, durOf, kilo, leftOf, paceOf, sayRefusal, tabOf } from './Mobile';

   vi.mock('@/components/MobileMedia', () => ({
     Composer: (p: { onSend(text: string): void }) => <button type="button" onClick={() => p.onSend('下一句')}>送出下一句</button>,
     ScanQr: (p: { onCode(text: string): void }) => <button type="button" onClick={() => p.onCode('https://pc.tail.ts.net/m#/pair/ab12cd34')}>掃到了</button>,
   }));
   ```

   In `station-ui/src/components/Mobile.test.tsx`, append at the end of the file:

   ```tsx
   const FIVE = 5 * 3600e3;
   const SEVEN = 7 * 864e5;
   const PHONE = {
     id: GATE.id, root: GATE.root, task: GATE.task, project: 'fankeel', stage: 'design', route: GATE.route, state: 'gate', attached: false,
     gate: { questions: GATE.questions, since: GATE.since, until: GATE.until },
     background: [{ id: 'a1', type: 'local_agent', status: 'running', description: 'reviewer', command: '', since: T0 }, { id: 'b1', type: 'local_bash', status: 'running', description: '', command: 'npm test', since: T0 }],
     context: { tokens: 412000, at: 800000, window: null },
     limits: { at: T0, five: 38, fiveResets: T0 + 0.48 * FIVE, seven: 61, sevenResets: T0 + 0.47 * SEVEN },
   };
   const AWAY = { since: T0 - 37 * 60e3, minutes: 37, preanswered: ['survey'], stopped: null };
   const withAway = () => model({ tasks: [row(GATE.id, 'TODO 全表盤點', 'gate', { gate: true, stage: 'design', away: AWAY }), row('529b3329', '合成聲音資料', 'running')] });
   const DATA = { sessions: [
     { id: GATE.id, state: 'live', task: 'TODO 全表盤點', stage: 'design', claims: ['station-ui/src/App.tsx', 'lib/mobile.js'], notes: ['design：Band 拿掉'], next: '等你回答 design 的關卡', model: 'opus 5.5', effort: 'high', bridge: true, version: '0.234.0', usd: 2.57, agentUsd: 1.64 },
     { id: '529b3329', state: 'live', task: '合成聲音資料', stage: 'build', claims: ['station-ui/src/App.tsx'] },
   ] } as unknown as StationData;
   const order = () => Array.from(document.querySelectorAll<HTMLElement>('[data-block="m-overview"] [data-field]')).map((e) => e.dataset.field);
   const field = (k: string) => document.querySelector('[data-block="m-overview"] [data-field="' + k + '"]')!.textContent!;

   describe('Mobile 總覽 — lib/overview-fields.json', () => {
     it('FIELDS is the shared list read from lib/overview-fields.json', () => {
       expect(FIELDS).toEqual(overview.fields);
       expect(overview.fields).toEqual(['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']);
     });
     it('with every field fed, the overview carries one data-field per key, in the file’s order', async () => {
       stub({ '/station/mobile.json': json(withAway()), '/station/phone.json': json(PHONE) });
       render(<Mobile data={DATA} load={LOAD} now={T0} reload={() => {}} />);
       await screen.findByText('412k/800k');
       expect(order()).toEqual(overview.fields);
       expect(field('gate')).toContain('還 98 秒');
       expect(field('clash')).toContain('1 個檔 · 1 個 session');
       expect(field('away')).toMatch(/離開中 37 分[\s\S]*代答 1 站/);
       expect(field('task')).toMatch(/等你回答 design 的關卡[\s\S]*opus 5\.5 · high[\s\S]*✓ 連著/);
       expect(field('limits')).toMatch(/38%[\s\S]*61% \+8%/);
       expect(field('summary')).toMatch(/背景代理\s*1[\s\S]*背景終端\s*1[\s\S]*筆記/);
       expect(field('spend')).toContain('已知 $4.21');
       expect(field('foot')).toContain('fankeel v0.234.0');
     });
     it('on the phone (no station-data) the order holds, clash is absent, and spend says why it is empty', async () => {
       stub({ '/station/mobile.json': json(withAway()), '/station/phone.json': json(PHONE) });
       mount();
       await screen.findByText('412k/800k');
       expect(order()).toEqual(overview.fields.filter((k) => k !== 'clash'));
       expect(field('spend')).toContain('手機讀不到花費');
       expect(field('task')).toContain('下一步：—');
     });
     it('a phone.json 500 says so and offers 重新讀取總覽', async () => {
       stub({ '/station/mobile.json': json(model()), '/station/phone.json': text('boom', 500) });
       mount();
       await screen.findByText('重新讀取總覽');
       expect(document.querySelector('[data-block="m-overview"]')!.textContent).toContain('讀不到總覽：/station/phone.json 回 500。');
     });
     it('helpers: window pace, kilo, clash, pairing code, say refusals', () => {
       expect([paceOf(T0 + 0.48 * FIVE, FIVE, T0), paceOf(null, FIVE, T0)]).toEqual([52, null]);
       expect([kilo(412000), kilo(1_250_000)]).toEqual(['412k', '1.3M']);
       const all = DATA.sessions as unknown as Parameters<typeof clashOf>[1];
       expect(clashOf(all[0], all)).toEqual([{ file: 'station-ui/src/App.tsx', holders: [all[1]] }]);
       expect([codeIn('https://x/m#/pair/ab12cd34'), codeIn(' zz99yy88 '), codeIn('short')]).toEqual(['AB12CD34', 'ZZ99YY88', null]);
       expect(sayRefusal(400, 'a message is at most 4000 characters')).toBe('訊息超過 4000 個字，所以沒送出。刪短或拆成兩則再送。');
     });
   });

   describe('Mobile — Composer and pairing', () => {
     it('the composer posts /phone/say for the selected session and says why a refusal happened', async () => {
       const hits = stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE), '/phone/say': text('a message is already waiting for this turn to end\n', 409) });
       mount();
       fireEvent.click(await screen.findByRole('button', { name: '送出下一句' }));
       expect((await screen.findByText(/上一則還在等這一輪結束/)).getAttribute('role')).toBe('alert');
       const body = new URLSearchParams(hits.find((h) => h.url === '/phone/say')!.init!.body as string);
       expect([body.get('root'), body.get('id'), body.get('text')]).toEqual([GATE.root, GATE.id, '下一句']);
     });
     it('the 遠端 tab scans a QR and pairs with its code', async () => {
       const hits = stub({ '/station/mobile.json': json(model()), '/station/remote/pair': json({ device: { id: 'd1' } }, 201) });
       window.location.hash = '#/rc';
       mount();
       fireEvent.click(await screen.findByRole('button', { name: '掃桌機測站上的 QR' }));
       fireEvent.click(screen.getByRole('button', { name: '掃到了' }));
       await screen.findByText('配對好了，這頁會接著讀電腦上的 session');
       expect(new URLSearchParams(hits.find((h) => h.url === '/station/remote/pair')!.init!.body as string).get('code')).toBe('AB12CD34');
     });
   });
   ```

   `postForm` 的 body 是 `new URLSearchParams(fields)`（索引 `## 共用介面` fetch.ts 列）；`new URLSearchParams(x)` 收字串也收另一個 `URLSearchParams`，所以測試兩種都讀得出來。

2. **Run it and watch it fail.** 這一步也是 Risks 第一條的探針。

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   ```

   Expected: fails on the missing names (`FIELDS`, `clashOf`, …); Task 1's tests still pass. If the failure instead says the JSON under `lib/` cannot be resolved or is outside the serving allow list, stop and report (Risks 第一條).

3. **Write the minimal implementation.**

   In `station-ui/src/components/Mobile.tsx`, replace the lucide import line and the `getJson` import line with:

   ```tsx
   import { Bot, Check, ChevronRight, CircleAlert, CircleCheck, CirclePause, FileText, Flag, House, Moon, QrCode, Smartphone, SquareTerminal, Sun, X } from 'lucide-react';
   import { Composer, ScanQr } from '@/components/MobileMedia';
   import { getJson, postForm } from '@/lib/fetch';
   import overviewFields from '../../../lib/overview-fields.json';
   ```

   In `station-ui/src/components/Mobile.tsx`, insert above `export function Mobile(`:

   ```tsx
   /** 總覽欄位的唯一清單：lib/overview-fields.json，Pane（hooks/pane-status.ts）與 /m 共用（design Files 表）。 */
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
   /** 撞檔：這個 session 認領的檔也被別的在跑的 session 認領。 */
   export function clashOf(me: Extra | null, all: Extra[]) {
     return (me?.claims ?? []).map((file) => ({ file, holders: all.filter((s) => s.id !== me!.id && s.state === 'live' && (s.claims ?? []).includes(file)) })).filter((c) => c.holders.length > 0);
   }
   /** 桌機 QR 帶的配對網址裡的碼，或直接打的 8 個字（舊 /m codeIn，assets/station/mobile.js:372）。 */
   export const codeIn = (text: string) => (/#\/pair\/([A-Za-z0-9]{8})(?![A-Za-z0-9])/.exec(text) || /^\s*([A-Za-z0-9]{8})\s*$/.exec(text))?.[1].toUpperCase() ?? null;
   export const deviceName = (ua: string) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : '手機');
   const SAY: Record<string, string> = {
     'the message is empty': '訊息是空的，所以沒送出。打幾個字再送。',
     'the phone has not attached this session': '這支手機還沒接手這個 session，所以沒送出。先在電腦打 /fankeel-phone，這回合結束後再送。',
     'a message is already waiting for this turn to end': '上一則還在等這一輪結束才會送進去，所以這則沒收下。等它送進去再送，不用重按。',
     'no such session': '測站找不到這個 session（可能已結束），所以沒送出。回清單重新選一個。',
   };
   /** lib/phone.js 用英文回的原因，換成發生什麼、為什麼、下一步（舊 /m refusal，assets/station/mobile.js:292）。 */
   export function sayRefusal(status: number, why: string) {
     const m = /^a message is at most (\d+) characters$/.exec(why);
     if (m) return '訊息超過 ' + m[1] + ' 個字，所以沒送出。刪短或拆成兩則再送。';
     return status === 0 ? '送不到 station serve：確認電腦醒著，再送一次。' : (SAY[why] ?? '測站沒收下（' + status + '）：' + why);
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
     return <details className="m-fold" open={open}><summary className="m-fold-h"><span className="m-fold-n">{name}</span>{count && <span className="m-fold-c tabular-nums">{count}</span>}</summary><div className="m-fold-b">{children}</div></details>;
   }
   function Overview({ row, gate, phone, extra, all, now, sent }: { row: MRow | null; gate: MGate | null; phone: Poll<MPhone>; extra: Extra | null; all: Extra[]; now: number; sent: boolean }) {
     const head = <div className="m-sec-head"><h2 id="ov-h" className="sd-h2">總覽</h2>{row && <span className="text-muted-foreground m-ov-of" dir="auto" title={row.task}>{row.task}</span>}</div>;
     if (!row) return <section data-block="m-overview" className="m-sec m-ov" aria-labelledby="ov-h">{head}<p className="sd-p">沒有 session 開著遠端。</p>
       <p className="sd-p text-muted-foreground">在電腦的 session 裡打 <code>/remote-control</code>，它的總覽就會出現在這裡；也可以在下面的清單點一個 session 看它的總覽。</p></section>;
     const p = phone.data;
     const g = p?.gate ?? (gate ? { questions: gate.questions, since: gate.since, until: gate.until } : null);
     const clash = clashOf(extra, all);
     const a = row.away;
     const cells: Record<string, ReactNode> = {
       gate: !g ? null : sent
         ? <div className="m-need" role="status"><div className="m-need-h"><span className="sd-badge sd-badge-ok"><Check aria-hidden="true" />已送出</span><span className="text-muted-foreground">等 session 接手</span></div></div>
         : <div className="m-need" role="status"><div className="m-need-h"><b>gate 在等</b><span className="m-gate-left tabular-nums">還 {leftOf(g.until, now).toLocaleString('zh-Hant')} 秒</span></div><p className="m-need-p" dir="auto">{g.questions[0]?.question ?? ''}</p></div>,
       clash: !clash.length ? null : (
         <div className="m-need">
           <div className="m-need-h"><Flag className="m-warn-ink" aria-hidden="true" /><b className="m-warn-ink">撞檔</b><span className="m-need-c tabular-nums">{clash.length} 個檔 · {new Set(clash.flatMap((c) => c.holders.map((h) => h.id))).size} 個 session</span></div>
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
         <Fold name="花費" count={extra ? '已知 ' + usd((extra.usd ?? 0) + (extra.agentUsd ?? 0)) : '—'}>
           {extra ? <p className="m-meta"><span>主對話 {usd(extra.usd ?? 0)}</span><span>agent {usd(extra.agentUsd ?? 0)}</span></p> : <p className="sd-p text-muted-foreground">手機讀不到花費；在電腦上開 station 的「花費」頁看。</p>}
         </Fold>
       ),
       foot: (
         <Fold name={'fankeel v' + (extra?.version ?? '—')}>
           <p className="m-meta"><span>fankeel v{extra?.version ?? '—'}</span><code className="sd-code">{row.id.slice(0, 8)}</code><span>/fankeel-panel 關閉</span></p>
         </Fold>
       ),
     };
     return (
       <section data-block="m-overview" className="m-sec m-ov" aria-labelledby="ov-h" aria-busy={phone.loading || undefined}>
         {head}
         {phone.error && <Problem why={'讀不到總覽：/station/phone.json 回 ' + (phone.error.status || '不了') + '。'} next={'畫面停在 ' + hhmm(phone.at) + ' 讀到的樣子；ctx、5h、7d 的數字可能已經變了。'} act="重新讀取總覽" onRetry={phone.retry} />}
         {FIELDS.map((k) => (cells[k] ? <div key={k} data-field={k}>{cells[k]}</div> : null))}
       </section>
     );
   }
   function Pair({ auto, onPaired }: { auto: string | null; onPaired(): void }) {
     const [scan, setScan] = useState(false);
     const [typed, setTyped] = useState('');
     const [said, setSaid] = useState<string | null>(null);
     const pair = async (text: string) => {
       setScan(false); const code = codeIn(text);
       if (!code) return setSaid('配對碼是 8 個英文字母或數字');
       setSaid('配對中…');
       const r = await postForm('/station/remote/pair', { code, name: deviceName(navigator.userAgent) });
       if (!r.ok) return setSaid(r.status === 0 ? '連不到測站：再試一次' : '配對沒成功（' + r.status + '）：' + r.why);
       setSaid('配對好了，這頁會接著讀電腦上的 session'); onPaired();
     };
     useEffect(() => { if (auto) void pair(auto); }, [auto]);
     return (
       <section data-block="m-pair" className="m-sec" aria-labelledby="m-pair-h">
         <h2 id="m-pair-h" className="sd-h2">配對這支手機</h2>
         {scan
           ? <ScanQr onCode={(t) => void pair(t)} onCancel={() => setScan(false)} />
           : <Button variant="outline" className="m-btn" data-action="scan" onClick={() => setScan(true)}><QrCode aria-hidden="true" />掃桌機測站上的 QR</Button>}
         <form className="m-pair-type" onSubmit={(e) => { e.preventDefault(); void pair(typed); }}>
           <input className="m-own" aria-label="8 位配對碼" autoComplete="one-time-code" placeholder="8 位配對碼" value={typed} onChange={(e) => setTyped(e.target.value)} />
           <Button type="submit" variant="outline" className="m-btn" data-action="pair">配對這支手機</Button>
         </form>
         <p className="sd-p text-muted-foreground">QR 與 8 位配對碼在桌機的 設定 › 手機遠端。</p>
         {said && <p className="sd-p" role="status">{said}</p>}
       </section>
     );
   }
   ```

   In `station-ui/src/components/Mobile.tsx`, in `Mobile`, insert right after the line `const waiting = gates.filter((g) => !sent[g.id]).length;`:

   ```tsx
     const sel = rows.find((r) => r.id === selected) ?? null;
     const phone = usePoll<MPhone>(sel ? '/station/phone.json?id=' + encodeURIComponent(sel.id) : null, 2000);
     const extras = (data?.sessions ?? []) as unknown as Extra[];
     const extra = sel ? (extras.find((s) => s.id === sel.id) ?? null) : null;
     const [said, setSaid] = useState<string | null>(null);
     const [pairCode] = useState(() => codeIn(window.location.hash));
     const paired = () => { window.location.hash = '#/'; list.retry(); };
     const say = async (r: MRow, text: string) => {
       setSaid(null);
       const got = await postForm('/phone/say', { root: r.root, id: r.id, text, nonce: data?.nonce ?? '' });
       if (!got.ok) setSaid(sayRefusal(got.status, got.why));
     };
   ```

   In `station-ui/src/components/Mobile.tsx`, replace the whole `<main className="m-main">…</main>` block in `Mobile` with:

   ```tsx
           <main className="m-main">
             {tab === 'home' && pairCode && <Pair auto={pairCode} onPaired={paired} />}
             {(tab === 'home' || tab === 'ask') && <Gates poll={list} rows={rows.length} now={now} sent={sent} onOpen={(id) => setSheet({ id, error: null })} onUndo={undo} />}
             {tab === 'home' && list.error?.status === 401 && !pairCode && <Pair auto={null} onPaired={paired} />}
             {tab === 'home' && <Overview row={sel} gate={gates.find((g) => g.id === sel?.id) ?? null} phone={phone} extra={extra} all={extras} now={now} sent={Boolean(sel && sent[sel.id])} />}
             {tab === 'home' && sel && (
               <section data-block="m-composer" className="m-sec" aria-label="給 Claude 的下一句">
                 <Composer key={sel.id} sessionId={sel.id} root={sel.root} nonce={data?.nonce} onSend={(text) => void say(sel, text)} />
                 {said && <p className="m-field-err" role="alert">{said}</p>}
               </section>
             )}
             {tab === 'home' && <Sessions rows={rows} selected={selected} now={now} onPick={setPicked} />}
             {tab === 'rc' && <><RcList m={m} /><Pair auto={null} onPaired={paired} /></>}
             {tab === 'done' && <DoneList m={m} />}
           </main>
   ```

   In `station-ui/src/components/Mobile.css`, append above the `@media (prefers-reduced-motion: reduce)` line:

   ```css
   /* 總覽：Pane 的總覽分頁（mockup-F12.html），用 v2 token 畫；花費與 foot 在手機上收起 */
   .m-ov-of, .m-cfile, .m-crow-l { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .m-ov-of, .m-cfile { font-size: 12px; } .m-cfile { padding-block-start: 4px; font-family: var(--font-mono); }
   .m-need { display: flex; flex-direction: column; gap: 4px; padding: 8px; border-radius: 6px; background: color-mix(in oklch, var(--m-warn) 12%, transparent); font-size: 13px; line-height: 1.5; min-inline-size: 0; }
   .m-need-h, .m-holder { display: flex; align-items: center; gap: 8px; min-inline-size: 0; }
   .m-need-h svg, .m-crow svg { inline-size: 16px; block-size: 16px; flex-shrink: 0; }
   .m-gate-left, .m-need-c { margin-inline-start: auto; }
   .m-gate-left, .m-warn-ink { font-weight: 600; color: var(--m-warn); }
   .m-bad-ink { color: var(--destructive); font-weight: 600; } .m-ok-ink { color: var(--sd-ok); font-weight: 600; }
   .m-need-c, .m-holder-m, .m-away-sum, .m-meta, .m-fold-c, .m-crow-l { font-size: 12px; color: var(--muted-foreground); }
   .m-need-p, .m-next, .m-ov-task, .m-meta { margin: 0; overflow-wrap: anywhere; }
   .m-holder { align-items: baseline; padding-inline-start: 16px; }
   .m-holder-t, .m-fold-n { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
   .m-fold { border-block-start: 1px solid var(--border); }
   .m-fold-h { display: flex; align-items: center; gap: 8px; min-block-size: 44px; cursor: pointer; font-weight: 600; }
   .m-fold-b, .m-meters, .m-crows, .m-pair-type { display: flex; flex-direction: column; gap: 8px; }
   .m-fold-b { padding-block-end: 8px; } .m-ov-task { font-size: 16px; font-weight: 600; line-height: 1.4; }
   .sd-code { font-family: var(--font-mono); font-size: 12px; }
   .m-meta { display: flex; flex-wrap: wrap; gap: 4px 16px; }
   .m-meter { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; align-items: center; column-gap: 8px; font-size: 13px; }
   .m-meter-bar { position: relative; block-size: 8px; border-radius: 999px; background: var(--muted); overflow: hidden; } .m-meter-fill, .m-meter-mark { position: absolute; inset-block: 0; }
   .m-meter-fill { inset-inline-start: 0; background: var(--sd-ok); }
   .m-meter[data-paint="warn"] .m-meter-fill { background: var(--m-warn); } .m-meter[data-paint="over"] .m-meter-fill { background: var(--destructive); }
   .m-meter-mark { inline-size: 2px; background: var(--foreground); } .m-crow { display: grid; grid-template-columns: 16px auto minmax(0, 1fr) auto; align-items: center; gap: 8px; min-block-size: 44px; font-size: 13px; }
   .m-crow-v { grid-column: 4; font-weight: 600; }
   ```

4. **Run it and watch it pass.**

   ```
   cd station-ui && npx vitest run src/components/Mobile.test.tsx
   cd station-ui && npm run check
   cd station-ui && npm test
   ```

   Expected: every test in `Mobile.test.tsx` passes; `tsc --noEmit` prints nothing; the whole station-ui vitest run is green.

5. **Commit.**

   ```
   git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.css station-ui/src/components/Mobile.test.tsx
   git commit -m "feat: station v2 /m — overview in overview-fields.json order, limits, composer, pairing"
   ```

## Coverage

| promise | task |
|---|---|
| F10 guest 手機回 gate：/m 首頁 → /m (new React，phone)，gate 卡，「sheet 送出後卡片標「已送出」，`data-action="open-gate"`」 | Task 1 |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在且按下後狀態變成 done when 那一格 — `open-gate` 與 `answer` 這一半 | Task 1 |
| `tests/overview-parity.test.js`（新）：同一份 entry fixture，Pane `statusRows` 的總覽欄位與 /m 總覽欄位都等於 `overview-fields.json` — /m 的一半：`Mobile` 的總覽每欄一個 `data-field`，順序同 `fields`，由 `Mobile.test.tsx` import 那份 JSON 斷言 | Task 2 |
| When 人在外面開著 Remote Control，guest wants to 在手機上看概覽並回 gate，so that 不用回電腦。（/m） | Task 1、Task 2 |
| 舊 /m 的上傳、附檔、語音、掃 QR 照舊版搬進 F10 — K1 這邊把 K2 的 `Composer` 放在總覽下、`ScanQr` 放在配對區 | Task 2 |
| F10 總覽的計畫步驟、待辦四類、route 環的每站作業與等 gate 分鐘 | struck — `/station/mobile.json`、`/station/phone.json` 都不帶，手機上也不讀 station-data.js（`scripts/station.js:1071`）；要畫得先加端點欄位，不在本組 owns |
| 舊 /m 的 session 六分頁、接手／交還、多台電腦切換、帳號篩選、未登記 session、流程圖標記 | struck — F10 mockup 沒畫；交回派工的 session 決定是否另開一組 |
