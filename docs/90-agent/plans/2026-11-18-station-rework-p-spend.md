---
status: design-intent
last_verified: 2026-11-18
---

# Station rework P — 花費頁改成 KPI 磚＋工具卡 Implementation Plan

**Goal:** 花費頁一打開就回答「錢花在哪、各帳號額度剩多少、幾點用完」：頁頂「要你做的事」＋篩選、四塊 KPI 磚（5h 剩・7d 剩・這段期間花了・今天）、四張工具卡（額度表・最貴的任務・依 agent 類型・錢花在哪種用量），原本的長頁變成「看全部」的明細頁。
**Architecture:** 純函式留在 `station-ui/src/lib/spend.ts`：`quotaRows` 多算 5h 剩多少、5h 用完預估（H2 的 `out5`）、走勢點與 `tone`，並新增 `activeOf`、`askOf`、`clock`、`dailyOf`。`Spend.tsx` 依 `route.query.get('tab')` 分兩個視圖：沒有 `tab` 是新的總覽（K 的 `AskBanner`、`KpiTile`、`ToolCard`），`tab=detail`（與舊的 `#/spend/quota7`、`#/spend/quota5h`）是現有的圖表與四張表原封不動，`at=` 捲到那一節。用 query 而不是新路徑段，`parseRoute` 不必為這頁改。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31、lucide-react 1.72.0（`station-ui/package.json`），不加依賴。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

索引：[2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md)。本組不產出介面；用 `## 共用介面` 的 `station-ui/src/components/Dash.tsx`（K，含手機分頁 `SegTabs`）、`station-ui/src/lib/route.ts` `PageKey`（K）、station data `quota[].out5`（H2）、`sessions[].account`（H2）。mockup：`.fankeel/build/2026-11-18-station-rework/mockup-spend.html`（data-block：`spend-head`、`spend-todo`、`spend-filter`、`spend-kpi`、`spend-quota`、`spend-top`、`spend-types`、`spend-kinds`；手機框 `?frame=phone` 另有分頁列 `spend-tabs`）。介面的讀法與沒寫清楚的地方在 [2026-11-18-station-rework-p-spend-notes.md](2026-11-18-station-rework-p-spend-notes.md)。

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md:8`。`station-ui/` 是 station v2 的原始碼，`npm run build` 寫 `../assets/station-v2/`，本目錄不出貨（`station-ui/package.json:5`）；建置產物歸 V 組，本組不跑 build。
- 不加依賴：`station-ui/package.json` 的 devDependencies 版本釘死（React 19.3.1、TypeScript 7.0.2、vitest 5.1.0、lucide-react 1.72.0）。
- 測試：在 `station-ui/` 下 `npx vitest run <file>`；型別：`npx tsc --noEmit`（`station-ui/package.json:8`）。implementer 只跑自己的測試檔，不跑全套。
- `@` 對到 `station-ui/src`（`station-ui/vite.config.ts:44`）；vitest 每檔先跑 `src/vitest-setup.ts`，它補了 `Element.prototype.scrollIntoView`（`station-ui/src/vitest-setup.ts:14`）。vitest 把 `.css` import 換成空的，樣式測試從磁碟讀 `Spend.css`（`Spend.test.tsx:10`）。
- 檔頭一行 `// station-ui/src/... — 說明` 註解；兩格縮排、單引號、分號，與現有 `Spend.tsx`、`spend.ts` 一致。
- CSS 只用 logical 屬性：`inset`、`top`、`left`、`right`、`bottom` 一律不得出現（`Spend.test.tsx:247` 斷言）；`@media (pointer: coarse)` 那一行裡手寫的控制項都要 `min-block-size: 44px`（`Spend.test.tsx:238-244`）。
- 顏色只標狀態，元件與 token 跟 shadcn 一致（design §1，`station-ui/src/index.css:53`）；桌機 1440×900、typical 資料下整頁不捲動，每張卡最多 5 列，多的進「看全部」（design §1）。
- `Spend` 維持具名 export：K 的 `station-ui/src/App.tsx:21` 以 `import { Spend } from '@/components/Spend'` 接它。
- 每次 fankeel 變更都 bump 版本（UI 功能 bump minor，source repo 跑 `node scripts/version.js`）；land 時由主 session 做，不在本組任務內。

## Risks

- `## 共用介面` 寫 `quota[].out5`，而頁面資料的額度在 `data.quota.accounts[]`（`lib/station.js:1188`）— Task 1 — 先讀 H2 寫進 `lib/station.js` 的 `serialize()`；若 `out5` 不在 `quota.accounts[i]` 上，`quotaRows` 改讀實際位置，形狀照共用介面（`number | null`）。讀法記在 notes 檔。
- 手機分頁要「窄於 640px 才一次一張卡」，`SegTabs` 只管分頁列自己的顯示，卡的 `hidden` 由本頁決定；jsdom 沒有版面，`vitest-setup.ts:18` 的 `matchMedia` 一律回 `matches: false` — Task 2 — 本頁用 `matchMedia('(max-width: 640px)')` 決定要不要藏卡，寬螢幕四張都不帶 `hidden`；412px 那則測試把 `matchMedia` 換成照寬度回答，結束時還原。`SegTabs` 內部是按鈕還是 `role="tab"` 不鎖，測試照文字找可按的那個。
- `KpiTile` 的 `value` 是字串，帶不了 `data-sum` — Task 2 — `data-sum` 放在包住四塊磚的 `div[data-block="spend-kpi"]` 上，不靠 `KpiTile` 的內部結構；測試只看 `textContent` 與這個外層屬性。
- 總覽變成預設視圖，舊測試找的圖表、圖例、改名、四張明細表都搬到 `?tab=detail` — Task 2 — `draw()` 的預設路由改成 `tab=detail`，舊測試一行不動就照舊；`hrefOf('list')` 在 K 之後不存在（`PageKey` 拿掉 `list`），`TopList` 的連結與對應斷言改成 `hrefOf('sessions')`。
- 5h 的「現在」只有在某個 5h 窗口涵蓋 `now` 時才有讀數；窗口過了、還沒新讀數時寫「已重設，還沒有新讀數」，不顯示 0% 假裝知道 — Task 1 — 測試的第三個帳號就是這一例。
- 1440×900 不捲動是版面性質，jsdom 量不到 — Task 3 — 樣式測試只鎖住格線欄數與 coarse 44px；實際高度由 verify 以 render 截圖確認（V 組建置後）。

## Task 1: `lib/spend.ts` — 5h 剩多少、使用中帳號、要你做的事、每日金額

**Files:**
- Modify: `station-ui/src/lib/spend.ts` — `QAcc`、`QuotaRow` 加欄位；`quotaRows` 加 `now` 參數、算 5h 與 `tone`、快用完的排前面；新增 `clock`、`activeOf`、`askOf`、`dailyOf`
- Read: `lib/quota.js` — `quotaOf` 每個帳號的 `steps7`、`windows: { start, end, steps }[]`、`forecast` 形狀（`lib/quota.js:207-273`）
- Read: `lib/station.js` — `serialize()` 把 `quota: { accounts }` 交給頁面（`lib/station.js:1188`），H2 在每個帳號加 `out5`
- Read: `station-ui/src/lib/model.js` — `Session` 的 `state`（`'live'`／`'stale'`／`'down'`）與 `updated`、`dayOf`
- Test: `station-ui/src/lib/spend.test.ts`

