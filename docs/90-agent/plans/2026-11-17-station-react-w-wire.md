---
status: design-intent
last_verified: 2026-11-17
---

# TODO 全表盤點：station 整套搬到 React — W wire Implementation Plan

**Goal:** `App.tsx` 依 `parseRoute(location.hash).page` 把 11 個頁元件接進 Shell、`/m` 畫不包 Shell 的 `Mobile`、⌘K 經 `docQuery` 帶出「文件」組，每頁 flow 表的 `data-action` 從 App 進得去，然後重建並 commit `assets/station-v2/`，把根目錄 bundle 測試的期望改成新首頁。
**Architecture:** App 照舊每 3 秒讀 `station-data.js`（`useStation`，`App.tsx:19-36`），多一個 `useRoute()` 讀 `location.hash` 並聽 `hashchange`；`ROUTED: Record<Exclude<PageKey, 'home'>, ComponentType<PageProps>>` 選頁，`home` 只畫 `Home` 的「等你」。`location.pathname === '/m'` 時整頁只回 `Mobile`。閘門抽屜、⌘K 與 toast 留在 App，頁經 `PageProps.openGate` 開抽屜；⌘K 的輸入經 `Palette.onQuery` 交給 `docQuery(setDocHits)`，結果是 `paletteGroups` 的第三個參數。
**Tech Stack:** React 19.3.1、vite 8.3.8（`build.lib` IIFE）、TypeScript 7.0.2（strict）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3（`station-ui/package.json`）；根目錄 Node `>=22.13`（`package.json` `engines`），`node --test`。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

索引：[2026-11-17-station-react-index.md](2026-11-17-station-react-index.md)，本組是 `W wire`。它排在 A 與每一個頁組（B1、C、D、E、F、G、H1、H2、I、J1、K1、L1）之後，Y 與 X 再接在它後面（build order）。頁組的計畫檔已在 `docs/90-agent/plans/2026-11-17-station-react-*.md`，Task 2 的 fixture 是從它們的測試抄來的；其中 A、B1、B2、H1、H2、J1、J2、K2 寫這份計畫時正在改，所以兩邊不一樣時一律照索引 `## 共用介面` 的形狀（例如 palette 照索引的 `docQuery`，不照 H2 計畫裡的舊 `searchDocs`）。

## Global Constraints

- 來源：`.fankeel/map.md`（generated at HEAD `e9a7cd3e7`）、`CONTRIBUTING.md`、`package.json`、`station-ui/package.json`、`station-ui/vite.config.ts`、`station-ui/tsconfig.json`、`tests/station-v2-bundle.test.js`。專案根沒有 CLAUDE.md（`CONTRIBUTING.md:8`）。
- 本組只寫 `station-ui/src/App.tsx`、`station-ui/src/App.test.tsx`、`assets/station-v2/`、`tests/station-v2-bundle.test.js`（索引 W 列的 owns；`station-ui/src/main.tsx` 也歸本組，但本計畫不需要改它）。其他檔一律 `Read:`，別組的名字只取 `## 共用介面` 列出的。
- 不加依賴（`CONTRIBUTING.md:41`）；`station-ui/package.json` 的 devDependencies 一個不動，所以 `NOTICE.md` 不用改（`tests/station-v2-bundle.test.js:60-68`）。
- `src/` 裡被打包的程式不得用 `import()`、不得讀 `import.meta`（`station-ui/src/main.tsx:2`；`tests/station-v2-bundle.test.js:41-47` 斷言 `app.js` 沒有 `import.meta`、沒有 `import(`、沒有 `process.env`，且能當 classic script 解析）。測試檔不進 bundle，`App.test.tsx` 可以用 `import.meta.url`。
- `npm run build` 是 `vite build`，`emptyOutDir: true`，輸出到 `../assets/station-v2/`，只有 `index.html`、`app.js`、`app.css` 三個檔（`station-ui/vite.config.ts:49-59`；`tests/station-v2-bundle.test.js:30-32` 斷言目錄恰好是這三個）。
- vitest 收 `src/**/*.test.{ts,tsx}`（A 組改過，索引 `vite.config.ts` 列），環境 jsdom，setup 是 `./src/vitest-setup.ts`。implementer 只跑自己的測試檔：`cd station-ui && npx vitest run src/App.test.tsx`；收尾時 `cd station-ui && npm run check`（`tsc --noEmit`）與 `npm test`（`vitest run`）都要綠。
- TypeScript `strict: true`、`isolatedModules: true`、`allowJs: true`、`types: ["vite/client", "node"]`、`paths: { "@/*": ["./src/*"] }`（`station-ui/tsconfig.json`）。
- 程式風格照 `station-ui/src/App.tsx` 現狀：2 格空白、單引號、分號、檔頭兩三行中文註解說這個檔做什麼、`@/` 別名匯入。根目錄測試照 `tests/station-v2-bundle.test.js`：`'use strict'`、4 格空白、`node:test` 與 `node:assert/strict`。
- `tests/station-v2-bundle.test.js` 的兩條瀏覽器測試要 `FANKEEL_BROWSER` 設成 Chrome 的完整路徑才不會 skip（`tests/station-v2-bundle.test.js:49,70`，`lib/browser.js` 的 `findBrowser`）。這個檔歸本組（索引 W 列），`tests/` 其餘歸 X。
- Commit 訊息照 `git log`：`feat: …`、`test: …`、`chore: …`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。升版在 land 做，不是本組的任務（索引 :19）。

## Risks

