---
status: design-intent
last_verified: 2026-11-18
---

# Station rework Q — 文件頁（含週報分頁） Implementation Plan

**Goal:** 文件頁照 mockup-docs.html 改成 dashboard：開頭「要你做的事」、四塊 KPI、文件｜週報兩個分頁；文件分頁是搜尋・過期・閱讀三張卡並排，週報分頁是歷次・問題・報告三張卡並排；手機分頁在 KPI 之上、KPI 兩欄。
**Architecture:** `Weekly.tsx` 的讀取狀態抽成 `useWeekly(until)`，三張卡組成 `WeeklyPane`，由 `Docs.tsx` 在 `#/docs?tab=weekly` 畫；`Weekly` 保留成只包 `WeeklyPane` 的頁元件。`Docs.tsx` 用 K 的 `AskBanner`、`KpiTile`、`ToolCard` 排版，健康檢查的矩陣移到過期卡的「看全部」（`#/docs?health=1`），寫作風格移到 `#/docs/prose` 的寬卡；手機子分頁用 K 的 `SegTabs`（640px 以下）。週報本體仍是 iframe，配色由 J 的週報 token 負責。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、Vite 8.3.8、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31（`station-ui/package.json`）；lucide-react 1.72.0；不加依賴。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

索引：[2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md)。本組使用 `## 共用介面` 的 `station-ui/src/components/Dash.tsx`（K）、`station-ui/src/lib/route.ts` `PageKey`（K）、週報 token（J）；不產出跨組名字。mockup：`.fankeel/build/2026-11-18-station-rework/mockup-docs.html`（desktop `docs-todo`、`docs-kpi`、`docs-tabs`、`docs-pane` > `docs-search`／`docs-stale`／`docs-reader`；`weekly-pane` > `weekly-list`／`weekly-questions`／`weekly-doc`；phone 另有 `docs-subtabs`、`weekly-subtabs`，用 K 的 `SegTabs`，`block` 帶這兩個名字）。

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`（`CONTRIBUTING.md:8`）。
- `station-ui/` 是 station v2 的 React + Vite 原始碼，build 輸出提交在 `assets/station-v2/`（`.fankeel/map.md:88`）；本組不跑 `npm run build`，建置產物歸 V 組。
- 不加依賴（`CONTRIBUTING.md:41`；`station-ui/package.json` 只有 devDependencies，版本鎖死）。
- 測試：`cd station-ui && npx vitest run src/components/<file>.test.tsx`；implementer 只跑自己 task 的測試檔，不跑全套。型別：`cd station-ui && npx tsc --noEmit`（`package.json` `check`）。
- vitest 把 `.css` import 清空，CSS 規則用 `readFileSync` 讀檔斷言（`Docs.test.tsx:8-9`、`Weekly.test.tsx:10-11`）。
- TSX 兩格縮排、單引號、`@/` 別名；顏色只取 token（`--border`、`--sd-warn`、`--sd-muted-ink`、`--sd-ok`、`--muted`…），`Docs.css` 間距只用 4/8/16（`Docs.css:1`），`Weekly.css` 間距 4/8/16/24/32/48（`Weekly.css:1-2`）。
- 每個可點的元件有 3px focus ring，`pointer: coarse` 下 44px（`Docs.test.tsx:193-200`、`Weekly.test.tsx:219-235` 已斷言，保持綠）。
- design §1：每頁開頭「要你做的事」，沒有就說「沒有要你處理的」（`AskBanner` 的 `empty` 預設）；一頁一個最大區塊；每張卡同一個框與標題列；桌機 1440×900 整頁不捲，只在卡內捲。Review fixes 第一條：額外按鈕放在 banner 旁邊，不取代它。
- `data-action` 不改名：`open-doc`（F7 done when）、`reply`（F8）、`copy-weekly`。
- 每次 fankeel 變更 bump 版本（功能 → minor），land 時由主 session 跑 `node scripts/version.js`，不在本組任務內。

## Risks

- K 的 `SegTabs` 內部標記（按鈕是不是 `role="tab"`、`count` 怎麼印）共用介面沒寫 — Task 3 — 測試在 `data-block="docs-subtabs"`／`"weekly-subtabs"` 外框內找 `<button>`、比 `textContent` 開頭，不靠 role 或 class；Docs.css 的手機段用它的 640px 斷點。`ToolCard.more` 共用介面已定為 href，過期卡照 Task 2 傳 `?health=1`。
- K 的 `parseRoute` 把 `#/weekly/<until>` 的日期放 `query.until`（共用介面），K 落地前 Q 先測 — Task 1 — `weeklyUntil` 先讀 `query.until`，再找 `parts` 裡的日期，兩種都過。
- 過期卡新增的列也帶 `data-action="open-doc"`，`Docs.test.tsx:116`、`:155-158` 整頁數 `[data-action="open-doc"]` 會多算 — Task 2 — 這幾行改成限定 `[data-block="docs-results"]`。
- `KpiTile`、`AskBanner` 的內部標記未知 — Task 2 — 測試只用 `textContent` 與 `data-block` 外框斷言，不查它們的 class。
- 1440×900 不捲動在 jsdom 量不到 — Task 2、3 — 高度用 `calc(100dvh - …)` 寫在 CSS，verify 階段用瀏覽器量；本組測試只斷言規則存在。
- 「報告配色與殼一致」（F8 done when）靠 J 的 `tokens()`，iframe 內容本組不改 — Task 1 — 只確認 iframe `src` 仍是 `/station/weekly/<until>.html`。

## Task 1: 週報分頁 — `useWeekly`、`WeeklyPane` 三張卡

**Files:**
- Modify: `station-ui/src/components/Weekly.tsx` — 抽 `useWeekly`、加 `weeklyHref`／`weeklyUntil`／`WeeklyPane`；`WeeklyList`、`WeeklyQuestions` 換成 `ToolCard`；`WeeklyCopy` 移到歷次卡底；`Weekly` 只包 `WeeklyPane`
- Modify: `station-ui/src/components/Weekly.css` — 三欄格線、卡片框、高度跟視窗走；刪 head／rail 版面
- Read: `station-ui/src/components/Dash.tsx` — K 的 `ToolCard`
- Read: `station-ui/src/lib/route.ts` — K 的 `hrefOf`、`Route`、`PageProps`
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`getText`、`postForm`
- Test: `station-ui/src/components/Weekly.test.tsx`

**Flows:** F8