**Interfaces:**
- Consumes: station data `quota[].out5`（H2，`number | null`，讀為 `data.quota.accounts[i].out5`）；station data `sessions[].account`（H2，欄位名不變）
- Produces: `QuotaRow` 多 `used5: number | null; out5: number | null; resets5: number | null; spark5: number[]; spark7: number[]; tone: 'out' | 'low' | 'ok' | 'none'`；`quotaRows(data: StationData | null, accounts: Account[], now?: number): QuotaRow[]`（`now` 省略時 5h 欄位全是 `null`，排序 out → low → ok → none，同類保持原序）；`clock(ms: number, now: number): string`（同一天 `HH:MM`，否則 `週X HH:MM`）；`activeOf(data: StationData | null): string | null`（`state === 'live'` 且有 `account` 的 session 中 `updated` 最新那個的帳號）；`askOf(rows: QuotaRow[], active: string | null, now: number): string | null`；`dailyOf(facts: Fact[], days: string[], acc: string): number[]`

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/lib/spend.test.ts`, change the import line to:

   In `station-ui/src/lib/spend.test.ts`, line 3:

   ```ts
   import { accountsOf, activeOf, askOf, cents, clock, dailyOf, factsOf, kindsOf, kpiOf, namesValue, parseNames, pick, quotaRows, rangeOf, seriesOf, stacksOf, topOf, total, typesOf } from './spend';
   ```

2. In `station-ui/src/lib/spend.test.ts`, append after the last `});` of `describe('spend', …)`:

   ```ts
   describe('spend — the overview (F6)', () => {
     const H = 36e5;
     const Q = {
       sessions: [
         { id: 'x', state: 'live', account: '1 09:00', updated: NOW - H, days: [] },
         { id: 'y', state: 'live', account: '2 09:00', updated: NOW - 60e3, days: [] },
         { id: 'z', state: 'stale', account: '3 09:00', updated: NOW, days: [] },
       ],
       quota: { accounts: [
         { key: '1 09:00', wd: 1, hm: '09:00', forecast: { pct: 30, resets: NOW + 3 * 864e5, out: null }, steps7: [{ from: 0, to: 1, v: 10 }, { from: 1, to: 2, v: 30 }],
           windows: [{ start: NOW - 2 * H, end: NOW + 3 * H, steps: [{ from: NOW - 2 * H, to: NOW - H, v: 20 }, { from: NOW - H, to: NOW, v: 38 }] }], out5: NOW + 2 * H },
         { key: '2 09:00', wd: 2, hm: '09:00', forecast: { pct: 50, resets: NOW + 864e5, out: null },
           windows: [{ start: NOW - 6 * H, end: NOW - H, steps: [{ from: NOW - 6 * H, to: NOW - H, v: 90 }] }], out5: NOW - 2 * H },
         { key: '3 09:00', wd: 3, hm: '09:00', forecast: { pct: 40, resets: NOW + 864e5, out: null },
           windows: [{ start: NOW - H, end: NOW + 4 * H, steps: [{ from: NOW - H, to: NOW, v: 104 }] }] },
       ] },
     } as unknown as StationData;
     const rows = quotaRows(Q, accountsOf(Q), NOW);
     it('5h is the window covering now; a spent one first, a running-out one next, a passed window no reading', () => {
       expect(rows.map((q) => [q.key, q.tone, q.used5, q.out5, q.resets5, q.spark5, q.spark7])).toEqual([
         ['3 09:00', 'out', 104, null, NOW + 4 * H, [104], []],
         ['1 09:00', 'low', 38, NOW + 2 * H, NOW + 3 * H, [20, 38], [10, 30]],
         ['2 09:00', 'ok', null, null, null, [], []],
       ]);
       expect(quotaRows(Q, accountsOf(Q)).map((q) => [q.key, q.used5, q.out5])).toEqual([['1 09:00', null, null], ['2 09:00', null, null], ['3 09:00', null, null]]);
     });
     it('the account in use is the newest live session\'s; clock is HH:MM today and 週X HH:MM after', () => {
       expect([activeOf(Q), activeOf(null), clock(NOW + 2 * H, NOW), clock(NOW + 864e5, NOW)]).toEqual(['2 09:00', null, '11:00', '週三 09:00']);
     });
     it('要你做的事 names the spent and the running-out accounts, then where to switch or when to wait', () => {
       expect(askOf(rows, '2 09:00', NOW)).toBe('週三 09:00 重置的帳號 已用完（5h 用了 104%）；週一 09:00 重置的帳號 會在重設前用完：5h 約 11:00（估）。沒有別的帳號可換，放慢或等 12:00 重設。');
       expect(askOf(rows, '1 09:00', NOW)).toBe('週三 09:00 重置的帳號 已用完（5h 用了 104%）；週一 09:00 重置的帳號 會在重設前用完：5h 約 11:00（估）。可以換到「週二 09:00 重置的帳號」。');
       expect(askOf(rows.filter((q) => q.tone === 'ok'), null, NOW)).toBeNull();
     });
     it('dailyOf is one amount per day of the range, narrowed to the account', () => {
       expect(dailyOf(facts, W.days, 'all')).toEqual([0, 0, 0, 0, 0.4, 1.25, 3.75]);
       expect(dailyOf(facts, W.days, '4 12:00')).toEqual([0, 0, 0, 0, 0, 1.25, 3.75]);
     });
   });
   ```

3. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/lib/spend.test.ts
   ```

   Expected: the new describe fails — `activeOf`, `askOf`, `clock`, `dailyOf` are not exported, and `quotaRows` rows have no `tone`.

4. Write the implementation. In `station-ui/src/lib/spend.ts`, replace the `QuotaRow` type (line 20) with:

   In `station-ui/src/lib/spend.ts`, `export type QuotaRow`:

   ```ts
   export type QuotaRow = { key: string; name: string; uuids: string[]; pct7: number | null; resets: number | null; out: number | null; pp7: number | null; last5: number | null; state: 'none' | 'out' | 'warn' | 'ok';
     used5: number | null; out5: number | null; resets5: number | null; spark5: number[]; spark7: number[]; tone: 'out' | 'low' | 'ok' | 'none' };
   ```

5. In `station-ui/src/lib/spend.ts`, replace the `QAcc` type (line 24) with:

   In `station-ui/src/lib/spend.ts`, `type QAcc`:

   ```ts
   type Step = { from: number; to: number; v: number };
   type QAcc = { key: string; wd: number; hm: string; uuids?: string[]; pp7?: number | null; out5?: number | null; steps7?: Step[]; windows?: { start?: number; end: number; steps?: Step[] }[]; forecast?: { pct: number | null; resets: number | null; out: number | null } | null };
   ```

6. In `station-ui/src/lib/spend.ts`, below `export function when(…)` (line 42), add:

   ```ts
   /** 今天的時刻只寫 HH:MM，別天加星期：額度卡與要你做的事都用它。 */
   export function clock(ms: number, now: number): string {
     const d = new Date(ms), p = (n: number) => String(n).padStart(2, '0'), hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
     return dayOf(ms) === dayOf(now) ? hm : `週${WD[d.getDay()]} ${hm}`;
   }
   ```