- A 組把 Home 改成只畫「等你」，`Home.tsx` 不再有 `data-block="home"`、`home-running`、`home-spend`，而 `tests/station-v2-bundle.test.js:55` 還在找這三個 — Task 1 — App 的首頁外框帶 `data-block="home"`；Task 2 — Step 4 把 `:55` 的清單改成去掉 `home-running`、`home-spend`，加上七個 flow action，讓根目錄 `npm test` 照樣綠。
- `palette.js` 是 JS，`DocHit` 是 H1 用 JSDoc `@typedef` 匯出的型別 — Task 1 — `import type { DocHit, PaletteItem } from '@/lib/palette.js'`；`npm run check` 若說 `DocHit` 不存在，是 H1 沒把它寫成 typedef，停下來回報（索引「palette」列有這個名字），不在 App 自己定義。
- 頁組計畫還在改（A、B1、B2、H1、H2、J1、J2、K2），Task 2 抄的 fixture 可能跟最後寫進 repo 的頁測試不一樣 — Task 2 — Step 1 先逐列打開 `Read:` 裡那頁的 `*.test.tsx`（已寫好的檔，不是計畫），網址或欄位跟這裡的 `serve()`、`stationOf()` 不同時照頁測試改。
- 頁元件的名字 `Session` 與 `@/lib/model.js` 的型別 `Session` 撞名 — Task 1 — 元件以 `Session as SessionPage` 匯入。
- `vi.mock` 工廠會被提到 import 之前，工廠裡不能用外面的變數 — Task 1 — 共用的東西全部放在 `vi.hoisted` 回的物件裡，`createElement` 在工廠裡 `await import('react')`；Step 2 先跑一次確認 14 個 mock 都解析得到（頁組沒做完時這一步會以「找不到模組」失敗，這就是 W 排在最後的原因）。
- jsdom 的 `hashchange` 是非同步排進去的，且會被 fake timers 吞掉 — Task 1 — 測試改 hash 之後自己 `dispatchEvent(new HashChangeEvent('hashchange'))`，不等 jsdom。
- `docQuery` 每次 render 都新做一個的話，200 ms 去抖每 3 秒被輪詢重設 — Task 1 — `useMemo(() => docQuery(setDocHits), [])`，測試斷言輪詢之後 `onQuery` 還是同一個函式。

## Task 1: App 依 hash 選頁、/m 畫 Mobile、首頁只畫等你、⌘K 帶文件

**Files:**
- Modify: `station-ui/src/App.tsx` — 加 `useRoute()`、`ROUTED` 對照表、`/m` 分支、`docHits` 與 `docQuery`；Shell 多傳 `current`；Home 只傳 `waiting, load, onOpen`；Palette 多傳 `onQuery`；拿掉不再用的 `stopped`、`spend` 與它們的匯入
- Test: `station-ui/src/App.test.tsx`
- Read: `station-ui/src/lib/route.ts` — `parseRoute`、`hrefOf`、`PageKey`、`PageProps`、`StationData`（A 組）
- Read: `station-ui/src/components/Shell.tsx` — props 加了 `current?: PageKey`（A 組）
- Read: `station-ui/src/components/Home.tsx` — `Home({ waiting, load, onOpen })`（A 組）
- Read: `station-ui/src/lib/palette.js` — `paletteGroups(waiting, running, docs = [])`、`docQuery`、`DocHit`（H1 組）
- Read: `station-ui/src/components/Palette.tsx` — 多了 `onQuery?(q: string): void`（H1 組）
- Read: `station-ui/src/components/Session.tsx` — `Session(props: PageProps)`（B1 組）
- Read: `station-ui/src/components/GatePage.tsx` — `GatePage(props: PageProps)`（L1 組）
- Read: `station-ui/src/components/Live.tsx` — `Live(props: PageProps)`（C 組）
- Read: `station-ui/src/components/Sessions.tsx` — `Sessions(props: PageProps)`（D 組）
- Read: `station-ui/src/components/List.tsx` — `List(props: PageProps)`（E 組）
- Read: `station-ui/src/components/Spend.tsx` — `Spend(props: PageProps)`（F 組）
- Read: `station-ui/src/components/Projects.tsx` — `Projects(props: PageProps)`（G 組）
- Read: `station-ui/src/components/Project.tsx` — `Project(props: PageProps)`（G 組）
- Read: `station-ui/src/components/Docs.tsx` — `Docs(props: PageProps)`（H2 組）
- Read: `station-ui/src/components/Weekly.tsx` — `Weekly(props: PageProps)`（I 組）
- Read: `station-ui/src/components/Settings.tsx` — `Settings(props: PageProps)`（J1 組）
- Read: `station-ui/src/components/Mobile.tsx` — `Mobile({ data, load, now, reload })`（K1 組）
- Read: `station-ui/src/lib/poll.js` — `POLL_MS, START, loadOf, readOnce, step`，不改
- Read: `station-ui/src/lib/model.js` — `gateOf, isWaiting, runningOf, waitingOf` 與型別 `Session`
- Read: `station-ui/src/lib/answer.js` — `HOLD_MS, sendHeld`，不改
- Read: `station-ui/src/components/GateDrawer.tsx` — `GateDrawer, GateToaster, HeldToast`，不改

**Interfaces:**
- Consumes: `parseRoute(hash: string): Route`、`type Route = { page: PageKey; parts: string[]; query: URLSearchParams }`、`type PageKey`、`type PageProps = { data: StationData | null; load: Load; now: number; route: Route; go(hash: string): void; reload(): void; openGate(id: string): void }`、`type StationData`（`@/lib/route`，A）；`Shell` 的 `current?: PageKey`（A）；`Home(props: { waiting: WaitingCard[]; load: Load; onOpen(id: string): void })`（A）；`Session`、`GatePage`、`Live`、`Sessions`、`List`、`Spend`、`Projects`、`Project`、`Docs`、`Weekly`、`Settings`，各自 `(props: PageProps) => JSX.Element`，模組是 `@/components/<名字>`（B1、L1、C、D、E、F、G、H2、I、J1）；`Mobile(props: { data: StationData | null; load: Load; now: number; reload(): void }): JSX.Element`（K1）；`paletteGroups(waiting, running, docs: DocHit[] = [])`、`docQuery(onHits: (hits: DocHit[]) => void, fetchImpl?: typeof fetch, wait = 200): (q: string) => void`、`type DocHit`、`Palette` 的 `onQuery?(q: string): void`（H1）
- Produces: `export default function App(): JSX.Element`（`main.tsx:6` 匯入，形狀不變）。頁拿到的 `go(hash)` 是把 `location.hash` 設成 `hash`；`openGate(id)` 打開 App 的閘門抽屜；`reload()` 立刻再讀一次 `station-data.js`；首頁外框是 `data-block="home"`