**Interfaces:**
- Consumes: `ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`（K，`station-ui/src/components/Dash.tsx`）；`hrefOf('docs')`、`Route`（K，`station-ui/src/lib/route.ts`，`PageKey` 含 `'docs'`）
- Produces: `weeklyHref(until?: string): string` — `'#/docs?tab=weekly'` 加 `'&until=<encoded>'`；`weeklyUntil(route: Route): string | null`；`type WeeklyState = { list: ListState; reports: Report[]; until: string | null; doc: DocState; frameKey: number; latest: Due | null; retry(): void; saved(questions: Question[]): void }`；`useWeekly(want: string | null): WeeklyState` — `latest` 是最新一期的 `{ until, open, total }`，看的是舊一期時另讀最新一期；`WeeklyPane(p: { w: WeeklyState; nonce: string; sub?: string }): JSX.Element` — 根元素 `data-block="weekly-pane"`，三格 `data-sub-id` 為 `list`、`questions`、`report`，`sub` 寫進根的 `data-sub`；`rangeText` 照舊 export

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests. In `station-ui/src/components/Weekly.test.tsx`:

   In `station-ui/src/components/Weekly.test.tsx`, the imports at lines 7-8 become:

   ```tsx
   import { parseRoute } from '@/lib/route';
   import { Weekly, WeeklyCopy, WeeklyQuestions, dayAfter, parseQuestions, rangeText, spanDays, stamp, useWeekly, weeklyHref, weeklyUntil } from './Weekly';
   ```

   Then, throughout the file: every `hrefOf('weekly', X)` becomes `weeklyHref(X)`; the default `hash = '#/weekly'` of `draw` and `ready` becomes `hash = '#/docs?tab=weekly'`; every literal hash of the form '#/weekly/2026-10-27' (in `draw`, `drawSeen`, `v.go`) becomes the form '#/docs?tab=weekly&until=2026-10-27', same date. For example line 107:

   In `station-ui/src/components/Weekly.test.tsx`, line 107:

   ```tsx
       const { container } = draw('#/docs?tab=weekly&until=2026-10-27');
   ```

   Append inside `describe('Weekly helpers', …)`:

   In `station-ui/src/components/Weekly.test.tsx`, at the end of `describe('Weekly helpers')`:

   ```tsx
     it('weeklyHref is the docs page on its weekly tab; weeklyUntil reads ?until= first, then a date in the parts', () => {
       expect(weeklyHref()).toBe('#/docs?tab=weekly');
       expect(weeklyHref('2026-10-30')).toBe('#/docs?tab=weekly&until=2026-10-30');
       expect(weeklyUntil(parseRoute('#/docs?tab=weekly&until=2026-10-27'))).toBe('2026-10-27');
       expect(weeklyUntil({ page: 'docs', parts: ['2026-10-20'], query: new URLSearchParams('tab=weekly') })).toBe('2026-10-20');
       expect(weeklyUntil(parseRoute('#/docs?tab=weekly&until=nope'))).toBeNull();
       expect(weeklyUntil(parseRoute('#/docs?tab=weekly'))).toBeNull();
     });
   ```

   Append a new block at the end of the file:

   In `station-ui/src/components/Weekly.test.tsx`, at the end:

   ```tsx
   function Latest({ want }: { want: string | null }) {
     const w = useWeekly(want);
     return <output data-testid="latest">{JSON.stringify(w.latest)}</output>;
   }

   describe('Weekly pane', () => {
     it('useWeekly counts the newest report’s open questions even while an older one is shown', async () => {
       const calls = stubFetch();
       render(<Latest want="2026-10-27" />);
       await waitFor(() => expect(screen.getByTestId('latest').textContent).toBe(JSON.stringify({ until: '2026-10-30', open: 1, total: 2 })));
       expect(calls.filter((c) => c.url === '/station/weekly/2026-10-30.html')).toHaveLength(1);
     });
     it('on the newest report it reads that report once, not twice', async () => {
       const calls = stubFetch();
       render(<Latest want={null} />);
       await waitFor(() => expect(screen.getByTestId('latest').textContent).toBe(JSON.stringify({ until: '2026-10-30', open: 1, total: 2 })));
       expect(calls.filter((c) => c.url === '/station/weekly/2026-10-30.html')).toHaveLength(1);
     });
     it('the pane holds list, questions and report cells in that order, and the copy command sits under the list', async () => {
       stubFetch();
       const { container } = draw();
       await waitFor(() => expect(frame(container)).not.toBeNull());
       const pane = container.querySelector('[data-block="weekly-pane"]')!;
       expect([...pane.children].map((c) => c.getAttribute('data-sub-id'))).toEqual(['list', 'questions', 'report']);
       expect(pane.querySelector('[data-sub-id="list"] [data-block="weekly-list"] [data-action="copy-weekly"]')).not.toBeNull();
       expect(pane.querySelector('[data-sub-id="report"] [data-block="weekly-doc"]')).not.toBeNull();
     });
     it('three columns from 1024px; the report frame and the list scroller size to the viewport', () => {
       expect(css).toMatch(/@media \(min-width: 1024px\) \{ \.sd-wk-pane \{ grid-template-columns: minmax\(0, 17rem\) minmax\(0, 22rem\) minmax\(0, 1fr\);/);
       expect(css).toMatch(/\.sd-wk-frame \{[^}]*block-size: max\(20rem, calc\(100dvh - 30rem\)\)/);
       expect(css).not.toMatch(/\.sd-wk-rail|\.sd-wk-head/);
     });
   });
   ```

2. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/Weekly.test.tsx
   ```

   Expected: import errors for `useWeekly`, `weeklyHref`, `weeklyUntil`.

3. Write the implementation. In `station-ui/src/components/Weekly.tsx`, the header comment and imports (lines 1-11) become:

   In `station-ui/src/components/Weekly.tsx`, lines 1-11:

   ```tsx
   // station-ui/src/components/Weekly.tsx — 文件頁的週報分頁 #/docs?tab=weekly[&until=]（mockup-docs.html weekly-pane：
   // weekly-list、weekly-questions、weekly-doc 三張卡）。清單讀 GET /station/weekly（scripts/station.js:717）；那份週報放進
   // iframe，讀 GET /station/weekly/<until>.html，配色來自 lib/weekly-render.js tokens()（J 組改讀 station token）。
   import { useEffect, useRef, useState } from 'react';
   import type { ReactNode } from 'react';
   import { Check, ChevronLeft, ChevronRight, CircleAlert, Copy, ExternalLink, Pencil } from 'lucide-react';
   import { Button, buttonVariants } from '@/components/ui/button';
   import { ToolCard } from '@/components/Dash';
   import { getJson, getText, postForm } from '@/lib/fetch';
   import { hrefOf } from '@/lib/route';
   import type { PageProps, Route } from '@/lib/route';
   import './Weekly.css';
   ```

4. In `station-ui/src/components/Weekly.tsx`, directly after `export function rangeText(…)` (line 32), add:

   In `station-ui/src/components/Weekly.tsx`, after `rangeText`:

   ```tsx
   /** 週報分頁的網址。舊的 #/weekly/<until> 由 route.ts 轉到 docs，until 可能留在 parts。 */
   export const weeklyHref = (until?: string) => hrefOf('docs') + '?tab=weekly' + (until ? '&until=' + encodeURIComponent(until) : '');
   const DATE = /^\d{4}-\d{2}-\d{2}$/;
   export function weeklyUntil(route: Route): string | null {
     const q = route.query.get('until');
     if (q && DATE.test(q)) return q;
     return route.parts.find((p) => DATE.test(p)) ?? null;
   }
   ```

5. In `station-ui/src/components/Weekly.tsx`, `WeeklyCopy`'s `<section data-block="weekly-copy" …>` keeps its body; only its heading becomes a line of the card foot:

   In `station-ui/src/components/Weekly.tsx`, inside `WeeklyCopy`, line 76:

   ```tsx
         <h3 id="wk-copy-h" className="m-0 text-sm font-semibold leading-snug">寫下一期：貼到 session</h3>
   ```

6. In `station-ui/src/components/Weekly.tsx`, `Step` and `Row` link with `weeklyHref` (lines 97 and 176):

   In `station-ui/src/components/Weekly.tsx`, `Step` line 97:

   ```tsx
     return <a href={weeklyHref(to.until)} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{inner}</a>;
   ```

   In `station-ui/src/components/Weekly.tsx`, `Row` line 176:

   ```tsx
         <a className="sd-wk-row" href={weeklyHref(r.until)} data-action="open-issue" aria-current={current ? 'page' : undefined}>
   ```

7. In `station-ui/src/components/Weekly.tsx`, `WeeklyList` takes the newest report for the copy hint and draws as a `ToolCard`. Its signature (line 191) becomes:

   In `station-ui/src/components/Weekly.tsx`, `WeeklyList` signature:

   ```tsx
   export function WeeklyList({ list, until, due, latest, onRetry }: { list: ListState; until: string | null; due?: Due; latest: Report | null; onRetry(): void }) {
   ```

   the scroller's `aria-labelledby="wk-list-h"` (line 217) becomes `aria-label="歷次週報"`, and its `return (…)` (lines 227-235) becomes:

   In `station-ui/src/components/Weekly.tsx`, the end of `WeeklyList`:

   ```tsx
     return (
       <ToolCard title="歷次週報" count={list.st === 'ok' ? list.reports.length : undefined} block="weekly-list">
         {body}
         <WeeklyCopy latest={latest} read={list.st === 'ok'} />
       </ToolCard>
     );
   ```

8. In `station-ui/src/components/Weekly.tsx`, `WeeklyQuestions`'s `return (…)` (lines 365-374) becomes:

   In `station-ui/src/components/Weekly.tsx`, the end of `WeeklyQuestions`:

   ```tsx
     return (
       <ToolCard title="要你回的問題" count={doc.st === 'ok' ? qs.length - done : undefined} block="weekly-questions" scroll>
         {doc.st === 'ok' && <span data-wk-qn className="text-xs tabular-nums text-muted-foreground">{qs.length ? qs.length + ' 題 · ' + done + ' 已回覆' : '0 題'}</span>}
         <p className="sd-wk-lead text-muted-foreground">回覆寫進這份週報檔，旁邊的報告跟著更新；寄給老師的就是這份。</p>
         {body}
       </ToolCard>
     );
   ```

   and the saved status text in `Status` (line 267) says `' · 旁邊的週報已更新'` instead of `' · 左邊的週報已更新'`; in the test at line 269 the expected regex becomes `/^已存 \d+\/\d+ \d\d:\d\d · 旁邊的週報已更新$/`.

9. In `station-ui/src/components/Weekly.tsx`, replace the whole `export function Weekly(…) { … }` (lines 377-430) with:

   In `station-ui/src/components/Weekly.tsx`, from line 377 to the end of the file:

   ```tsx
   export type WeeklyState = { list: ListState; reports: Report[]; until: string | null; doc: DocState; frameKey: number; latest: Due | null; retry(): void; saved(questions: Question[]): void };

   /** 週報分頁的資料：清單、看的那一份與它的題目、最新一期待回覆的題數（要你做的事與 KPI 用）。 */
   export function useWeekly(want: string | null): WeeklyState {
     const [list, setList] = useState<ListState>({ st: 'loading' });
     const [listTick, setListTick] = useState(0);
     // 帶著它讀的是哪一份：換路由的那一次 render，effect 還沒把 doc 重設，不比對 until 會拿上一份的題目或錯誤來畫。
     const [read, setRead] = useState<{ until: string; doc: DocState } | null>(null);
     const [docTick, setDocTick] = useState(0);
     const [frameKey, setFrameKey] = useState(0);
     const [head, setHead] = useState<{ until: string; questions: Question[] } | null>(null);
     useEffect(() => {
       let live = true;
       setList({ st: 'loading' });
       getJson<{ reports?: Report[] }>(LIST_URL).then((g) => {
         if (!live) return;
         if (g.ok) setList({ st: 'ok', reports: (g.data.reports ?? []).filter((r) => r && r.html && r.until) });
         else setList({ st: 'error', why: g.status ? 'station 回了 ' + g.status : '連不上 station serve' });
       });
       return () => { live = false; };
     }, [listTick]);
     const reports = list.st === 'ok' ? list.reports : [];
     const until = want ?? reports[0]?.until ?? null;
     const newest = reports[0]?.until ?? null;
     useEffect(() => {
       if (!until) return;
       let live = true;
       setRead({ until, doc: { st: 'loading' } });
       getText(htmlUrl(until)).then((g) => {
         if (live) setRead({ until, doc: g.ok ? { st: 'ok', questions: parseQuestions(g.data) } : { st: 'error', status: g.status, why: g.why } });
       });
       return () => { live = false; };
     }, [until, docTick]);
     // 看的不是最新一期時另讀最新一期：要你做的事數的是最新一期還沒回的題。
     useEffect(() => {
       if (!newest || newest === until) return;
       let live = true;
       getText(htmlUrl(newest)).then((g) => { if (live && g.ok) setHead({ until: newest, questions: parseQuestions(g.data) }); });
       return () => { live = false; };
     }, [newest, until, listTick]);
     const doc: DocState = read && read.until === until ? read.doc : { st: 'loading' };
     const retry = () => { setListTick((n) => n + 1); setDocTick((n) => n + 1); setFrameKey((n) => n + 1); };
     // 存好的回覆換進題目，iframe 換 key 重載，旁邊的週報跟著更新。
     const saved = (questions: Question[]) => {
       if (until) setRead({ until, doc: { st: 'ok', questions } });
       setFrameKey((n) => n + 1);
     };
     const qs = !newest ? null : newest === until ? (doc.st === 'ok' ? doc.questions : null) : head?.until === newest ? head.questions : null;
     const latest = newest && qs ? { until: newest, open: qs.filter((q) => !q.reply).length, total: qs.length } : null;
     return { list, reports, until, doc, frameKey, latest, retry, saved };
   }

   /** 週報分頁的三張卡：歷次（含寫下一期）、要你回的問題、報告本體。sub 是手機上只露哪一張（Docs.css 依 data-sub 藏其餘）。 */
   export function WeeklyPane({ w, nonce, sub }: { w: WeeklyState; nonce: string; sub?: string }) {
     const due = w.until && w.doc.st === 'ok' ? { until: w.until, open: w.doc.questions.filter((q) => !q.reply).length, total: w.doc.questions.length } : undefined;
     return (
       <div data-block="weekly-pane" className="sd-wk-pane" data-sub={sub}>
         <div className="sd-wk-cell" data-sub-id="list"><WeeklyList list={w.list} until={w.until} due={due} latest={w.reports[0] ?? null} onRetry={w.retry} /></div>
         <div className="sd-wk-cell" data-sub-id="questions">{(w.until || w.list.st === 'loading') && <WeeklyQuestions until={w.until} doc={w.doc} nonce={nonce} onSaved={w.saved} />}</div>
         <div className="sd-wk-cell" data-sub-id="report"><WeeklyDoc list={w.list} until={w.until} reports={w.reports} doc={w.doc} frameKey={w.frameKey} onRetry={w.retry} /></div>
       </div>
     );
   }

   /** 單獨畫週報分頁（舊 #/weekly 的元件名留著；文件頁用 WeeklyPane）。 */
   export function Weekly({ data, route }: PageProps) {
     const w = useWeekly(weeklyUntil(route));
     return <div data-block="weekly-page" className="sd-wk"><WeeklyPane w={w} nonce={typeof data?.nonce === 'string' ? data.nonce : ''} /></div>;
   }
   ```

   `WeeklyDoc`'s two texts that point left change: line 124 `右邊的「歷次週報」` → `「歷次週報」卡`; line 325 `左邊寫了原因` → `報告卡寫了原因`.

10. In `station-ui/src/components/Weekly.css`, replace lines 3-7 (`.sd-wk` through `.sd-wk-copy`) with:

    In `station-ui/src/components/Weekly.css`, lines 3-7:

    ```css
    .sd-wk { min-inline-size: 0; }
    .sd-wk-pane { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; min-inline-size: 0; }
    .sd-wk-cell { min-inline-size: 0; }
    @media (min-width: 1024px) { .sd-wk-pane { grid-template-columns: minmax(0, 17rem) minmax(0, 22rem) minmax(0, 1fr); } }
    .sd-wk-copy { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; padding-block-start: 8px; border-block-start: 1px solid var(--border); }
    ```

    line 14 (`.sd-wk-doc`) and line 20 (`.sd-wk-frame`) become:

    In `station-ui/src/components/Weekly.css`, lines 14 and 20:

    ```css
    .sd-wk-doc { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); }
    .sd-wk-frame { display: block; inline-size: 100%; block-size: max(20rem, calc(100dvh - 30rem)); border: 1px solid var(--border); border-radius: 8px; background: var(--background); box-sizing: border-box; }
    ```

    delete line 23 (`.sd-wk-rail …`), and line 50 (`.sd-wk-scroll`) becomes:

    In `station-ui/src/components/Weekly.css`, line 50:

    ```css
    .sd-wk-scroll { max-block-size: max(10rem, calc(100dvh - 34rem)); overflow-y: auto; border-block-start: 1px solid var(--border); }
    ```

11. Run it and watch it pass, then the types:

    ```
    cd station-ui && npx vitest run src/components/Weekly.test.tsx
    cd station-ui && npx tsc --noEmit
    ```

    Expected: all pass; `tsc` clean (an error in a file outside this task's Files is reported, not fixed).

12. Commit:

    ```
    git add station-ui/src/components/Weekly.tsx station-ui/src/components/Weekly.css station-ui/src/components/Weekly.test.tsx
    git commit -m "feat(station): weekly becomes the docs page's tab — useWeekly, WeeklyPane"
    ```

## Task 2: 文件頁 dashboard — 要你做的事、KPI、文件｜週報分頁、三張卡

**Files:**
- Modify: `station-ui/src/components/Docs.tsx` — banner、KPI、頂層分頁、`docs-pane`（搜尋卡、過期卡、閱讀），`?health=1` 與 `#/docs/prose` 改成寬卡
- Modify: `station-ui/src/components/Docs.css` — banner 列、KPI 格、三欄 pane；刪 `.dk-split`
- Read: `station-ui/src/components/Dash.tsx` — K 的 `AskBanner`、`KpiTile`、`ToolCard`
- Read: `station-ui/src/components/Weekly.tsx` — Task 1 的 `useWeekly`、`WeeklyPane`、`weeklyHref`、`weeklyUntil`、`rangeText`
- Read: `station-ui/src/lib/route.ts` — K 的 `hrefOf`、`PageProps`
- Test: `station-ui/src/components/Docs.test.tsx`