7. In `station-ui/src/lib/spend.ts`, replace the whole `quotaRows` function and its comment (lines 175-182) with:

   In `station-ui/src/lib/spend.ts`, `quotaRows`:

   ```ts
   const RANK = { out: 0, low: 1, ok: 2, none: 3 } as const;
   /** 每個帳號 7d 的最新讀數與照 24 小時速度的用完時間（lib/quota.js forecast）；5h 是涵蓋 now 的那個窗口的最後一步，
    *  用完時間是 H2 的 out5（lib/quota.js forecast5h，已過的不算）。tone：out 已用完、low 會在重設前用完；快用完的排前面。 */
   export function quotaRows(data: StationData | null, accounts: Account[], now = NaN): QuotaRow[] {
     return qAccounts(data).map((a): QuotaRow => {
       const f = a.forecast ?? null, pct7 = f && typeof f.pct === 'number' ? f.pct : null, w = a.windows ?? [];
       const cur = w.find((x) => (x.start ?? x.end - 5 * 36e5) <= now && now < x.end), st = cur?.steps ?? [];
       const used5 = st.length ? st[st.length - 1].v : null, out5 = typeof a.out5 === 'number' && a.out5 > now ? a.out5 : null;
       const tone = (pct7 !== null && pct7 >= 100) || (used5 !== null && used5 >= 100) ? 'out' : f?.out || out5 ? 'low' : pct7 === null && used5 === null ? 'none' : 'ok';
       return { key: a.key, name: accounts.find((x) => x.key === a.key)?.name ?? a.key, uuids: uid8s(a), pct7, resets: f?.resets ?? null, out: f?.out ?? null,
         pp7: typeof a.pp7 === 'number' ? a.pp7 : null, last5: w.length ? w[w.length - 1].end : null, state: pct7 === null ? 'none' : pct7 >= 100 ? 'out' : f?.out ? 'warn' : 'ok',
         used5, out5, resets5: cur ? cur.end : null, spark5: st.map((s) => s.v), spark7: (a.steps7 ?? []).slice(-14).map((s) => s.v), tone };
     }).sort((x, y) => RANK[x.tone] - RANK[y.tone]);
   }
   type Live = { state?: string; account?: string | null; updated?: unknown };
   /** 使用中的帳號：在跑的 session 裡最近更新那個的帳號（H2 的 sessions[].account）。 */
   export function activeOf(data: StationData | null): string | null {
     const t = (v: unknown) => (typeof v === 'number' ? v : Date.parse(String(v ?? '')) || 0);
     let best: Live | null = null;
     for (const s of (data?.sessions ?? []) as unknown as Live[]) if (s.state === 'live' && s.account && (!best || t(s.updated) > t(best.updated))) best = s;
     return best?.account ?? null;
   }
   /** 要你做的事：已用完與會在重設前用完的帳號，再說能換到哪個帳號，沒得換就等最早的 5h 重設。全都撐得到重設時是 null。 */
   export function askOf(rows: QuotaRow[], active: string | null, now: number): string | null {
     const bad = rows.filter((q) => q.tone === 'out' || q.tone === 'low');
     if (!bad.length) return null;
     const say = bad.map((q) => q.tone === 'out'
       ? `${q.name} 已用完（${q.used5 !== null && q.used5 >= 100 ? `5h 用了 ${q.used5}%` : `7d 用了 ${q.pct7}%`}）`
       : `${q.name} 會在重設前用完：${[q.out5 ? `5h 約 ${clock(q.out5, now)}（估）` : '', q.out ? `7d ${clock(q.out, now)}` : ''].filter(Boolean).join('，')}`);
     const spare = rows.find((q) => q.tone === 'ok' && q.key !== active);
     const soon = bad.map((q) => q.resets5).filter((x): x is number => x !== null).sort((a, b) => a - b)[0];
     return say.join('；') + '。' + (spare ? `可以換到「${spare.name}」` : `沒有別的帳號可換，放慢或等${soon ? ` ${clock(soon, now)} ` : ''}重設`) + '。';
   }
   /** 區間裡每天一個金額（KPI 磚的走勢線與「今天」）。 */
   export function dailyOf(facts: Fact[], days: string[], acc: string): number[] {
     const at = new Map(days.map((d) => [d, 0]));
     for (const f of pick(facts, days, acc)) at.set(f.day, (at.get(f.day) ?? 0) + f.usd);
     return days.map((d) => at.get(d) ?? 0);
   }
   ```

8. Run it and watch it pass, then the type check:

   ```
   cd station-ui && npx vitest run src/lib/spend.test.ts && npx tsc --noEmit
   ```

   Expected: every test in `spend.test.ts` passes (the existing `quotaRows` assertions keep their order: a spent account ranks first, `none` last); `tsc` reports nothing in `spend.ts`.

9. Commit:

   ```
   git add station-ui/src/lib/spend.ts station-ui/src/lib/spend.test.ts
   git commit -m "feat(station-ui): spend quota rows carry 5h left, its out-time and a tone"
   ```

## Task 2: `Spend.tsx` — 總覽：要你做的事＋篩選、四塊 KPI 磚、四張工具卡；舊頁成為「看全部」

**Flows:** F6

**Files:**
- Modify: `station-ui/src/components/Spend.tsx` — 新增 `Overview`、`QuotaCard`、`RowsCard` 與 `p5`／`p7`／`left`；`Spend` 依 `tab` 分總覽與明細；`TopList` 連結改 `hrefOf('sessions')`
- Read: `station-ui/src/components/Dash.tsx` — K 的 `AskBanner`、`KpiTile`、`ToolCard`、`SegTabs`（形狀照 `## 共用介面`，不改它）
- Read: `station-ui/src/lib/route.ts` — K 的 `PageKey` 與 `hrefOf`
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState` 的空、載入、錯誤狀態
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-spend.html` — 各 data-block 的內容與字句（行 593-736）
- Test: `station-ui/src/components/Spend.test.tsx`