**Flows:** F1, F2, F3, F4, F5, F6, F7, F8, F9, F10, F11

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. **Write the failing test.** 把 `station-ui/src/App.test.tsx` 開頭三行匯入換掉，並在匯入之後、`it('draws the ready marker …')` 之前加上 mock 外殼。每個 App 匯入的頁模組都被包一層：包裝記下 App 傳的 props，`h.real` 沒開時什麼都不畫；Shell 與 Palette 永遠畫真的，所以 `data-v2-ready` 與 ⌘K 照舊在。

   In `station-ui/src/App.test.tsx`, replace lines 1-3 with:

   ```tsx
   import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
   import App from './App';
   import { hrefOf, parseRoute } from '@/lib/route';
   import type { PageKey, Route } from '@/lib/route';

   // Every page module App imports is wrapped: the wrapper records the props App passed under the
   // page's key and draws nothing, unless h.real is on (the reachability describe) or it is always drawn.
   const h = vi.hoisted(() => {
     const state = { props: new Map<string, Record<string, unknown>>(), real: false };
     const wrap = async (name: string, key: string, load: () => Promise<Record<string, unknown>>, always = false) => {
       const m = await load();
       const { createElement } = await import('react');
       const Real = m[name];
       const Wrapped = (p: Record<string, unknown>) => {
         state.props.set(key, p);
         return always || state.real ? createElement(Real as never, p as never) : null;
       };
       return { ...m, [name]: Wrapped };
     };
     return Object.assign(state, { wrap });
   });
   vi.mock('@/components/Shell', (orig) => h.wrap('Shell', 'shell', orig, true));
   vi.mock('@/components/Palette', (orig) => h.wrap('Palette', 'palette', orig, true));
   vi.mock('@/components/Live', (orig) => h.wrap('Live', 'live', orig));
   vi.mock('@/components/Session', (orig) => h.wrap('Session', 'session', orig));
   vi.mock('@/components/GatePage', (orig) => h.wrap('GatePage', 'gate', orig));
   vi.mock('@/components/Sessions', (orig) => h.wrap('Sessions', 'sessions', orig));
   vi.mock('@/components/List', (orig) => h.wrap('List', 'list', orig));
   vi.mock('@/components/Spend', (orig) => h.wrap('Spend', 'spend', orig));
   vi.mock('@/components/Projects', (orig) => h.wrap('Projects', 'projects', orig));
   vi.mock('@/components/Project', (orig) => h.wrap('Project', 'project', orig));
   vi.mock('@/components/Docs', (orig) => h.wrap('Docs', 'docs', orig));
   vi.mock('@/components/Weekly', (orig) => h.wrap('Weekly', 'weekly', orig));
   vi.mock('@/components/Settings', (orig) => h.wrap('Settings', 'settings', orig));
   vi.mock('@/components/Mobile', (orig) => h.wrap('Mobile', 'mobile', orig));
   ```

   Then append to the end of `station-ui/src/App.test.tsx` (after the `describe('App hold, undo and refusal', …)` block):

   ```tsx
   type Seen = { route: Route; data: { sessions: unknown[] } | null; now: number; load: unknown; go(hash: string): void; reload(): void; openGate(id: string): void };
   type Pal = { onQuery?(q: string): void; groups: { heading: string; items: { kind: string; href?: string }[] }[] };
   // H2 的 Docs.test.tsx 的 hit()：/station/search 回的一筆。
   const HIT = { project: 'fankeel', pkey: 'F:/ymlab/fankeel', path: 'docs/a.md', title: 'A 頁', role: 'decision', count: 3, before: '… ', hit: 'Band', after: ' 第一列' };

   describe('App routes location.hash to a page inside the Shell', () => {
     let reads: number;
     let searched: string[];

     beforeEach(() => {
       vi.useFakeTimers();
       h.props.clear();
       reads = 0;
       searched = [];
       const t = Date.now();
       const sessions = [sessionOf('aaaaaaaa-1', '任務甲', '甲要進 design 嗎？', t - 120e3), sessionOf('bbbbbbbb-2', '任務乙', '乙要進 design 嗎？', t - 60e3)];
       vi.stubGlobal('fetch', async (url: string) => {
         if (String(url).startsWith('/station/search')) {
           searched.push(String(url));
           return new Response(JSON.stringify({ q: 'Band', n: 1, hits: [HIT] }));
         }
         reads++;
         return { ok: true, status: 200, text: async () => 'window.STATION = ' + JSON.stringify({ nonce: 'n', sessions }) + ';\n' };
       });
     });
     afterEach(() => {
       vi.unstubAllGlobals();
       vi.useRealTimers();
       history.replaceState(null, '', '/');
     });

     const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
     const at = async (url: string) => {
       history.replaceState(null, '', url);
       render(<App />);
       await pass(0);
     };
     const page = (key: string) => h.props.get(key) as unknown as Seen | undefined;
     const pal = () => h.props.get('palette') as unknown as Pal;
     const hop = (hash: string) => act(() => {
       location.hash = hash;
       window.dispatchEvent(new HashChangeEvent('hashchange'));
     });

     const ROUTES: [string, PageKey][] = [
       ['#/live', 'live'],
       ['#/s/aaaaaaaa-1', 'session'],
       ['#/s/aaaaaaaa-1/talk', 'session'],
       ['#/s/aaaaaaaa-1/gate', 'gate'],
       ['#/sessions', 'sessions'],
       ['#/list', 'list'],
       ['#/spend', 'spend'],
       ['#/spend/quota7', 'spend'],
       ['#/projects', 'projects'],
       ['#/p/fankeel', 'project'],
       ['#/p/fankeel/todo/station-101', 'project'],
       ['#/docs', 'docs'],
       ['#/docs/prose', 'docs'],
       ['#/docs?path=docs%2Fa.md', 'docs'],
       ['#/weekly', 'weekly'],
       ['#/weekly/2026-11-14', 'weekly'],
       ['#/settings', 'settings'],
     ];
     const KEYS = ['live', 'session', 'gate', 'sessions', 'list', 'spend', 'projects', 'project', 'docs', 'weekly', 'settings', 'mobile'];

     it.each(ROUTES)('%s draws %s with PageProps, the Shell current on it and no Home', async (hash, key) => {
       await at('/' + hash);
       const p = page(key);
       expect(p).toBeDefined();
       expect(p!.route.page).toBe(key);
       expect(p!.route.parts).toEqual(parseRoute(hash).parts);
       expect(p!.route.query.toString()).toBe(parseRoute(hash).query.toString());
       expect(p!.data?.sessions).toHaveLength(2);
       expect(typeof p!.now).toBe('number');
       for (const f of ['go', 'reload', 'openGate'] as const) expect(typeof p![f]).toBe('function');
       expect(h.props.get('shell')?.current).toBe(key);
       expect(document.querySelector('[data-v2-ready="1"]')).not.toBeNull();
       expect(document.querySelector('[data-block="home-waiting"]')).toBeNull();
       for (const other of KEYS.filter((k) => k !== key)) expect(h.props.has(other)).toBe(false);
     });

     it.each(['', '#/', '#/nope'])('%j draws Home with only the waiting cards, the Shell current on home', async (hash) => {
       await at('/' + hash);
       expect(h.props.get('shell')?.current).toBe('home');
       expect(document.querySelector('[data-block="home"] [data-block="home-waiting"]')!.textContent).toContain('任務甲');
       for (const k of KEYS) expect(h.props.has(k)).toBe(false);
     });

     it('a hashchange moves to the next page, and go() is what a page uses to get there', async () => {
       await at('/' + hrefOf('home'));
       hop('#/live');
       await pass(0);
       expect(page('live')).toBeDefined();
       act(() => page('live')!.go('#/sessions'));
       window.dispatchEvent(new HashChangeEvent('hashchange'));
       await pass(0);
       expect(location.hash).toBe('#/sessions');
       expect(page('sessions')?.route.page).toBe('sessions');
     });

     it('openGate from a page opens the gate drawer on that session', async () => {
       await at('/#/live');
       act(() => page('live')!.openGate('aaaaaaaa-1'));
       await pass(0);
       expect(document.querySelector('[data-block="gate-drawer"]')!.textContent).toContain('甲要進 design 嗎？');
     });

     it('reload from a page reads station-data.js again at once', async () => {
       await at('/#/live');
       const before = reads;
       act(() => page('live')!.reload());
       await pass(0);
       expect(reads).toBe(before + 1);
     });

     it('⌘K typing goes through docQuery to /station/search and the hits come back as the 文件 group', async () => {
       await at('/#/');
       const ask = pal().onQuery;
       expect(typeof ask).toBe('function');
       await pass(3000);
       expect(pal().onQuery).toBe(ask);
       act(() => ask!('Band'));
       await pass(250);
       expect(searched).toHaveLength(1);
       expect(searched[0]).toContain('q=Band');
       const docs = pal().groups.find((g) => g.heading === '文件');
       expect(docs?.items.map((i) => [i.kind, i.href])).toEqual([['href', '#/docs?path=' + encodeURIComponent('docs/a.md')]]);
     });

     it.each(['/m', '/m#/live'])('%s draws Mobile with data, load, now and reload, and no Shell', async (url) => {
       await at(url);
       const p = h.props.get('mobile')!;
       expect(p).toBeDefined();
       expect(Object.keys(p).sort()).toEqual(['data', 'load', 'now', 'reload']);
       expect((p.data as { sessions: unknown[] }).sessions).toHaveLength(2);
       for (const k of ['shell', 'palette', 'live']) expect(h.props.has(k)).toBe(false);
       expect(document.querySelector('[data-v2-ready="1"]')).toBeNull();
     });
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   cd station-ui && npx vitest run src/App.test.tsx
   ```

   預期：路由那幾條失敗（App 還只畫 Home，`h.props` 裡沒有任何頁，`shell` 的 `current` 是 `undefined`），首頁三條失敗（還沒有 `data-block="home"` 外框），⌘K 那條失敗（`onQuery` 是 `undefined`），`/m` 那兩條失敗（App 還包著 Shell）；原本的六條仍然通過。若有「Failed to resolve import "@/components/<頁>"」，是那個頁組還沒做完——停下來回報，不要建空檔。