**Flows:** F7, F8

**Interfaces:**
- Consumes: `AskBanner(p: { items: { text: string; href?: string; action?: string }[]; empty?: string })`、`KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] })`、`ToolCard(p: { title; count?; more?; block; children; scroll? })`（K，`station-ui/src/components/Dash.tsx`）；Task 1 的 `useWeekly(want: string | null): WeeklyState`、`WeeklyPane(p: { w: WeeklyState; nonce: string; sub?: string })`、`weeklyHref(until?: string): string`、`weeklyUntil(route: Route): string | null`、`rangeText(a: string, b: string): string`
- Produces: none（`Docs` 的匯出名與 props 不變）

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests. In `station-ui/src/components/Docs.test.tsx`, `serve()` also answers the weekly endpoints; add the fixtures above it and two lines inside it:

   In `station-ui/src/components/Docs.test.tsx`, above `function serve(`:

   ```tsx
   const REPORTS = [{ until: '2026-10-30', since: '2026-10-24', done: 6, ongoing: 2, projects: ['fankeel'], html: true },
     { until: '2026-10-23', since: '2026-10-17', done: 10, ongoing: 3, projects: ['fankeel'], html: true }];
   const QHTML = '<section data-block="questions"><div class="q" data-q="q1"><span class="q-who"><b>fankeel</b></span><p class="q-text">分三批上線嗎？</p><div class="q-reply"><p class="ans none">尚未回覆</p></div></div></section>';
   ```

   In `station-ui/src/components/Docs.test.tsx`, inside `serve`'s fetch stub, after the `docs-health` line:

   ```tsx
       if (u.pathname === '/station/weekly') return json({ reports: REPORTS });
       if (u.pathname.startsWith('/station/weekly/')) return new Response(QHTML);
   ```

   Existing tests that move:
   - Every `draw();` immediately followed by `fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));` becomes the single line `draw('#/docs?health=1');` (tests at lines 201, 214, 227, 239, 246, 263, 272, 280, 291, 303).
   - Lines 116, 155, 156 and 158 count search hits: their `'[data-action="open-doc"]'` becomes `'[data-block="docs-results"] [data-action="open-doc"]'`.
   - Line 268 (the tab badge) becomes:

   In `station-ui/src/components/Docs.test.tsx`, line 268:

   ```tsx
       expect(document.querySelector('[data-block="docs-kpi"]')?.textContent).toContain('每個專案都沒問題');
   ```

   - The prose test (lines 161-170) and the header test (lines 178-186) are replaced by:

   In `station-ui/src/components/Docs.test.tsx`, replacing the two tests at lines 161-170 and 178-186:

   ```tsx
     it('the prose hash draws the 寫作風格 card with the first project; the picker hands Prose another; 回搜尋 goes back', () => {
       serve();
       const go = draw('#/docs/prose');
       expect(document.querySelector('[data-block="docs-pane"] [data-block="docs-style"]')).not.toBeNull();
       expect(screen.getByTestId('prose').textContent).toBe('F:\\ymlab\\fankeel|n1');
       fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'F:\\ymlab\\other' } });
       expect(screen.getByTestId('prose').textContent).toBe('F:\\ymlab\\other|n1');
       fireEvent.click(screen.getByRole('button', { name: '回搜尋' }));
       expect(go).toHaveBeenCalledWith(hrefOf('docs'));
     });
     it('the search hint counts the projects the search covers (the health rows); before they load it says 全部專案', async () => {
       serve(undefined, () => json({ ...HEALTH, projects: [HEALTH.projects[0], proj({ pkey: OTHER, name: 'other' }), proj({ pkey: 'F:/ymlab/third', name: 'third' })] }));
       draw();
       const hint = () => document.querySelector('#dk-q-hint')?.textContent ?? '';
       expect(hint()).toContain('搜全部專案的');
       await waitFor(() => expect(hint()).toContain('搜 3 個專案的'));
     });
   ```

   Append at the end of `describe('Docs', …)`:

   In `station-ui/src/components/Docs.test.tsx`, at the end of `describe('Docs')`:

   ```tsx
     it('the page opens with 要你做的事, four KPI tiles, then the 文件｜週報 tabs (design §1)', async () => {
       serve();
       draw();
       const todo = () => document.querySelector('[data-block="docs-todo"]')?.textContent ?? '';
       await waitFor(() => expect(todo()).toContain('週報 2026-10-24 至 10-30 有 1 題待回覆'));
       expect(todo()).toContain('3 頁過期要處理');
       const kpi = document.querySelector('[data-block="docs-kpi"]') as HTMLElement;
       expect(kpi.children).toHaveLength(4);
       expect(kpi.textContent).toContain('6 件');
       expect(kpi.textContent).toContain('前一期 10 件');
       const blocks = [...document.querySelector('[data-block="docs-page"]')!.querySelectorAll('[data-block]')].map((b) => b.getAttribute('data-block'));
       expect(blocks.indexOf('docs-todo')).toBeLessThan(blocks.indexOf('docs-kpi'));
       expect(blocks.indexOf('docs-kpi')).toBeLessThan(blocks.indexOf('docs-tabs'));
       expect(screen.getByRole('tab', { name: /文件/ }).getAttribute('aria-selected')).toBe('true');
     });
     it('the docs pane is search, stale and reader side by side; a stale row opens at its line (F7)', async () => {
       serve();
       draw();
       const pane = document.querySelector('[data-block="docs-pane"]') as HTMLElement;
       expect([...pane.children].map((c) => c.getAttribute('data-sub-id'))).toEqual(['search', 'stale', 'reader']);
       await waitFor(() => expect(pane.querySelectorAll('[data-block="docs-stale"] [data-action="open-doc"]')).toHaveLength(3));
       fireEvent.click(pane.querySelectorAll('[data-block="docs-stale"] [data-action="open-doc"]')[2] as HTMLElement);
       await waitFor(() => expect(reader().querySelector('.dk-rd-body .hl')?.textContent).toBe('三 Band'));
       expect(reader().textContent).toContain('3 / 3');
     });
     it('?health=1 swaps search and stale for the full table; nothing else changes the reader', async () => {
       serve();
       draw('#/docs?health=1');
       await screen.findByRole('columnheader', { name: '舊流程圖' });
       expect(document.querySelector('[data-block="docs-search"]')).toBeNull();
       expect(document.querySelector('[data-block="docs-pane"] [data-block="docs-reader"]')).not.toBeNull();
     });
     it('the 週報 tab goes to the weekly hash; on it the weekly pane replaces the docs pane (F8)', async () => {
       serve();
       const go = draw();
       fireEvent.click(screen.getByRole('tab', { name: /週報/ }));
       expect(go).toHaveBeenCalledWith('#/docs?tab=weekly');
       cleanup();
       draw('#/docs?tab=weekly');
       expect(document.querySelector('[data-block="docs-pane"]')).toBeNull();
       await waitFor(() => expect(document.querySelectorAll('[data-block="weekly-pane"] [data-block="weekly-questions"] textarea')).toHaveLength(1));
       expect(document.querySelector('[data-block="weekly-pane"] [data-action="reply"]')).not.toBeNull();
       expect(screen.getByRole('tab', { name: /週報/ }).getAttribute('aria-selected')).toBe('true');
     });
     it('Docs.css lays the KPI tiles four across and the pane in three columns from 1024px', () => {
       expect(css).toMatch(/\.dk-kpis \{[^}]*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
       expect(css).toMatch(/\.dk-pane \{ grid-template-columns: minmax\(0, 20rem\) minmax\(0, 18rem\) minmax\(0, 1fr\); \}/);
       expect(css).not.toContain('.dk-split');
     });
   ```

   and line 1's import adds `cleanup`:

   In `station-ui/src/components/Docs.test.tsx`, line 1:

   ```tsx
   import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
   ```

2. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/Docs.test.tsx
   ```

   Expected: the new tests fail (no `docs-todo`, `docs-kpi`, `docs-pane`); the moved health tests fail on the missing table under `?health=1`.

3. Write the implementation. In `station-ui/src/components/Docs.tsx`, lines 1-21 (header comment, imports, the `Reader` and `Side` types) become:

   In `station-ui/src/components/Docs.tsx`, lines 1-21:

   ```tsx
   // station-ui/src/components/Docs.tsx — 文件頁 #/docs（mockup-docs.html）：要你做的事、四塊 KPI、文件｜週報兩個分頁。
   // 文件分頁是搜尋・過期・閱讀三張卡並排；過期卡的看全部是 #/docs?health=1（每專案每項的矩陣）；#/docs/prose 是寫作風格寬卡。
   // 週報分頁 #/docs?tab=weekly 畫 Weekly.tsx 的 WeeklyPane。資料：GET /station/search、/station/docs-health、/station/doc、/station/weekly。
   // #/docs?path= 是 ⌘K 的文件項目：只帶 path，所以依序試每個專案的 pkey。
   import { useEffect, useMemo, useRef, useState } from 'react';
   import { Check, ChevronLeft, ChevronRight, Copy, RefreshCw, Search } from 'lucide-react';
   import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
   import { Button } from '@/components/ui/button';
   import { AskBanner, KpiTile, ToolCard } from '@/components/Dash';
   import { Prose } from '@/components/Prose';
   import { WeeklyPane, rangeText, useWeekly, weeklyHref, weeklyUntil } from '@/components/Weekly';
   import { getJson, getText } from '@/lib/fetch';
   import { hrefOf } from '@/lib/route';
   import type { PageProps } from '@/lib/route';
   import './Docs.css';

   type Hit = { project: string; pkey: string; path: string; title: string | null; role: string; count: number; before: string; hit: string; after: string };
   type Found = { q: string; n: number; hits: Hit[] };
   type MapCard = { pkey: string; generatedAt?: string; buckets?: { label: string; count: number }[]; plannedNotBuilt?: string[]; filing?: { index: string; rows: { bucket: string; role: string }[] } | null };
   type Entry = { pkey: string | null; proj: string; path: string; line: number; q: string; why: string; role?: string; k?: string };
   type Reader = { from: 'hits' | 'items' | 'stale'; at: number; list: Entry[] };
   type Read = 'loading' | 'error' | { body: string } | null;
   ```

4. In `station-ui/src/components/Docs.tsx`, directly after `function pickOf(…) { … }` (ends line 153), add:

   In `station-ui/src/components/Docs.tsx`, after `pickOf`:

   ```tsx
   /** 清單的一條 → 閱讀欄的一份：停在引用的那一行，why 說它是哪一種、為什麼。 */
   function entryOf(row: Row, k: string, it: Item): Entry {
     const K = kindOf(k);
     const p = split(it.path);
     return { pkey: row.pkey, proj: row.name, path: p.file, line: p.line, q: '', k, why: [K.l, it.tag ? TAG[it.tag] ?? it.tag : '', noteOf(k, it), p.line ? `停在第 ${p.line} 行` : ''].filter(Boolean).join(' · ') };
   }
   /** 過期卡：每個專案（最近修改的在前）每一項缺陷（不含 unfiled）的每一條，攤成一張清單。 */
   const staleOf = (rows: Row[]) => rows.flatMap((row) => KINDS.filter((K) => !K.ctx).flatMap((K) => (row.cells[K.k]?.items ?? []).map((it) => entryOf(row, K.k, it))));
   ```

   and `openItem` (lines 286-293) becomes:

   In `station-ui/src/components/Docs.tsx`, `openItem`:

   ```tsx
     const openItem = (row: Row, k: string, i: number) => setReader({ from: 'items', at: i, list: (row.cells[k]?.items ?? []).map((it) => entryOf(row, k, it)) });
   ```

5. In `station-ui/src/components/Docs.tsx`, inside `Docs`, lines 182-184 (`onProse`, `side`, `shown`) become:

   In `station-ui/src/components/Docs.tsx`, the top of `Docs`:

   ```tsx
     const onProse = route.parts[0] === 'prose';
     const full = route.query.get('health') === '1';
     const tab: 'docs' | 'weekly' = route.query.get('tab') === 'weekly' ? 'weekly' : 'docs';
     const w = useWeekly(weeklyUntil(route));
     const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
   ```

   In the `?path=` effect (lines 214-218) delete the line `setSide('results');`. Delete `const choose = …` (lines 251-255) and `const TABS = …` (lines 297-298). The search input's `onChange` becomes `onChange={(e) => setQ(e.target.value)}`.

6. In `station-ui/src/components/Docs.tsx`, replace everything from `return (` of `Docs` (line 399) to the closing `}` of `Docs` with:

   In `station-ui/src/components/Docs.tsx`, the end of `Docs`:

   ```tsx
     const staleN = rows.reduce((a, p) => a + defects(p), 0);
     const files = rows.reduce((a, p) => a + (p.files || 0), 0);
     const stale = staleOf(rows);
     const top = w.reports[0] ?? null;
     const prev = w.reports[1] ?? null;
     const range = top ? rangeText(top.since || top.until, top.until) : '';
     const todo = [
       ...(top && w.latest?.open ? [{ text: `週報 ${range} 有 ${w.latest.open} 題待回覆`, href: weeklyHref(top.until), action: 'open-weekly' }] : []),
       ...(staleN ? [{ text: `${num(staleN)} 頁過期要處理`, href: hrefOf('docs') + '?health=1' }] : []),
     ];
     const where = bad > 1 ? `${bad} 個專案` : bad === 1 ? '都在 ' + (rows.find((p) => defects(p) > 0)?.name ?? '') : '每個專案都沒問題';
     const TOP = [{ id: 'docs' as const, label: '文件', n: health ? num(staleN) : null, href: hrefOf('docs') }, { id: 'weekly' as const, label: '週報', n: w.latest ? String(w.latest.open) : null, href: weeklyHref() }];

     const find = (
       <form role="search" aria-label="搜尋文件" className="dk-find" onSubmit={(e) => e.preventDefault()}>
         <label htmlFor="dk-q" className="text-sm font-medium">搜尋文件內文</label>
         <div className="dk-box"><Search className="size-4" aria-hidden />
           <input ref={box} id="dk-q" type="search" autoComplete="off" spellCheck={false} value={q} data-action="search-docs" placeholder="例如 remote、ui.lang、compact.at" aria-controls="panel-results" aria-describedby="dk-q-hint" onChange={(e) => setQ(e.target.value)} />
           <kbd className="dk-kbd">/</kbd></div>
         <p id="dk-q-hint" className="dk-muted text-xs">搜{health ? ' ' + num(rows.length) + ' 個專案' : '全部專案'}的 reference、guide、decision 內文；archive、plan、report 不搜。打字就搜，<kbd>/</kbd> 從這頁任何地方跳回這格。</p>
       </form>
     );
     const searchCard = (
       <ToolCard title="搜尋結果" count={res?.hits.length} block="docs-search" scroll>
         {find}
         <div id="panel-results" data-block="docs-results" className="dk-panel">{results}</div>
       </ToolCard>
     );
     const staleCard = (
       <ToolCard title="過期的頁" count={health ? staleN : undefined} more={hrefOf('docs') + '?health=1'} block="docs-stale" scroll>
         {!health ? (healthErr ? <p role="alert" className="dk-warn">讀不到文件檢查：{healthErr}</p> : <p role="status" aria-busy="true" className="dk-muted">每個專案跑一次 docs-check 與 docs-audit，第一次要幾秒…</p>)
           : !stale.length ? <p className="dk-muted">每個專案每一項都沒問題。</p>
           : <ol className="dk-list" aria-label="過期的頁，最近修改的專案在前">{stale.map((x, i) => (
             <li key={x.pkey + '\0' + x.k + '\0' + x.path + ':' + x.line + '\0' + i}><button type="button" className="dk-row" data-action="open-doc" aria-controls="dk-reader" aria-pressed={pressed('stale', i, { pkey: x.pkey ?? '', path: x.path, line: x.line, k: x.k })} onClick={() => setReader({ from: 'stale', at: i, list: stale })}>
               <span className="dk-row-top"><Mid text={x.path} />{x.line > 0 && <span className="dk-muted">:{x.line}</span>}</span>
               <span className="dk-muted" dir="auto">{x.proj} · {x.why}</span>
             </button></li>))}</ol>}
         <div className="dk-h-top">{health && <span className="dk-muted text-xs">檢查於 {when(health.at)}</span>}{rerun}</div>
       </ToolCard>
     );
     const back = <Button variant="outline" size="sm" onClick={() => go(hrefOf('docs'))}>回搜尋</Button>;
     const readerEl = (
       <article data-block="docs-reader" id="dk-reader" className="dk-reader" aria-labelledby="rd-t" data-state={!entry ? 'empty' : read === 'loading' || read === 'error' ? read : undefined}>
         {!entry || !reader ? (
           <><h2 id="rd-t" className="font-semibold">還沒打開文件</h2><p className="dk-muted">從搜尋結果或過期的頁點一份，內容就顯示在這裡，搜的字詞會標出來；← → 換上一份、下一份。</p></>
         ) : (
           <>
             <header className="dk-rd-head">
               <div className="dk-rd-top"><Mid text={entry.proj || '—'} />{entry.role && <span className="dk-role">{entry.role}</span>}
                 <div className="dk-rd-nav" role="group" aria-label="換一份">
                   <Button variant="ghost" size="sm" aria-label="上一份" title="上一份（←）" disabled={reader.at === 0} onClick={() => step(-1)}><ChevronLeft /></Button>
                   <span className="dk-pos" aria-live="polite">{reader.at + 1} / {reader.list.length}</span>
                   <Button variant="ghost" size="sm" aria-label="下一份" title="下一份（→）" disabled={reader.at >= reader.list.length - 1} onClick={() => step(1)}><ChevronRight /></Button>
                 </div></div>
               <h2 id="rd-t" className="dk-rd-title" dir="auto">{doc?.title || entry.path.split('/').pop()}</h2>
               <p className="dk-muted">{entry.why}</p>
               {doc && (doc.meta.status || doc.meta.last_verified) && <dl className="dk-fm">{['status', 'last_verified'].filter((k) => doc.meta[k]).map((k) => <div key={k}><dt>{k}</dt><dd className="font-mono">{doc.meta[k]}</dd></div>)}</dl>}
             </header>
             {read === 'loading' ? <p className="dk-rd-body dk-muted" role="status" aria-busy="true">讀取中…</p>
               : read === 'error' ? <div className="dk-rd-body dk-warn" role="alert"><p><b>讀不到 {entry.path}</b></p><p>GET /station/doc 沒有給這份：檔案可能在搜尋之後被移走或改名，已經不在 git 追蹤裡。重新搜尋會拿到現在的路徑。</p></div>
               : <div className="dk-rd-body" tabIndex={0} aria-label="文件內容" dangerouslySetInnerHTML={{ __html: doc?.html || '<p class="dk-muted">這份文件是空的：只有標題，沒有內文。</p>' }} />}
             <footer ref={foot} className="dk-rd-foot"><Mid text={entry.path + (entry.line ? ':' + entry.line : '')} />
               <Button variant="outline" size="sm" data-action="copy-path" onClick={() => void copy()}>{copied === 'ok' ? <Check /> : <Copy />}{copied === 'ok' ? '已複製' : copied === 'fail' ? '沒複製到，已選取路徑，按 Ctrl+C' : '複製路徑'}</Button></footer>
           </>
         )}
       </article>
     );

     return (
       <div data-block="docs-page" className="dk">
         <h1 className="sr-only">文件</h1>
         <div data-block="docs-todo" className="dk-todo"><AskBanner items={todo} /><a className="dk-style" href={hrefOf('docs', 'prose')}>寫作風格</a></div>
         <ul data-block="docs-kpi" className="dk-kpis" aria-label="文件頁的四個數字：週報待回覆、過期的頁、最新一期完成、文件">
           <li><KpiTile label="週報待回覆" value={w.latest ? w.latest.open + ' 題' : '—'} sub={top ? `最新一期 ${range} · 共 ${w.latest?.total ?? 0} 題` : '還沒有週報'} tone={w.latest?.open ? 'warn' : undefined} emphasis={!!w.latest?.open} /></li>
           <li><KpiTile label="過期的頁" value={health ? num(staleN) + ' 頁' : '—'} sub={health ? where : '檢查中'} tone={!health ? undefined : staleN ? 'bad' : 'ok'} /></li>
           <li><KpiTile label="最新一期完成" value={top ? num(top.done) + ' 件' : '—'} sub={top ? `進行中 ${num(top.ongoing)}` + (prev ? ` · 前一期 ${num(prev.done)} 件` : '') : '還沒有週報'} spark={w.reports.slice(0, 8).reverse().map((r) => r.done)} /></li>
           <li><KpiTile label="文件" value={health ? num(files) + ' 份' : '—'} sub="archive、plan、report 不搜" /></li>
         </ul>
         <div role="tablist" aria-label="文件頁的分頁" data-block="docs-tabs" className="dk-tabs">
           {TOP.map((t, i) => (
             <button key={t.id} type="button" role="tab" id={'tab-' + t.id} aria-controls={'panel-' + t.id} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className="dk-tab" data-action={t.id === 'weekly' ? 'open-weekly' : undefined} onClick={() => go(t.href)}
               onKeyDown={(e) => {
                 const next = e.key === 'ArrowRight' || e.key === 'ArrowLeft' ? TOP[(i + 1) % TOP.length] : null;
                 if (next) (e.preventDefault(), go(next.href), document.getElementById('tab-' + next.id)?.focus());
               }}>
               {t.label}{t.n && <span className="dk-tab-n">{t.n}</span>}
             </button>
           ))}
         </div>
         {tab === 'weekly' ? (
           <div role="tabpanel" id="panel-weekly" aria-labelledby="tab-weekly"><WeeklyPane w={w} nonce={nonce} /></div>
         ) : (
           <div role="tabpanel" id="panel-docs" aria-labelledby="tab-docs" data-block="docs-pane" className="dk-pane">
             {onProse ? <div className="dk-cell dk-wide" data-sub-id="search"><ToolCard title="寫作風格" block="docs-style">{prose}{back}</ToolCard></div>
               : full ? <div className="dk-cell dk-wide" data-sub-id="stale"><ToolCard title="要處理的文件" count={health ? bad : undefined} block="docs-stale"><div data-block="docs-health" data-state={health ? undefined : healthErr ? 'error' : 'loading'} className="dk-panel">{healthBody}</div>{back}</ToolCard></div>
               : <><div className="dk-cell" data-sub-id="search">{searchCard}</div><div className="dk-cell" data-sub-id="stale">{staleCard}</div></>}
             <div className="dk-cell" data-sub-id="reader">{readerEl}</div>
           </div>
         )}
         <Dialog open={mapOf !== null} onOpenChange={(o) => !o && setMapOf(null)}>
           <DialogContent data-block="docs-project">{mapOf && <ProjectMap row={mapOf} card={cards(data).find((c) => c.pkey === mapOf.pkey) ?? null} />}</DialogContent>
         </Dialog>
       </div>
     );
   }
   ```

   `results`, `findings`, `rerun`, `healthBody`, `prose` stay as they are above it; `healthBody`'s `<p className="dk-caps">` keeps its three counts.

7. In `station-ui/src/components/Docs.css`, replace lines 13-17 (`.dk-split` and its media block) with:

   In `station-ui/src/components/Docs.css`, lines 13-17:

   ```css
   .dk-todo { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
   .dk-todo > :first-child { flex: 1; min-inline-size: 0; }
   .dk-style { display: inline-flex; align-items: center; min-block-size: 36px; padding-inline: 8px; border-radius: 6px; text-decoration: underline; text-underline-offset: 4px; }
   .dk-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
   .dk-pane { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); align-items: start; }
   .dk-cell { min-inline-size: 0; }
   @media (min-width: 1024px) {
     .dk-pane { grid-template-columns: minmax(0, 20rem) minmax(0, 18rem) minmax(0, 1fr); }
     .dk-wide { grid-column: 1 / 3; }
     .dk-reader { max-block-size: calc(100dvh - 26rem); min-block-size: 20rem; }
   }
   ```

   add `.dk-style:focus-visible` to the focus-ring group on line 8, and `.dk-style` to the `@media (pointer: coarse)` selector list on line 72 (after `.dk-box`).

8. Run it and watch it pass, then the types:

   ```
   cd station-ui && npx vitest run src/components/Docs.test.tsx
   cd station-ui && npx tsc --noEmit
   ```

   Expected: all pass.

9. Commit:

   ```
   git add station-ui/src/components/Docs.tsx station-ui/src/components/Docs.css station-ui/src/components/Docs.test.tsx
   git commit -m "feat(station): docs page as a dashboard — banner, KPI, docs and weekly tabs"
   ```

## Task 3: 手機文件頁 — 分頁在 KPI 之上、KPI 兩欄、子分頁一次一張卡

**Files:**
- Modify: `station-ui/src/components/Docs.tsx` — 用 K 的 `SegTabs` 畫 `docs-subtabs`（搜尋・過期・閱讀）與 `weekly-subtabs`（問題・報告・歷次）；pane 帶 `data-sub`；打開一份文件切到「閱讀」
- Modify: `station-ui/src/components/Docs.css` — 640px 以下（`SegTabs` 的斷點）的排序、KPI 兩欄、依 `data-sub` 只露一張
- Read: `station-ui/src/components/Dash.tsx` — K 的 `SegTabs`
- Read: `station-ui/src/components/Weekly.tsx` — Task 1 的 `WeeklyPane` 的 `sub` 與 `data-sub-id`
- Test: `station-ui/src/components/Docs.test.tsx`

**Flows:** F7, F8

**Interfaces:**
- Consumes: `SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string })`（K，`station-ui/src/components/Dash.tsx`，只在 640px 以下顯示）；`WeeklyPane(p: { w: WeeklyState; nonce: string; sub?: string })`（Task 1，cells `data-sub-id`：`list`、`questions`、`report`）
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests. Append at the end of `describe('Docs', …)`:

   In `station-ui/src/components/Docs.test.tsx`, at the end of `describe('Docs')`:

   ```tsx
     const seg = (block: string) => [...document.querySelector(`[data-block="${block}"]`)!.querySelectorAll('button')];
     const pickSeg = (block: string, label: string) => fireEvent.click(seg(block).find((b) => b.textContent?.startsWith(label))!);
     it('phone: the SegTabs docs-subtabs pick one card; opening a doc moves to 閱讀 (review fix 2)', async () => {
       serve();
       draw();
       const pane = () => document.querySelector('[data-block="docs-pane"]') as HTMLElement;
       expect(pane().getAttribute('data-sub')).toBe('search');
       pickSeg('docs-subtabs', '過期');
       expect(pane().getAttribute('data-sub')).toBe('stale');
       pickSeg('docs-subtabs', '閱讀');
       expect(pane().getAttribute('data-sub')).toBe('reader');
       pickSeg('docs-subtabs', '搜尋');
       expect(pane().getAttribute('data-sub')).toBe('search');
       await searchAndOpen();
       expect(pane().getAttribute('data-sub')).toBe('reader');
     });
     it('phone: the weekly tab has 問題・報告・歷次 SegTabs, 問題 first', async () => {
       serve();
       draw('#/docs?tab=weekly');
       expect(seg('weekly-subtabs').map((b) => b.textContent?.replace(/\d+$/, '').trim())).toEqual(['問題', '報告', '歷次']);
       expect(document.querySelector('[data-block="weekly-pane"]')?.getAttribute('data-sub')).toBe('questions');
       pickSeg('weekly-subtabs', '報告');
       expect(document.querySelector('[data-block="weekly-pane"]')?.getAttribute('data-sub')).toBe('report');
     });
     it('Docs.css up to 640px (the SegTabs breakpoint): the tabs above the KPI tiles, tiles two across, one card at a time; no tab list of its own', () => {
       const phone = css.split('@media (max-width: 640px)')[1] ?? '';
       const order = (sel: string) => Number(new RegExp('\\' + sel + ' \\{ order: (-?\\d+)').exec(phone)?.[1]);
       expect(order('.dk-tabs')).toBeLessThan(order('.dk-kpis'));
       expect(phone).toContain(".dk > [role='tabpanel'] { order: 4; }");
       expect(phone).toMatch(/\.dk-kpis \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
       expect(phone).toContain('[data-sub] > [data-sub-id] { display: none; }');
       expect(css).not.toContain('.dk-sub');
     });
   ```

2. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/Docs.test.tsx
   ```

   Expected: the three new tests fail (no `data-sub`, no `docs-subtabs`／`weekly-subtabs`, no 640px block).

3. Write the implementation. In `station-ui/src/components/Docs.tsx`, the `Dash` import (Task 2's line) takes K's `SegTabs` too; the page builds no tab list of its own:

   In `station-ui/src/components/Docs.tsx`, the import of K's `Dash.tsx`:

   ```tsx
   import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
   ```

4. In `station-ui/src/components/Docs.tsx`, inside `Docs` after the `nonce` line, add the two sub states, and make every `setReader({ … })` that opens a document also move to 閱讀:

   In `station-ui/src/components/Docs.tsx`, after `const nonce = …`:

   ```tsx
     const [sub, setSub] = useState(full ? 'stale' : 'search');
     const [wsub, setWsub] = useState('questions');
     const show = (r: Reader) => (setReader(r), setSub('reader'));
   ```

   Then in `openHit`, `openItem`, the `?path=` effect and the stale row's `onClick`, `setReader(` becomes `show(` (four call sites; `step`'s functional `setReader((r) => …)` stays).

5. In `station-ui/src/components/Docs.tsx`, in the returned JSX, the weekly and docs panels become:

   In `station-ui/src/components/Docs.tsx`, the `{tab === 'weekly' ? (…) : (…)}` block:

   ```tsx
         {tab === 'weekly' ? (
           <div role="tabpanel" id="panel-weekly" aria-labelledby="tab-weekly" className="dk-panel">
             <SegTabs block="weekly-subtabs" active={wsub} onPick={setWsub} tabs={[{ key: 'questions', label: '問題', count: w.latest?.open }, { key: 'report', label: '報告' }, { key: 'list', label: '歷次', count: w.list.st === 'ok' ? w.reports.length : undefined }]} />
             <WeeklyPane w={w} nonce={nonce} sub={wsub} />
           </div>
         ) : (
           <div role="tabpanel" id="panel-docs" aria-labelledby="tab-docs" className="dk-panel">
             <SegTabs block="docs-subtabs" active={sub} onPick={setSub} tabs={[{ key: 'search', label: onProse ? '寫作風格' : '搜尋', count: res && !onProse ? res.hits.length : undefined }, { key: 'stale', label: '過期', count: health ? staleN : undefined }, { key: 'reader', label: '閱讀' }]} />
             <div data-block="docs-pane" className="dk-pane" data-sub={sub}>
               {onProse ? <div className="dk-cell dk-wide" data-sub-id="search"><ToolCard title="寫作風格" block="docs-style">{prose}{back}</ToolCard></div>
                 : full ? <div className="dk-cell dk-wide" data-sub-id="stale"><ToolCard title="要處理的文件" count={health ? bad : undefined} block="docs-stale"><div data-block="docs-health" data-state={health ? undefined : healthErr ? 'error' : 'loading'} className="dk-panel">{healthBody}</div>{back}</ToolCard></div>
                 : <><div className="dk-cell" data-sub-id="search">{searchCard}</div><div className="dk-cell" data-sub-id="stale">{staleCard}</div></>}
               <div className="dk-cell" data-sub-id="reader">{readerEl}</div>
             </div>
           </div>
         )}
   ```


6. In `station-ui/src/components/Docs.css`, before the `@media (pointer: coarse)` block, add:

   In `station-ui/src/components/Docs.css`, before `@media (pointer: coarse)`:

   ```css
   /* 手機（review fix 2）：640px 以下與 K 的 SegTabs 同一個斷點——分頁在 KPI 之上、KPI 兩欄，搜尋在第一屏；SegTabs 一次露一張卡。 */
   @media (max-width: 640px) {
     .dk-todo { order: 1; }
     .dk-tabs { order: 2; }
     .dk-kpis { order: 3; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
     .dk > [role='tabpanel'] { order: 4; }
     [data-sub] > [data-sub-id] { display: none; }
     [data-sub='search'] > [data-sub-id='search'], [data-sub='stale'] > [data-sub-id='stale'], [data-sub='reader'] > [data-sub-id='reader'],
     [data-sub='questions'] > [data-sub-id='questions'], [data-sub='report'] > [data-sub-id='report'], [data-sub='list'] > [data-sub-id='list'] { display: block; }
   }
   ```

   手機子分頁是 K 的 `SegTabs`，641px 以上它自己藏起來（`Dash.tsx`），這裡不另藏；它是 tabpanel 的第一個子元素，不需要 `order`。這一段的斷點跟它一樣是 640px，否則 641–767px 之間卡片被藏、分頁卻不見。

7. Run it and watch it pass, then the types:

   ```
   cd station-ui && npx vitest run src/components/Docs.test.tsx
   cd station-ui && npx tsc --noEmit
   ```

   Expected: all pass.

8. Commit:

   ```
   git add station-ui/src/components/Docs.tsx station-ui/src/components/Docs.css station-ui/src/components/Docs.test.tsx
   git commit -m "feat(station): phone docs — tabs above two-across KPI tiles, one card per sub-tab"
   ```

## Coverage

| promise | task |
|---|---|
| F7 guest 找並讀一份文件：文件 → 搜尋 → 點結果 (3)；done when 右欄顯示該文件 | Task 2（搜尋卡、過期卡 → `docs-reader`，`data-action="open-doc"`）、Task 3（手機切到「閱讀」） |
| F8 guest 讀週報並回覆：文件 → 週報分頁 → 最新一期 → 回覆一題 (4)；done when 回覆送出；報告配色與殼一致 | Task 1（`WeeklyPane`、`data-action="reply"`）、Task 2（週報分頁）、Task 3（手機子分頁）；配色由 J 的週報 token |
| 文件（含週報分頁）｜找到並讀一份文件、哪些頁過期；這週做了什麼、哪些問題要我回 | Task 2（KPI：週報待回覆、過期的頁、最新一期完成；banner） |
| When 找一份文件或看哪頁過期，guest wants to 搜尋並直接讀 | Task 2 |
| When 每週寫週報，guest wants to 在 station 裡讀、回覆問題，風格與其他頁一致 | Task 1、Task 2 |
| removed screens: … 週報是文件裡的一個分頁 | Task 1（`weeklyHref` → `#/docs?tab=weekly`）、Task 2 |
| 每頁開頭一條「要你做的事」：這頁有待處理的事就列出（關卡、可清的 session、到期 TODO、超額帳號），沒有就說「沒有要你處理的」。 | Task 2（`docs-todo`：週報待回覆、過期的頁） |
| 一頁一個最大區塊；其餘收成次要欄或摺疊。 | Task 2（閱讀欄 `1fr`，搜尋與過期是窄欄） |
| 同一份資料只在一頁畫完整版，其他頁只放計數與連結（目前 session 列在 home、live、sessions、list 四頁都畫）。 | Task 2（矩陣只在 `?health=1`，過期卡放清單與看全部） |
| 一套元件：卡片、表格、篩選 chip、KPI 列共用同一組 class | Task 1、Task 2（`ToolCard`、`KpiTile`、`AskBanner`） |
| Dashboard 版型（使用者選「KPI 磚＋小工具格」，kind: dashboard） | Task 2 |
| 少捲動（使用者要求）：桌機 1440×900、typical 資料下整頁不捲動（document 高 ≤ 視窗高）；用並排欄位取代上下堆疊，次要區塊摺成一列計數 | Task 1、Task 2（卡內捲、高度跟 `100dvh`）；實量在 verify |
| 側欄五項：現在 · Sessions · 專案 · 花費 · 文件；週報是文件裡的一個分頁（gate 上決定，operate 規則最多 5 項）；設定留在頂列。 | 他組（K shell）；文件內的週報分頁是 Task 2 |
| 要你做的事 one look on every page: the bordered banner with icon | Task 2（`AskBanner`，寫作風格連結在旁邊） |
| Phone 文件: tabs above the KPI tiles, tiles in 2 columns, so search shows in the first view. | Task 3 |
| `assets/station/station.css` is still read by `scripts/judge.js` | 他組（J weekly tokens） |