**Interfaces:**
- Consumes: `quotaRows(data, accounts, now)`、`activeOf(data)`、`askOf(rows, active, now)`、`clock(ms, now)`、`dailyOf(facts, days, acc)`、`QuotaRow.tone`／`used5`／`out5`／`resets5`／`spark5`／`spark7`（Task 1）；`AskBanner(p: { items: { text: string; href?: string; action?: string }[]; empty?: string })`、`KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] })`、`ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`、`SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string })`（K，`station-ui/src/components/Dash.tsx`）；`PageKey`（K，`station-ui/src/lib/route.ts`）
- Produces: `export function Spend(p: PageProps): JSX.Element`（名字不變）；路由約定 `#/spend` 是總覽，`#/spend?tab=detail&at=<quota|top|types|kinds|chart>` 是明細並捲到 `#sp-<at>-h`，`#/spend/quota7`、`#/spend/quota5h` 仍進明細並捲到額度；總覽的 class `sp-dash`、`sp-ask`、`sp-ask-ctl`、`sp-kpis`、`sp-cards`、`sp-qa`、`sp-qa-id`、`sp-rows`、`sp-row`、`sp-row-t`、`sp-rest-line`、每張卡外層 `sp-pane`（`data-pane="quota|top|types|kinds"`，窄於 640px 時非選中的帶 `hidden`），手機分頁列 `data-block="spend-tabs"`，明細的 `sp-back`（Task 3 給樣式）

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/components/Spend.test.tsx`, the `draw` helper (lines 36-39) becomes — the old tests now open the detail view, where everything they look at still is:

   In `station-ui/src/components/Spend.test.tsx`, `function draw`:

   ```tsx
   function draw(over: Partial<PageProps> = {}) {
     const props: PageProps = { data: DATA, load: OK, now: NOW, route: { page: 'spend', parts: [], query: new URLSearchParams('tab=detail') }, go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over };
     return { ...render(<Spend {...props} />), props };
   }
   ```

2. In `station-ui/src/components/Spend.test.tsx`, line 99, the task link now goes to Sessions (K drops the `list` key):

   ```tsx
       expect(container.querySelector('[data-action="open-task"]')?.getAttribute('href')).toBe('#/sessions?task=' + encodeURIComponent('甲任務'));
   ```

3. In `station-ui/src/components/Spend.test.tsx`, line 2 becomes `import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';`, then insert before `describe('Spend — styles', …)`:

   ```tsx
   describe('Spend — overview (F6: 頁頂 KPI 與額度表顯示)', () => {
     const H = 36e5;
     const home = { page: 'spend' as const, parts: [], query: new URLSearchParams() };
     const acc1 = { key: '4 12:00', wd: 4, hm: '12:00', uuids: [], pp7: null, forecast: { pct: 65, resets: NOW + 2 * 864e5, out: NOW + 864e5 }, steps7: [{ from: 0, to: 1, v: 50 }, { from: 1, to: 2, v: 65 }],
       windows: [{ start: NOW - 2 * H, end: NOW + 3 * H, steps: [{ from: NOW - 2 * H, to: NOW - H, v: 20 }, { from: NOW - H, to: NOW, v: 38 }] }], out5: NOW + 2 * H };
     const acc2 = { key: '5 03:00', wd: 5, hm: '03:00', uuids: [], pp7: null, forecast: { pct: 40, resets: NOW + 3 * 864e5, out: null }, windows: [] };
     const sessions = (DATA.sessions as unknown as Record<string, unknown>[]).map((s, i) => ({ ...s, state: i === 0 ? 'live' : 'stale', updated: NOW - i * H }));
     const LIVE = { ...DATA, sessions, quota: { accounts: [acc1, acc2] } } as unknown as StationData;
     const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`)!;
     it('opens on 要你做的事, four KPI tiles that close on the range total, and the quota table', () => {
       const { container } = draw({ data: LIVE, route: home });
       expect(block(container, 'spend-head').textContent).toContain('實驗室 會在重設前用完：5h 約 11:00（估），7d 週三 09:00。可以換到「週五 03:00 重置的帳號」。');
       const kpi = block(container, 'spend-kpi');
       expect(kpi.getAttribute('data-sum')).toBe('6.07');
       for (const s of ['剩 62%', '約 11:00 用完（估） · 12:00 重設', '剩 35%', '週三 09:00 用完 · 週四 09:00 重設', '$6.07', '$3.75']) expect(kpi.textContent).toContain(s);
       const trs = [...block(container, 'spend-quota').querySelectorAll('tbody tr')];
       expect([trs.map((tr) => tr.getAttribute('data-tone')), trs[0].textContent?.includes('使用中'), trs[1].textContent?.includes('沒在用')]).toEqual([['low', 'ok'], true, true]);
       expect(block(container, 'spend-chart')).toBeNull();
     });
     it('a card shows four rows and folds the rest into one line, its amounts adding to the total', () => {
       const crowd = { ...LIVE, sessions: Array.from({ length: 7 }, (_, i) => ({ id: `m${i}`, task: `任務${i}`, project: 'p', account: '4 12:00', days: [row(0, 'agent', `t${i}`, five(7 - i + 0.111, 0))] })) } as unknown as StationData;
       const { container } = draw({ data: crowd, route: home });
       const card = (b: string) => [block(container, b).querySelectorAll('.sp-row').length, block(container, b).querySelector('.sp-rest-line')?.textContent, block(container, b).querySelector('[data-sum]')?.getAttribute('data-sum')];
       expect([card('spend-top'), card('spend-types'), card('spend-kinds')]).toEqual([[4, '其餘 3 個 · $6.34', '28.78'], [4, '其餘 3 種 · $6.34', '28.78'], [1, undefined, '28.78']]);
       expect(block(container, 'spend-top').querySelector('[data-action="open-task"]')?.getAttribute('href')).toBe('#/sessions?task=' + encodeURIComponent('任務0'));
     });
     it('with every account lasting to its reset the banner says nothing is waiting', () => {
       const calm = { ...LIVE, quota: { accounts: [acc2] } } as unknown as StationData;
       expect(block(draw({ data: calm, route: home }).container, 'spend-head').textContent).toContain('沒有要你處理的：每個帳號照現在的速度都撐得到重設。');
     });
     it('the account select narrows the tiles to that account', () => {
       const { container } = draw({ data: LIVE, route: home });
       fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: '5 03:00' } });
       const kpi = block(container, 'spend-kpi');
       expect([kpi.getAttribute('data-sum'), kpi.textContent?.includes('剩 60%'), kpi.textContent?.includes('5h 額度 · 週五 03:00 重置的帳號')]).toEqual(['0.67', true, true]);
     });
     it('看全部 is the detail view: the chart and the tables, a way back, and the section it was opened at', () => {
       const { container } = draw({ data: LIVE, route: { page: 'spend', parts: [], query: new URLSearchParams('tab=detail&at=kinds') } });
       expect([Boolean(block(container, 'spend-chart')), Boolean(container.querySelector('#sp-kinds-h')), container.querySelector('.sp-back')?.getAttribute('href')]).toEqual([true, true, '#/spend']);
     });
     it('at 412px the cards are tabs (spend-tabs): only the picked card shows, the others carry hidden; wide, none is hidden', () => {
       const panes = (c: HTMLElement) => [...c.querySelectorAll('.sp-pane')].map((p) => [p.getAttribute('data-pane'), (p as HTMLElement).hidden]);
       expect(panes(draw({ data: LIVE, route: home }).container).every(([, h]) => h === false)).toBe(true);
       cleanup();
       const mm = vi.spyOn(window, 'matchMedia').mockImplementation((q: string) => ({ matches: /max-width: 640px/.test(q) ? 412 <= 640 : false, media: q, onchange: null,
         addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }) as unknown as MediaQueryList);
       try {
         const { container } = draw({ data: LIVE, route: home });
         expect(block(container, 'spend-tabs')).not.toBeNull();
         expect(panes(container)).toEqual([['quota', false], ['top', true], ['types', true], ['kinds', true]]);
         const tab = [...block(container, 'spend-tabs').querySelectorAll<HTMLElement>('button, [role="tab"]')].find((b) => b.textContent?.startsWith('最貴的任務'))!;
         fireEvent.click(tab);
         expect(panes(container)).toEqual([['quota', true], ['top', false], ['types', true], ['kinds', true]]);
       } finally { mm.mockRestore(); }
     });
   });
   ```

4. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/Spend.test.tsx
   ```

   Expected: the overview describe fails (no `spend-head` banner, `spend-kpi` has no `data-sum`, no `.sp-back`, no `.sp-pane` or `spend-tabs`); the `open-task` assertion fails on the old list href; every other test passes against `tab=detail`.