3. **Write the minimal implementation.** 整個 `station-ui/src/App.tsx` 換成下面這份。`useStation`、`useTheme`、`submit`、`pick` 與原本逐字相同；改的是匯入、`ROUTED`、`useRoute`、`docHits` 與 `ask`、Home 的 props 與外框、Shell 的 `current`、Palette 的 `onQuery` 與 `/m` 分支。

   In `station-ui/src/App.tsx`, replace the whole file with:

   ```tsx
   // station-ui/src/App.tsx — v2 的整頁：每 3 秒讀 station-data.js；location.hash 經 parseRoute 選頁，
   // 每頁都吃 PageProps，首頁只畫「等你」；/m 畫 Mobile，不包 Shell。⌘K 打字經 docQuery 找文件。
   // 等你的卡片、側邊列、頁裡的 openGate 與 ⌘K 都開同一個閘門抽屜；送出先扣 5 秒（toast 上有復原），時間到才 POST /answer。
   import { useEffect, useMemo, useState } from 'react';
   import type { ComponentType } from 'react';
   import { toast } from 'sonner';
   import { Docs } from '@/components/Docs';
   import { GateDrawer, GateToaster, HeldToast } from '@/components/GateDrawer';
   import { GatePage } from '@/components/GatePage';
   import { Home } from '@/components/Home';
   import { List } from '@/components/List';
   import { Live } from '@/components/Live';
   import { Mobile } from '@/components/Mobile';
   import { Palette } from '@/components/Palette';
   import { Project } from '@/components/Project';
   import { Projects } from '@/components/Projects';
   import { Session as SessionPage } from '@/components/Session';
   import { Sessions } from '@/components/Sessions';
   import { Settings } from '@/components/Settings';
   import { Shell } from '@/components/Shell';
   import { Spend } from '@/components/Spend';
   import { Weekly } from '@/components/Weekly';
   import { HOLD_MS, sendHeld } from '@/lib/answer.js';
   import { gateOf, isWaiting, runningOf, waitingOf } from '@/lib/model.js';
   import type { Session } from '@/lib/model.js';
   import { docQuery, paletteGroups } from '@/lib/palette.js';
   import type { DocHit, PaletteItem } from '@/lib/palette.js';
   import { POLL_MS, START, loadOf, readOnce, step } from '@/lib/poll.js';
   import { parseRoute } from '@/lib/route';
   import type { PageKey, PageProps, StationData } from '@/lib/route';

   // One component per PageKey but home; home is the waiting cards, drawn below.
   const ROUTED: Record<Exclude<PageKey, 'home'>, ComponentType<PageProps>> = {
     live: Live,
     session: SessionPage,
     gate: GatePage,
     sessions: Sessions,
     list: List,
     spend: Spend,
     projects: Projects,
     project: Project,
     docs: Docs,
     weekly: Weekly,
     settings: Settings,
   };

   // A session that answers one gate and stops at the next keeps its id; gateAt tells the two gates apart.
   const heldKey = (s: Session) => s.id + '@' + s.gateAt;

   function useStation() {
     const [state, setState] = useState(START);
     const [round, setRound] = useState(0);
     useEffect(() => {
       let alive = true;
       const tick = async () => {
         const result = await readOnce((url: string, opts: RequestInit) => fetch(url, opts));
         if (alive) setState((prev) => step(prev, result, Date.now()));
       };
       void tick();
       const timer = setInterval(tick, POLL_MS);
       return () => {
         alive = false;
         clearInterval(timer);
       };
     }, [round]);
     return [state, () => setRound((n) => n + 1)] as const;
   }

   function useTheme() {
     const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('fk-v2-theme') === 'light' ? 'light' : 'dark'));
     useEffect(() => {
       document.documentElement.classList.toggle('dark', theme === 'dark');
       localStorage.setItem('fk-v2-theme', theme);
     }, [theme]);
     return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))] as const;
   }

   // location.hash as a Route; a page moves with go(), which sets the hash and lets hashchange redraw.
   function useRoute() {
     const [hash, setHash] = useState(() => location.hash);
     useEffect(() => {
       const on = () => setHash(location.hash);
       window.addEventListener('hashchange', on);
       return () => window.removeEventListener('hashchange', on);
     }, []);
     return useMemo(() => parseRoute(hash), [hash]);
   }

   const go = (hash: string) => {
     if (location.hash !== hash) location.hash = hash;
   };

   export default function App() {
     const [state, reload] = useStation();
     const [theme, toggleTheme] = useTheme();
     const route = useRoute();
     const [gateId, setGateId] = useState<string | null>(null);
     const [palette, setPalette] = useState(false);
     // ⌘K 的「文件」組：docQuery 自己去抖 200 ms，所以只做一個，輪詢重畫時不重設。
     const [docHits, setDocHits] = useState<DocHit[]>([]);
     const ask = useMemo(() => docQuery(setDocHits), []);
     // 送出後到 station 不再列它為止，這張卡不畫，免得扣住的 5 秒與 hook 收答案之間又冒出來。
     const [held, setHeld] = useState<Set<string>>(() => new Set());

     const now = state.readAt ?? Date.now();
     const data = state.data as StationData | null;
     const sessions: Session[] = useMemo(() => state.data?.sessions ?? [], [state.data]);
     const waiting = useMemo(() => waitingOf(sessions.filter((s) => !held.has(heldKey(s))), now), [sessions, now, held]);
     const running = useMemo(() => runningOf(sessions, now), [sessions, now]);
     const gate = gateId ? gateOf(sessions, gateId, now) : null;
     const load = loadOf(state);

     useEffect(() => {
       setHeld((prev) => {
         const still = new Set([...prev].filter((k) => sessions.some((s) => isWaiting(s) && heldKey(s) === k)));
         return still.size === prev.size ? prev : still;
       });
     }, [sessions]);

     useEffect(() => {
       const onKey = (e: KeyboardEvent) => {
         if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
           e.preventDefault();
           setPalette((open) => !open);
         }
       };
       window.addEventListener('keydown', onKey);
       return () => window.removeEventListener('keydown', onKey);
     }, []);

     const submit = (answers: Record<string, string>, short: string) => {
       const s = gate && sessions.find((x) => x.id === gate.id);
       if (!gate || !s) return;
       const g = gate;
       const key = heldKey(s);
       setGateId(null);
       setHeld((prev) => new Set(prev).add(key));
       const release = () =>
         setHeld((prev) => {
           const next = new Set(prev);
           next.delete(key);
           return next;
         });
       sendHeld(
         { gate: g, answers, short, nonce: state.data?.nonce },
         {
           fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
           setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
           clearTimeout: (t: number) => window.clearTimeout(t),
           notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
             if (kind === 'held') {
               toast.custom(
                 (t) => (
                   <HeldToast
                     short={short}
                     task={g.task}
                     seconds={HOLD_MS / 1000}
                     onUndo={() => {
                       if (p.cancel && p.cancel()) {
                         release();
                         setGateId(g.id);
                       }
                       toast.dismiss(t);
                     }}
                     onDismiss={() => toast.dismiss(t)}
                   />
                 ),
                 { duration: HOLD_MS },
               );
             } else if (kind === 'sent') {
               toast.success('「' + short + '」送到了', { description: (g.task ?? g.id.slice(0, 8)) + ' 會接著做' });
               reload();
             } else {
               release();
               toast.error(p.why ?? '沒有送出', { description: p.next });
               // The user may have opened another gate during the hold; that one stays in the drawer.
               setGateId((cur) => cur ?? g.id);
             }
           },
         },
       );
     };

     const pick = (item: PaletteItem) => {
       setPalette(false);
       if (item.kind === 'gate' && item.id) setGateId(item.id);
       else if (item.kind === 'href' && item.href) location.href = item.href;
       else if (item.kind === 'theme') toggleTheme();
       else if (item.kind === 'reload') reload();
     };

     // /m is the phone page: its own layout, no Shell, no drawer (Mobile answers gates itself).
     if (location.pathname === '/m') return <Mobile data={data} load={load} now={now} reload={reload} />;

     const Page = route.page === 'home' ? null : ROUTED[route.page];
     const props: PageProps = { data, load, now, route, go, reload, openGate: setGateId };

     return (
       <Shell
         waiting={waiting}
         running={running}
         load={load}
         theme={theme}
         host={location.host || 'file://'}
         current={route.page}
         onTheme={toggleTheme}
         onPalette={() => setPalette(true)}
         onOpenGate={setGateId}
       >
         {Page ? (
           <Page {...props} />
         ) : (
           <div data-block="home" className="flex flex-col gap-8">
             <h1 className="text-xl font-semibold">現在</h1>
             <Home waiting={waiting} load={load} onOpen={setGateId} />
           </div>
         )}
         <GateDrawer gate={gate} open={gate !== null} onOpenChange={(open) => { if (!open) setGateId(null); }} onSubmit={submit} />
         <Palette open={palette} onOpenChange={setPalette} onQuery={ask} groups={paletteGroups(waiting, running, docHits)} onPick={pick} />
         <GateToaster />
       </Shell>
     );
   }
   ```