5. Write the implementation. In `station-ui/src/components/Spend.tsx`, replace the import block (lines 3-15) with:

   In `station-ui/src/components/Spend.tsx`, the imports:

   ```tsx
   import { Fragment, useEffect, useMemo, useState } from 'react';
   import type { KeyboardEvent, ReactNode } from 'react';
   import { Ban, CircleCheck, Hourglass, Pencil, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react';
   import { BlockState, Missing } from '@/components/BlockState';
   import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
   import { Button } from '@/components/ui/button';
   import { getJson, postForm } from '@/lib/fetch';
   import { dayOf } from '@/lib/model.js';
   import { readAtLabel } from '@/lib/poll.js';
   import { hrefOf } from '@/lib/route';
   import type { PageProps, StationData } from '@/lib/route';
   import { accountsOf, activeOf, askOf, cents, clock, dailyOf, factsOf, KIND_LABEL, KINDS, kindsOf, kpiOf, namesOf, namesValue, opusRate, parseNames, pct, pick, quotaRows, rangeOf, stacksOf, TIME_DIMS, tokShort, topOf, typesOf, UNKNOWN, UNSPLIT, usd, val, weekday, when } from '@/lib/spend';
   import type { Account, Bar, Dim, Fact, Five, Kind, Kpi, Metric, QuotaRow, Range, RangeKind, Stacks } from '@/lib/spend';
   import './Spend.css';
   ```

   and change the file's first comment line to `// station-ui/src/components/Spend.tsx — 花費頁（mockup-spend.html，Flows F6）：總覽是要你做的事、四塊 KPI 磚與四張工具卡，?tab=detail 是圖表與明細表。`

6. In `station-ui/src/components/Spend.tsx`, inside `TopList`, the task link's `href` becomes:

   ```tsx
               <a href={by === 'task' ? hrefOf('sessions') + '?task=' + encodeURIComponent(x.name) : hrefOf('session', x.id, 'talk')} data-action={by === 'task' ? 'open-task' : 'open-talk'} dir="auto">{x.name}</a>
   ```

7. In `station-ui/src/components/Spend.tsx`, directly above `export function Spend`, add the overview:

   ```tsx
   // ── 總覽（mockup-spend.html）：要你做的事＋篩選、四塊 KPI 磚、四張工具卡，每張最多 4 列，其餘一行，看全部進明細。
   const TONE_TEXT: Record<QuotaRow['tone'], string> = { out: '已用完', low: '會在重設前用完', ok: '撐得到重設', none: '還沒有讀數' };
   const TONE_ICON = { out: Ban, low: TriangleAlert, ok: CircleCheck, none: Hourglass } as const;
   const RANGE_WORD: Record<RangeKind, string> = { week: '本週', lastweek: '上週', '30': '近 30 天', custom: '這段期間' };
   const left = (used: number | null) => (used === null ? '—' : `剩 ${Math.max(0, 100 - used)}%`);
   const tileTone = (q: QuotaRow | undefined) => (!q || q.tone === 'none' ? undefined : q.tone === 'out' ? 'bad' as const : q.tone === 'low' ? 'warn' as const : 'ok' as const);
   const detailAt = (at: string) => hrefOf('spend') + '?tab=detail&at=' + at;
   // 手機（窄於 640px）：四張卡用 K 的 SegTabs 切，一次一張；寬螢幕四張都在，不帶 hidden。
   const PANES = [['quota', '額度'], ['top', '最貴的任務'], ['types', 'agent 類型'], ['kinds', '用量種類']] as const;
   type Pane = (typeof PANES)[number][0];
   const PHONE = '(max-width: 640px)';
   function useNarrow(): boolean {
     const [n, setN] = useState(() => window.matchMedia(PHONE).matches);
     useEffect(() => { const m = window.matchMedia(PHONE), on = () => setN(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
     return n;
   }
   function p5(q: QuotaRow, now: number): string {
     if (q.used5 === null) return q.tone === 'none' ? '還沒有讀數：這個帳號的 session 跑起來才會有' : '已重設，還沒有新讀數';
     if (q.used5 >= 100) return `用了 ${q.used5}%` + (q.resets5 ? `，${clock(q.resets5, now)} 重設` : '');
     return (q.out5 ? `約 ${clock(q.out5, now)} 用完（估）` : '重設前用不完（估）') + (q.resets5 ? ` · ${clock(q.resets5, now)} 重設` : '');
   }
   function p7(q: QuotaRow, now: number): string {
     if (q.pct7 === null) return '還沒有 7d 讀數';
     if (q.pct7 >= 100) return `已用完，${q.resets ? clock(q.resets, now) + ' 重設' : '重設時間不明'}`;
     return (q.out ? `${clock(q.out, now)} 用完` : '重設前用不完') + (q.resets ? ` · ${clock(q.resets, now)} 重設` : '');
   }

   function QuotaCard({ rows, active, now }: { rows: QuotaRow[]; active: string | null; now: number }) {
     const low = rows.filter((q) => q.tone === 'out' || q.tone === 'low').length;
     return (
       <ToolCard title="額度" count={rows.length} more={detailAt('quota')} block="spend-quota">
         {rows.length ? <table className="sp-qa">
           <caption className="sr-only">每個帳號 5h 與 7d 剩下的額度，和照現在速度幾點用完；快用完的在上面</caption>
           <thead><tr><th scope="col">帳號</th><th scope="col">5h · 照最近 1 小時的速度估</th><th scope="col">7d · 照近 24 小時的速度</th></tr></thead>
           <tbody>{rows.slice(0, 5).map((q) => { const Icon = TONE_ICON[q.tone]; return (
             <tr key={q.key} data-tone={q.tone}>
               <th scope="row"><span className="sp-qa-id"><Icon aria-hidden="true" /><span className="sr-only">{TONE_TEXT[q.tone]}：</span><span dir="auto">{q.name}</span><span className="sp-meta">{q.key === active ? '使用中' : '沒在用'}</span></span></th>
               <td><b className="tabular-nums">{left(q.used5)}</b> <span className="sp-meta" data-source="lib/quota.js forecast5h">{p5(q, now)}</span></td>
               <td><b className="tabular-nums">{left(q.pct7)}</b> <span className="sp-meta" data-source="lib/quota.js forecast">{p7(q, now)}</span></td>
             </tr>); })}</tbody>
         </table> : <p className="sp-meta">還沒有帳號的額度讀數。任何帳號的 session 跑起來、pane 寫下讀數後，各帳號 5h 與 7d 剩多少會出現在這裡。</p>}
         {low > 0 && <p className="sp-meta sp-rest-line">{low} 個已用完或會在重設前用完</p>}
       </ToolCard>
     );
   }

   type Line = { key: string; name: ReactNode; meta?: string; usd: number; bar?: number };
   function RowsCard({ title, block, more, unit, list, total, empty }: { title: string; block: string; more: string; unit: string; list: Line[]; total: number; empty: string }) {
     const four = list.slice(0, 4), rest = list.slice(4), restUsd = rest.reduce((n, x) => n + x.usd, 0);
     const u = cents([...four.map((x) => x.usd), restUsd], total, rest.length ? 4 : undefined);
     return (
       <ToolCard title={title} count={list.length} more={more} block={block}>
         {four.length ? <ul className="sp-rows" data-sum={total.toFixed(2)} aria-label={`${title}，大的在前`}>
           {four.map((x, i) => <li key={x.key} className="sp-row">
             <span className="sp-row-t">{x.name}</span>
             {x.meta !== undefined && <span className="sp-meta" dir="auto">{x.meta}</span>}
             {x.bar !== undefined && <span className="sp-meter" aria-hidden="true"><i style={{ inlineSize: x.bar * 100 + '%' }} /></span>}
             <span className="sp-num">{pct(total ? x.usd / total : 0)}</span>
             <span className="sp-num">{usd(u[i])}</span>
           </li>)}
         </ul> : <p className="sp-meta">{empty}</p>}
         {rest.length > 0 && <p className="sp-meta sp-rest-line">其餘 {rest.length} {unit} · <span className="tabular-nums">{usd(u[4])}</span></p>}
       </ToolCard>
     );
   }

   function Overview({ data, now, rows, acc, facts, r, kpi, filters }: { data: StationData | null; now: number; rows: QuotaRow[]; acc: string; facts: Fact[]; r: Range; kpi: Kpi; filters: ReactNode }) {
     const active = activeOf(data), q = rows.find((x) => x.key === (acc !== 'all' ? acc : active)) ?? rows[0];
     const ask = askOf(rows, active, now), mine = pick(facts, r.days, acc), k = kindsOf(mine), who = q ? ' · ' + q.name : '';
     const today = dailyOf(facts, [dayOf(now)], acc)[0];
     const delta = kpi.prev === null ? '資料不夠早，往前比不了' : `比${PREV[r.kind]}${kpi.dir === 'up' ? '多' : kpi.dir === 'down' ? '少' : '一樣'} ${usd(Math.abs(kpi.delta))}${kpi.pct !== null ? `（${kpi.dir === 'down' ? '−' : '+'}${kpi.pct}%）` : ''}`;
     const kinds: Line[] = [...KINDS.map((x) => ({ key: x, name: KIND_LABEL[x], usd: k.usd[x] })), ...(k.unsplit > 0 ? [{ key: UNSPLIT, name: '沒有分成分', usd: k.unsplit }] : [])]
       .filter((x) => x.usd > 0.005).sort((a, b) => b.usd - a.usd);
     const top = kinds[0]?.usd ?? 0;
     const narrow = useNarrow(), [pane, setPane] = useState<Pane>('quota');
     const off = (k: Pane) => narrow && k !== pane;
     return (
       <div data-block="spend" className="sp sp-dash">
         <h1 className="sr-only">花費</h1>
         <div data-block="spend-head" className="sp-ask">
           <AskBanner items={ask ? [{ text: ask, href: detailAt('quota') }] : []} empty="沒有要你處理的：每個帳號照現在的速度都撐得到重設。" />
           <div data-block="spend-filter" className="sp-ask-ctl">{filters}</div>
         </div>
         <div data-block="spend-kpi" className="sp-kpis" data-sum={kpi.total.toFixed(2)}>
           <KpiTile label={'5h 額度' + who} value={q ? left(q.used5) : '—'} sub={q ? p5(q, now) : '還沒有讀數'} tone={tileTone(q)} emphasis spark={q?.spark5} />
           <KpiTile label={'7d 額度' + who} value={q ? left(q.pct7) : '—'} sub={q ? p7(q, now) : '還沒有讀數'} tone={tileTone(q)} spark={q?.spark7} />
           <KpiTile label={RANGE_WORD[r.kind] + '花了'} value={usd(kpi.total)} sub={delta} spark={dailyOf(facts, r.days, acc)} />
           <KpiTile label="今天" value={usd(today)} sub={`每天平均 ${usd(kpi.avg)}` + (kpi.maxDay ? ` · 最貴 ${md(kpi.maxDay.day)} ${usd(kpi.maxDay.usd)}` : '')} />
         </div>
         <SegTabs block="spend-tabs" tabs={PANES.map(([key, label]) => ({ key, label }))} active={pane} onPick={(k) => setPane(k as Pane)} />
         <div className="sp-cards">
           <div className="sp-pane" data-pane="quota" hidden={off('quota')}><QuotaCard rows={rows} active={active} now={now} /></div>
           <div className="sp-pane" data-pane="top" hidden={off('top')}><RowsCard title="最貴的任務" block="spend-top" more={hrefOf('sessions') + '?sort=cost'} unit="個" total={kpi.total} empty="這段期間沒有花到錢的任務。換一段區間，或把帳號切回「全部帳號」。"
             list={topOf(mine, 'task').map((x) => ({ key: x.key, usd: x.usd, meta: x.project || '—', name: <a href={hrefOf('sessions') + '?task=' + encodeURIComponent(x.name)} data-action="open-task" dir="auto">{x.name}</a> }))} /></div>
           <div className="sp-pane" data-pane="types" hidden={off('types')}><RowsCard title="依 agent 類型" block="spend-types" more={detailAt('types')} unit="種" total={kpi.total} empty="這段期間主 session 與 agent 都沒有花費。"
             list={typesOf(mine).map((x) => ({ key: x.type, usd: x.usd, name: <code dir="auto">{x.type}</code> }))} /></div>
           <div className="sp-pane" data-pane="kinds" hidden={off('kinds')}><RowsCard title="錢花在哪種用量" block="spend-kinds" more={detailAt('kinds')} unit="種" total={k.U} empty="這段期間沒有用量。"
             list={kinds.map((x) => ({ ...x, bar: top ? x.usd / top : 0 }))} /></div>
         </div>
       </div>
     );
   }
   ```

8. In `station-ui/src/components/Spend.tsx`, replace the whole `export function Spend` (lines 293-367) with:

   ```tsx
   export function Spend({ data, load, now, route, reload }: PageProps) {
     const [range, setRange] = useState<RangeKind>('30');
     const [from, setFrom] = useState('');
     const [to, setTo] = useState('');
     const [acc, setAcc] = useState('all');
     const [metric, setMetric] = useState<Metric>('usd');
     const [dim, setDim] = useState<Dim>('acc');
     const [names, setNames] = useState<Record<string, string> | null>(null);
     const [said, setSaid] = useState<{ text: string; undo?: [string, string] } | null>(null);
     const [machine, setMachine] = useState<Record<string, Machine | string>>({});
     const r = rangeOf(range, now, from, to), span = r.days[0] + '..' + r.days[r.days.length - 1];
     const { facts, spans } = useMemo(() => factsOf(data), [data]);
     const accounts = useMemo(() => accountsOf(data, names ?? namesOf(data)), [data, names]);
     // 舊網址 #/spend/quota7、#/spend/quota5h 與 ?tab=detail 是明細；at= 捲到那一節（#sp-<at>-h）。
     const old = route.parts[0] === 'quota7' || route.parts[0] === 'quota5h' ? route.parts[0] : null;
     const detail = old !== null || route.query.get('tab') === 'detail', at = old ? 'quota' : route.query.get('at');
     const st = stacksOf({ days: r.days, acc, metric, dim }, facts, spans, accounts), kpi = kpiOf(facts, r, acc);
     const bad = range === 'custom' && from !== '' && to !== '' && from > to;
     // 全機 transcript 的同一段（GET /station/spend，lib/spendrange.js）：每段只問一次，只當註記，不併進合計。
     useEffect(() => {
       if (machine[span] !== undefined) return;
       setMachine((m) => ({ ...m, [span]: '計算中…' }));
       const [a, b] = span.split('..');
       void getJson<Machine>(`/station/spend?from=${a}&to=${b}&top=10`).then((got) => setMachine((m) => ({ ...m, [span]: got.ok ? got.data : `這次讀不到（${got.status ? 'serve 回了 ' + got.status : '連不上 serve'}）` })));
     }, [span]);
     useEffect(() => { if (detail && at && !old) document.getElementById('sp-' + at + '-h')?.scrollIntoView({ block: 'start' }); }, [detail, at, old]);
     // 改名寫機器 profile 的 station.accounts（reset key 與 uuid 前 8 碼）；頁面先換，寫不進去就換回來。
     async function rename(a: Account, raw: string, undo = false) {
       const base = names ?? namesOf(data), clean = raw.trim() === a.fallback ? '' : raw, value = namesValue(base, [a.key, ...a.uuids], clean);
       setNames(parseNames(value));
       const got = await postForm('/profile', { nonce: String(data?.nonce ?? ''), scope: 'machine', key: 'station.accounts', value });
       if (!got.ok) { setNames(base); setSaid({ text: '名稱沒有存成功，頁面仍是舊的名字。' }); return; }
       const shown = clean.replace(/[=;\r\n]/g, ' ').trim() || a.fallback;
       setSaid(undo ? { text: `已改回 ${shown}。` } : { text: `已記住：${shown} 是${a.reset.replace(' 重置', '')}重置的帳號，之後都用這個名字。`, undo: [a.key, a.name] });
       reload();
     }
     const pickRange = (k: RangeKind) => { if (k === 'custom' && !from) { setFrom(r.days[0]); setTo(r.days[r.days.length - 1]); } setRange(k); };
     const undoName = () => { const a = said?.undo && accounts.find((x) => x.key === said.undo![0]); if (a && said?.undo) void rename(a, said.undo[1], true); };
     const dates = range === 'custom' && <div className="sp-dates">
       <div className="sp-field"><label className="sp-ctl-label" htmlFor="sp-from">從</label><input id="sp-from" className="sp-input tabular-nums" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
       <div className="sp-field"><label className="sp-ctl-label" htmlFor="sp-to">到</label><input id="sp-to" className="sp-input tabular-nums" type="date" value={to} aria-invalid={bad || undefined} aria-describedby="sp-date-err" onChange={(e) => setTo(e.target.value)} /></div>
       {bad && <p id="sp-date-err" className="sp-field-err" role="alert">「到」早於「從」：把「到」改成 {md(from)} 或之後。</p>}
     </div>;
     if (!detail) return (
       <BlockState load={load} empty={false} emptyText="" rows={2}>
         <Overview data={data} now={now} rows={quotaRows(data, accounts, now)} acc={acc} facts={facts} r={r} kpi={kpi} filters={<>
           <Seg label="區間" attr="range" action="set-range" items={RANGES} value={range} onPick={pickRange} />
           {dates}
           <div className="sp-ctl"><label className="sp-ctl-label" htmlFor="sp-acc">帳號</label>
             <select id="sp-acc" className="sp-input" data-action="set-account" value={acc} onChange={(e) => setAcc(e.target.value)}>
               <option value="all">全部帳號</option>{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
             </select></div>
         </>} />
       </BlockState>
     );
     return (
       <div data-block="spend" className="sp">
         <section data-block="spend-head" className="sp-head" aria-labelledby="sp-title">
           <div className="sp-title">
             <a className="sp-back" href={hrefOf('spend')}>花費總覽</a>
             <h1 id="sp-title" className="text-2xl font-semibold">花費明細</h1>
             <span className="sp-sub tabular-nums">{md(r.days[0])} — {md(r.days[r.days.length - 1])} · {r.days.length} 天</span>
             <span className="sp-read">資料讀於 <span className="tabular-nums">{readAtLabel(load.readAt)}</span> · 每 3 秒重讀</span>
           </div>
           <div className="sp-ctls">
             <Seg label="區間" attr="range" action="set-range" items={RANGES} value={range} onPick={pickRange} />
             {dates}
             <Seg label="帳號" attr="acc" action="set-account" items={[['all', '全部帳號'], ...accounts.map((a): [string, string] => [a.key, a.name])]} value={acc} onPick={setAcc} />
           </div>
         </section>
         <BlockState load={load} empty={false} emptyText="" rows={2}>
           <Kpis kpi={kpi} range={r.kind} days={r.days.length} note={acc === 'all' ? machine[span] : undefined} />
           <section data-block="spend-chart" className="sp-sec" aria-labelledby="sp-chart-h">
             <div className="sp-sec-head">
               <h2 id="sp-chart-h" className="text-base font-semibold">{TITLE[metric]}</h2>
               <div className="sp-ctls">
                 <Seg<Metric> label="長條高度" attr="metric" items={METRICS} value={metric} onPick={setMetric} />
                 <div className="sp-ctl"><label className="sp-ctl-label" htmlFor="sp-dim">分段</label>
                   <select id="sp-dim" className="sp-input" value={st.dim} onChange={(e) => setDim(e.target.value as Dim)}>
                     {DIMS.map(([k, t]) => { const no = metric === 'time' && !TIME_DIMS.includes(k); return <option key={k} value={k} disabled={no}>{t}{no ? '（時間沒有可分的）' : ''}</option>; })}
                   </select></div>
               </div>
             </div>
             <Legend st={st} metric={metric} accounts={accounts} canRename={Boolean(data?.nonce)} onRename={(a, n) => void rename(a, n)} />
             {said && <p className="sp-said" role="status"><span>{said.text}</span>{said.undo && <Button variant="outline" size="sm" data-action="rename-undo" onClick={undoName}>復原</Button>}</p>}
             <Plot st={st} metric={metric} today={dayOf(now)} />
             <DayTable st={st} metric={metric} />
           </section>
           <Where rows={pick(facts, r.days, acc)} total={kpi.total} data={data} accounts={accounts} acc={acc} focus={old} />
         </BlockState>
       </div>
     );
   }
   ```