4. **Run it and watch it pass.**

   ```sh
   cd station-ui && npx vitest run src/App.test.tsx
   cd station-ui && npm run check
   ```

   預期：`App.test.tsx` 全綠（原本六條加路由 17 條、首頁 3 條、hashchange、openGate、reload、⌘K、`/m` 2 條）；`tsc --noEmit` 無輸出。⌘K 那條若 `searched` 是空的，先看 H1 的 `docQuery` 的 `fetchImpl` 預設值是不是呼叫時才讀 `globalThis.fetch`（索引 `fetch.ts` 列的同一條規則）；不是的話是 H1 的缺陷，停下來回報。

5. **Commit.**

   ```sh
   git add station-ui/src/App.tsx station-ui/src/App.test.tsx
   git commit -m "feat: station v2 App routes every page by hash, /m draws Mobile, ⌘K finds docs" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 2: 每頁 flow 的 data-action 從 App 進得去，重建 assets/station-v2，bundle 測試跟上新首頁

**Files:**
- Modify: `assets/station-v2/*` — `npm run build` 重寫目錄裡恰好三個檔：`index.html`（`indexHtml()`，`station-ui/vite.config.ts:32-40`）、`app.js`（帶 12 頁）、`app.css`（帶各頁 `<Page>.css`），commit
- Modify: `tests/station-v2-bundle.test.js` — `:53-58` 那條的清單去掉 `home-running`、`home-spend`，加上七個 flow action
- Test: `station-ui/src/App.test.tsx`
- Read: `station-ui/src/App.tsx` — Task 1 寫好的路由；本任務不改它，線不對時回到 Task 1 的範圍修（見 Step 3）
- Read: `station-ui/src/components/Session.test.tsx` — F1 `answer` 的 fixture（B1 組；計畫 `2026-11-17-station-react-b1-session.md:72-99`）
- Read: `station-ui/src/components/Sessions.test.tsx` — F3 `compare` 的 fixture（D 組；計畫 `2026-11-17-station-react-d-sessions.md:397-411,767-782`）
- Read: `station-ui/src/components/List.test.tsx` — F4 `clear` 的 fixture（E 組；計畫 `2026-11-17-station-react-e-list.md:116-132`）
- Read: `station-ui/src/components/Project.test.tsx` — F6 `open-todo` 的 fixture 與 pkey（G 組；計畫 `2026-11-17-station-react-g-projects.md:702-741`）
- Read: `station-ui/src/components/Docs.test.tsx` — F7 `open-doc` 的端點與回應（H2 組；計畫 `2026-11-17-station-react-h-docs.md:496-529`）
- Read: `station-ui/src/components/Weekly.test.tsx` — F8 `reply` 的端點與回應（I 組；計畫 `2026-11-17-station-react-i-weekly.md:70-105`）
- Read: `station-ui/src/components/Settings.test.tsx` — F9 `pair` 的端點與回應（J1 組；計畫 `2026-11-17-station-react-j-settings.md:365-398`）
- Read: `station-ui/src/components/Mobile.test.tsx` — F10 `open-gate` 的 `/station/mobile.json` 回應（K1 組；計畫 `2026-11-17-station-react-k1-mobile.md:79-105`）
- Read: `station-ui/vite.config.ts` — build 輸出與 IIFE 設定，不改
- Read: `station-ui/src/main.tsx` — 唯一的 entry，不改

**Interfaces:**
- Consumes: Task 1 的 `App`、`h`（`App.test.tsx` 的 mock 外殼，`h.real` 打開就畫真的頁）、`sessionOf`、`ASK`、`HIT`；`hrefOf(page, ...parts)`（A）；`GET /station/phone.json?id=<id>` 回 `{ context: { tokens, at, window }, limits: { at, five, fiveResets, seven, sevenResets } }`、`GET /station/mobile.json`（索引「/m 每個 session 的額度」列）；`GET /station/weekly/<until>.html` 回 HTML（索引「JSON 端點與 `/`、`/m`」列）；TODO 資料 `{ mode, folder, open: [{ id, label, title, description, state, condition, stamp, body, gap }], done }`（索引「TODO 資料」列）；各頁測試的 fixture 形狀（見 Files 的 `Read:`）
- Produces: `assets/station-v2/index.html`、`assets/station-v2/app.js`、`assets/station-v2/app.css`（X 組的 `GET /`、`GET /m` 服務的就是這份）；`tests/station-v2-bundle.test.js` 斷言 `app.js` 帶首頁與七個 flow action 的名字

**Flows:** F1, F2, F3, F4, F5, F6, F7, F8, F9, F10, F11

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. **Write the failing test.** 在 `station-ui/src/App.test.tsx` 檔尾加下面這段。`stationOf()`、`mobileOf()` 與 `serve()` 是把各頁測試的 fixture 併成一份：B1 的 session 列（`pending`、`stage`、`route`）、D 與 E 的停了沒收列、G 的 `todos`（`pkey` 是專案根目錄）、H2 的 `docs` 與 `profiles.projects`、J1 的 `profiles.machine` 與 `/station/remote`、K1 的 `/station/mobile.json`（併上 J1 要的 `machines: []`）、I 的 `/station/weekly` 與題目 HTML。寫完之後逐列打開 `REACH` 那一列的頁測試（Files 的 `Read:`，已寫好的 `.test.tsx`）：它 stub 的網址或欄位跟這裡不一樣（計畫正在改的組最可能），照頁測試改這裡，不改頁測試。

   In `station-ui/src/App.test.tsx`, add `import { readFileSync } from 'node:fs';` and `import { fileURLToPath } from 'node:url';` as the second and third import lines, then append:

   ```tsx
   // design「proves it done」第二條：flow 表的 data-action 每一個都從 App 進得去——真的頁、真的路由。
   const PKEY = 'F:\\ymlab\\fankeel'; // G：TODO 的 pkey 是專案根目錄
   const DOCPK = 'F:/ymlab/fankeel'; // H2：文件健康與搜尋的 pkey
   function stationOf(t: number) {
     return {
       nonce: 'n1',
       generatedAt: new Date(t).toISOString(),
       serve: true,
       plugin: 'P',
       sessions: [
         { ...sessionOf('aaaaaaaa-1', '任務甲', '甲要進 design 嗎？', t - 120e3), pkey: PKEY, stage: 'design', route: ['survey', 'design', 'plan'], started: new Date(t - 3600e3).toISOString(), updated: t, hasDetail: false },
         { id: 'cccccccc-3', root: 'F:\\ws', pkey: PKEY, project: 'fankeel', task: '任務丙', state: 'stale', stage: 'build', route: ['survey', 'build'], updated: t - 30 * 3600e3, usd: 4.21, hasDetail: true },
         { id: 'dddddddd-4', root: 'F:\\ws', pkey: PKEY, project: 'fankeel', task: '任務丁', state: 'down', stage: 'land', route: ['survey', 'land'], updated: t - 4 * 86400e3, usd: 312.8, hasDetail: true },
       ],
       projects: [
         {
           root: 'F:\\ws', gone: false, unreadable: 0, build: [], mapAt: null,
           docs: [{ pkey: DOCPK, buckets: [{ label: 'current', count: 3 }], plannedNotBuilt: [], filing: null }],
           todos: [{
             pkey: PKEY, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', done: [],
             open: [{ id: 'station-101', label: 'station-101', title: 'station v2｜全套功能還沒移植', description: '舊頁搬到 v2', state: 'ready', condition: '', stamp: '2026-11-16', body: '來源：survey', gap: '' }],
           }],
         },
       ],
       profiles: { machine: { values: { 'phone.hold': 600, 'ui.lang': 'zh' } }, projects: { [PKEY]: { values: { worktree: 'false', guard: 'ask' } } } },
     };
   }
   function mobileOf(t: number) {
     const gate = { id: 'aaaaaaaa-1', root: 'F:\\ws', task: '任務甲', project: 'fankeel', stage: 'design', route: ['survey', 'design', 'plan'], since: t - 120e3, until: t + 98e3, questions: ASK('甲要進 design 嗎？').questions };
     const task = { id: 'aaaaaaaa-1', root: 'F:\\ws', task: '任務甲', project: 'fankeel', stage: 'design', route: [], gate: true, state: 'gate', updated: t - 60e3, away: null };
     return { host: 'sh-pro6000', at: t, gates: [gate], stopped: [], rc: { live: [], ended: [] }, tasks: [task], done: [], machines: [] };
   }
   const REMOTE = { on: true, active: true, url: 'https://desk.tail1234.ts.net/', dnsName: 'desk.tail1234.ts.net', warning: null, code: 'K7Q4MZ2P', until: Date.now() + 600000, pairUrl: null, devices: [] };
   const REPORTS = [{ until: '2026-10-30', since: '2026-10-24', done: 13, ongoing: 0, projects: ['Trovara'], html: true }];
   const QHTML = `<html><body><section class="qs" data-block="questions" aria-labelledby="h-questions"><div class="panel q-list" role="list">
   <div class="q" role="listitem" data-q="q1"><span class="q-who"><span class="proj-chip"><b>Trovara</b></span></span><div class="q-body"><p class="q-text">先補哪一環？</p>
   <div class="q-reply"><span class="k">回覆</span><p class="ans none">尚未回覆</p></div></div></div>
   </div></section></body></html>`;
   const HEALTH = { at: '2026-11-17T01:49:00.000Z', projects: [{ pkey: DOCPK, name: 'fankeel', dir: PKEY, files: 420, index: 'docs/README.md', noTree: false, last: '2026-11-17T01:20:00.000Z',
     cells: { drift: null, landed: null, index: null, diagram: null, flows: null, broken: null, unfiled: null } }] };
   const json = (obj: unknown) => new Response(JSON.stringify(obj), { status: 200 });

   function serve(url: string, t: number) {
     const p = new URL(url, 'http://station').pathname;
     if (p === '/station/station-data.js') return new Response('window.STATION = ' + JSON.stringify(stationOf(t)) + ';\n');
     if (p === '/station/phone.json') return json({ context: { tokens: 50000, at: t, window: 200000 }, limits: { at: t, five: 40, fiveResets: t + 3600e3, seven: 20, sevenResets: t + 86400e3 } });
     if (p === '/station/mobile.json') return json(mobileOf(t));
     if (p === '/station/remote') return json(REMOTE);
     if (p === '/station/weekly') return json({ reports: REPORTS });
     if (p === '/station/weekly/2026-10-30.html') return new Response(QHTML);
     if (p === '/station/docs-health') return json(HEALTH);
     if (p === '/station/search') return json({ q: 'Band', n: 1, hits: [HIT] });
     if (p === '/station/prose') return json({ text: '', length: 0, suggested: 550, max: 1200, rules: [] });
     // B1：沒有 detail 時 404，卡片照樣從 station-data 的 pending 畫。
     return new Response('not found', { status: 404 });
   }

   type Reach = { flow: string; url: string; action: string; before?: () => Promise<void> };
   const REACH: Reach[] = [
     { flow: 'F1', url: '/' + hrefOf('session', 'aaaaaaaa-1'), action: 'answer' },
     { flow: 'F3', url: '/' + hrefOf('sessions'), action: 'compare' },
     { flow: 'F4', url: '/' + hrefOf('list'), action: 'clear' },
     { flow: 'F6', url: '/' + hrefOf('project', PKEY), action: 'open-todo' },
     // H2：結果清單要先搜尋才有 open-doc。
     { flow: 'F7', url: '/' + hrefOf('docs'), action: 'open-doc', before: async () => { fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'Band' } }); } },
     { flow: 'F8', url: '/' + hrefOf('weekly'), action: 'reply' },
     { flow: 'F9', url: '/' + hrefOf('settings'), action: 'pair' },
     { flow: 'F10', url: '/m', action: 'open-gate' },
   ];

   describe('every flow action is reachable through App', () => {
     beforeEach(() => {
       h.real = true;
       h.props.clear();
       const t = Date.now();
       vi.stubGlobal('fetch', async (url: string) => serve(String(url), t));
     });
     afterEach(() => {
       h.real = false;
       vi.unstubAllGlobals();
       history.replaceState(null, '', '/');
     });

     it.each(REACH)('$flow: [data-action="$action"] on $url', async ({ url, action, before }) => {
       history.replaceState(null, '', url);
       render(<App />);
       if (before) await before();
       await waitFor(() => expect(document.querySelector('[data-action="' + action + '"]')).not.toBeNull());
     });

     it('F11: #/s/<id>/gate draws the gate page, not the session page', async () => {
       history.replaceState(null, '', '/' + hrefOf('gate', 'aaaaaaaa-1'));
       render(<App />);
       await waitFor(() => expect(h.props.get('gate')).toBeDefined());
       expect(h.props.has('session')).toBe(false);
     });
   });

   it('the committed app.js carries every flow action and stays a classic script', () => {
     const js = readFileSync(fileURLToPath(new URL('../../assets/station-v2/app.js', import.meta.url)), 'utf8');
     for (const { action } of REACH) expect(js).toMatch(new RegExp('["\'`]' + action + '["\'`]'));
     expect(js).not.toMatch(/import\.meta/);
     expect(js).not.toMatch(/\bimport\s*\(/);
     expect(js).not.toMatch(/process\.env/);
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   cd station-ui && npx vitest run src/App.test.tsx
   ```

   預期：最後一條失敗——`assets/station-v2/app.js` 還是第一段的 build，裡面沒有 `compare`、`clear`、`open-todo` 等字串。`REACH` 有哪一列也失敗，就是 Step 1 該對照的 fixture 跟頁測試不一樣，或 App 少傳了東西：先對照該頁的 `.test.tsx` 改 fixture；fixture 跟頁測試一樣了還是找不到，才是 App 的線。F7 若說找到多個 searchbox，把 `screen.findByRole` 換成 `within(document.querySelector('main')!)` 底下找。

3. **App 的線不對時（只有 Step 2 證明時）。** 某頁的動作要的東西 `PageProps` 沒有，就是 `## 共用介面` 的缺口：不在 App 裡另開一條私下的 props，停下來回報缺的是哪個名字。`PageProps` 有、但 App 傳錯（例如 `openGate` 沒接到抽屜），那是 Task 1 的缺陷：停下來回報，由 build 迴圈把 Task 1 重開修 `const props: PageProps = …` 那一行，本任務不改 `App.tsx`。

   ```sh
   cd station-ui && npx vitest run src/App.test.tsx -t "every flow action"
   ```

4. **讓根目錄 bundle 測試跟上新首頁。** A 組之後 `app.js` 沒有 `home-running`、`home-spend`；`home` 由 App 的首頁外框帶著。

   In `tests/station-v2-bundle.test.js`, replace lines 53-58 with:

   ```js
   test('app.js carries every data-block and data-action the shell, home and pages draw', () => {
       const js = read('app.js');
       const SHELL = ['shell-header', 'side-nav', 'home', 'home-waiting', 'gate-drawer', 'cmdk-palette', 'toast', 'open-gate', 'send', 'undo'];
       const FLOWS = ['answer', 'compare', 'clear', 'open-todo', 'open-doc', 'reply', 'pair'];
       for (const b of [...SHELL, ...FLOWS]) {
           assert.match(js, new RegExp('["\'`]' + b + '["\'`]'), b);
       }
   });
   ```

5. **重建 bundle。**

   ```sh
   cd station-ui && npm run check && npm test && npm run build
   ls assets/station-v2
   ```

   預期：`check` 無輸出、`npm test` 全綠、`ls` 只列 `app.css  app.js  index.html` 三個檔。

6. **Run it and watch it pass.**

   ```sh
   cd station-ui && npx vitest run src/App.test.tsx
   FANKEEL_BROWSER="<Chrome 的完整路徑>" node --test --require ./tests/subprocess-timeout.js tests/station-v2-bundle.test.js
   ```

   預期：`App.test.tsx` 全綠，含「the committed app.js carries every flow action」那條；bundle 測試七條全過——三個檔、classic script、file:// 畫得出 `data-v2-ready` 與 `shell-header`、`home-waiting` 帶 `data-state="error"`、新的清單。沒設 `FANKEEL_BROWSER` 時兩條瀏覽器測試是 skip，不算過，要設了再跑一次。

7. **Commit.**

   ```sh
   git add station-ui/src/App.test.tsx tests/station-v2-bundle.test.js assets/station-v2/index.html assets/station-v2/app.js assets/station-v2/app.css
   git commit -m "feat: station v2 bundle carries every page; flow actions reachable from App" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Coverage

| promise | task |
|---|---|
| `station-ui/src/App.tsx`、`Shell.tsx` — hash 路由接上 11 頁（路由半；side-nav 那半是 A 組） | Task 1 |
| `assets/station-v2/*` — vite build 產物，每頁 task 末重建並 commit | Task 2 |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在 — 在 App 裡接得到的那一半 | Task 2 |
| 每頁 vitest 斷言 … 按下後狀態變成 done when 那一格 | struck — 各頁組自己的測試做（索引「頁元件」列），App 這裡只證明進得去 |
| `GET /` 與 `GET /m` 都回 `assets/station-v2/index.html`；`App` 在 `location.pathname === '/m'` 時畫 `Mobile`，否則畫 Shell 加路由頁（索引「JSON 端點與 `/`、`/m`」列的 App 半） | Task 1 |
| 首頁只放「等你」；「在跑」只在進行中頁（F2）（App 只傳 `waiting` 給 Home、`#/live` 進 `Live`） | Task 1 |
| ⌘K 文件組：`const ask = useMemo(() => docQuery(setDocHits), [])`，`<Palette onQuery={ask} groups={paletteGroups(waiting, running, docHits)} … />`（索引「palette」列的 W 接法） | Task 1 |
| F11 `#/s/<id>/gate` 進 gate 整頁，不是 session 頁 | Task 1（路由）、Task 2（真的頁） |
| `tests/station-v2-bundle.test.js:55` 不再找 `home-running`、`home-spend`，根目錄 `npm test` 照樣綠 | Task 2 |