9. Run it and watch it pass, then the type check:

   ```
   cd station-ui && npx vitest run src/components/Spend.test.tsx && npx tsc --noEmit
   ```

   Expected: every test in `Spend.test.tsx` passes; `tsc` reports nothing in `Spend.tsx` (it needs K's `Dash.tsx` landed — the index's build order puts P after K).

10. Commit:

    ```
    git add station-ui/src/components/Spend.tsx station-ui/src/components/Spend.test.tsx
    git commit -m "feat(station-ui): spend overview — ask banner, KPI tiles, four tool cards; old page is 看全部"
    ```

## Task 3: `Spend.css` — 總覽的格線、額度表、卡內列與 coarse 44px

**Flows:** F6

**Files:**
- Modify: `station-ui/src/components/Spend.css` — 總覽的 `sp-pane`（`[hidden]` 不顯示）、`sp-dash`、`sp-ask`、`sp-kpis`、`sp-cards`、`sp-qa`、`sp-rows`、`sp-row`、`sp-rest-line`、`sp-back`；coarse 那一行加入 `.sp-row-t a`、`.sp-back`
- Read: `station-ui/src/components/Spend.tsx` — Task 2 用的 class 名
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-spend.html` — `.kpis`、`.ask`、`.card-h` 的尺寸（行 178-202、443-455）
- Test: `station-ui/src/components/Spend.test.tsx`

**Interfaces:**
- Consumes: Task 2 的 class 名 `sp-pane`、`sp-dash`、`sp-ask`、`sp-ask-ctl`、`sp-kpis`、`sp-cards`、`sp-qa`、`sp-qa-id`、`sp-rows`、`sp-row`、`sp-row-t`、`sp-rest-line`、`sp-back`
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/components/Spend.test.tsx`, inside `describe('Spend — styles', …)`, after the `at 412px` test, add:

   ```tsx
     it('the overview is four tiles across and a two-by-two card grid, one column below 1100px', () => {
       expect(rule('.sp-kpis')).toMatch(/grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
       expect(rule('.sp-cards')).toMatch(/grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
       expect(css).toMatch(/@media \(max-width: 1100px\) \{[^\n]*\.sp-cards \{ grid-template-columns: minmax\(0, 1fr\); \}/);
       expect(css).toMatch(/@media \(max-width: 640px\) \{[^\n]*\.sp-kpis \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
     });
     it('a card row and the back link are 44px under a coarse pointer too', () => {
       const coarse = (css.split('@media (pointer: coarse)')[1] ?? '').split('\n')[0];
       for (const sel of ['.sp-row-t a', '.sp-back']) expect(coarse.slice(0, coarse.indexOf('}'))).toContain(sel);
     });
   ```

2. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/Spend.test.tsx
   ```

   Expected: the two new style tests fail (no `.sp-kpis`, `.sp-cards` rules; coarse line lacks `.sp-row-t a`).

3. Write the implementation. In `station-ui/src/components/Spend.css`, insert directly above the `/* buttonVariants carries its own pointer-coarse:h-11; … */` comment (line 91):

   In `station-ui/src/components/Spend.css`, before the coarse-pointer comment:

   ```css
   /* 總覽（mockup-spend.html）：要你做的事一列、四塊 KPI 磚、2×2 工具卡；1440×900 不捲動，卡內最多 5 列。 */
   .sp-dash { gap: 24px; max-inline-size: none; }
   .sp-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; min-inline-size: 0; }
   .sp-ask > :first-child { flex: 1 1 24rem; min-inline-size: 0; }
   .sp-ask-ctl { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px 16px; min-inline-size: 0; }
   .sp-ask-ctl select.sp-input { max-inline-size: 12rem; }
   .sp-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
   .sp-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
   .sp-pane { display: flex; flex-direction: column; min-inline-size: 0; }
   .sp-pane > * { flex: 1 1 auto; }
   .sp-pane[hidden] { display: none; }
   @media (max-width: 1100px) { .sp-cards { grid-template-columns: minmax(0, 1fr); } }
   @media (max-width: 640px) { .sp-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
   .sp-qa { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
   .sp-qa th, .sp-qa td { padding: 8px; border-block-end: 1px solid var(--border); text-align: start; vertical-align: top; font-weight: 400; }
   .sp-qa thead th { color: var(--muted-foreground); font-size: 12px; }
   .sp-qa td b { font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
   .sp-qa td .sp-meta { display: block; }
   .sp-qa-id { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; min-inline-size: 0; font-weight: 600; overflow-wrap: anywhere; }
   .sp-qa-id svg { inline-size: 14px; block-size: 14px; flex-shrink: 0; color: var(--muted-foreground); }
   .sp-qa tr[data-tone="low"] .sp-qa-id svg { color: var(--sp-warn); }
   .sp-qa tr[data-tone="out"] .sp-qa-id svg { color: var(--destructive); }
   .sp-rows { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
   .sp-row { display: grid; grid-template-columns: minmax(0, 1fr) auto 4rem 5.5rem; align-items: center; gap: 4px 12px; min-block-size: 40px; padding-block: 4px; border-block-end: 1px solid var(--border); font-size: 13px; }
   .sp-row:has(.sp-meter) { grid-template-columns: minmax(0, 1fr) minmax(48px, 6rem) 4rem 5.5rem; }
   .sp-row:not(:has(> .sp-meta)):not(:has(.sp-meter)) { grid-template-columns: minmax(0, 1fr) 4rem 5.5rem; }
   .sp-row-t { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .sp-row-t a, .sp-back { display: inline-flex; align-items: center; min-block-size: 24px; text-decoration: underline; text-underline-offset: 4px; }
   .sp-row-t a:active, .sp-back:active { color: var(--sd-muted-ink); }
   .sp-row-t code { font-size: 12px; }
   .sp-rest-line { margin: 0; padding-block-start: 8px; }
   .sp-back { font-size: 13px; color: var(--muted-foreground); }
   ```

4. In `station-ui/src/components/Spend.css`, the coarse-pointer line (line 92) becomes:

   ```css
   @media (pointer: coarse) { .sp-seg button, .sp-input, .sp-more summary, .sp-name a, .sp-links a, .sp-row-t a, .sp-back { min-block-size: 44px; } .sp-icon-btn { inline-size: 44px; block-size: 44px; } }
   ```

5. Run it and watch it pass:

   ```
   cd station-ui && npx vitest run src/components/Spend.test.tsx
   ```

   Expected: every test passes, including `the empty chart and every overlay sit on logical insets only` (no `inset`/`top`/`left`/`right`/`bottom` added).

6. Commit:

   ```
   git add station-ui/src/components/Spend.css station-ui/src/components/Spend.test.tsx
   git commit -m "style(station-ui): spend overview grid, quota table and card rows"
   ```

## Coverage

| promise | task |
|---|---|
| F6 \| guest \| 看錢與額度 \| 花費 (1) \| 花費 \| 花費 \| 每日花費圖 \| 頁頂 KPI 與額度表顯示 | Task 2（總覽的 `spend-kpi` 與 `spend-quota`，測試 `opens on 要你做的事, four KPI tiles …`）；每日花費圖留在明細 `?tab=detail`（`spend-chart`），總覽的花費磚帶它的走勢線；Task 3 給版面 |
| 花費 \| 錢花在哪（種類、agent 類型、最貴任務）、各帳號額度與用完預估 | Task 2（`spend-kinds`、`spend-types`、`spend-top`、`spend-quota`），Task 1（`quotaRows` 的 5h 用完預估） |
| When 月底看錢，guest wants to 看花在哪、各帳號額度剩多少，so that 決定換帳號或收手。 | Task 1 `askOf`（可以換到哪個帳號）、Task 2 要你做的事 |
| 花費 \| 帳號 \| 2 \| 4、額度 100%+ \| 1 / 4 | Task 1（`tone: 'out'` 收 5h 100%+，測試帳號 104%）；Task 2 額度表最多 5 列 |
| 要你做的事 one look on every page: the bordered banner with icon (as session/docs/settings draw it); sessions, spend, projects follow it. Filters and extra buttons sit beside it, not instead of it. | Task 2（`AskBanner` 與 `spend-filter` 並排於 `spend-head`） |
| mockup-spend.html：`spend-head`／`spend-todo`／`spend-filter`／`spend-kpi`（5h · 7d · 這段期間花了 · 今天）／`spend-quota`／`spend-top`／`spend-types`／`spend-kinds` | Task 2；Task 3 |
| 每頁開頭一條「要你做的事」：這頁有待處理的事就列出（關卡、可清的 session、到期 TODO、超額帳號），沒有就說「沒有要你處理的」。 | Task 1 `askOf`（超額帳號）、Task 2 `AskBanner`（花費頁這一頁） |
| 一頁一個最大區塊；其餘收成次要欄或摺疊。 | Task 2（花費頁：總覽一組 KPI＋卡，圖表收進看全部） |
| 一套元件：卡片、表格、篩選 chip、KPI 列共用同一組 class，與 shadcn token | Task 2 用 K 的 `KpiTile`／`ToolCard`／`AskBanner`；共用 class 本身在 K |
| Dashboard 版型（使用者選「KPI 磚＋小工具格」，kind: dashboard）：每頁上方一列等寬 KPI 磚（數字＋走勢線），下方等大工具卡格 | Task 2（四塊磚帶走勢線、四張卡最多 4 列、其餘一行）；Task 3（4 欄磚、2×2 卡） |
| 少捲動（使用者要求）：桌機 1440×900、typical 資料下整頁不捲動（document 高 ≤ 視窗高） | Task 3（並排格線）；實際高度由 verify 截圖量，jsdom 量不到 |
| 手機用分頁切換區塊（design §1；mockup-spend.html `?frame=phone`） | Task 2（`SegTabs` `spend-tabs` 切四張卡，測試 `at 412px the cards are tabs …`）；Task 3（`.sp-pane[hidden]`） |
| 1. 有沒有事卡在我身上？／3. 任務進度怎樣？ | 他組（L now） |
