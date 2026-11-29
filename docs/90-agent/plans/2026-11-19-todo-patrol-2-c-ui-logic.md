---
status: design-intent
---

# TODO 全表盤點（第二輪）— C 組：Sessions 時長、TODO 卡中文、Mobile 重判 Implementation Plan

**Goal:** Sessions 頁停了沒收的卡與頂端 KPI 在 render 裡也顯示時長、TODO 卡片不再寫 Blocked，並在 B 組的手機 CSS 落地後對 /m 做一次獨立的 render 重判。
**Architecture:** station-109 的原因在 plan 時已讀出來：`k.oldest` 不是 null，是負數。render 把 `Date` 凍在 `Date.UTC(2026, 0, 1, 12)`（`lib/stable.js:6`，`scripts/render.js:547` 注入），`App.tsx:95` 的 `now = state.readAt ?? Date.now()` 因此是 2026-01-01，而 live station 的 session `updated` 是 2026-11，`now - lastOf(stale[0])`（`sessions.ts:159`）與 `now - r.updated`（`List.tsx:246`）都小於 0，`since()`（`sessions.ts:210`）對負數回 null，畫成「—」。Task 1 先用測試重現這一點，再加 `clockOf(all, now)`：時鐘落在資料最新動靜之前時，Sessions 頁用那個動靜當「現在」，KPI、要你做的事、清單與停了沒收卡（經 `now` prop）一起用它。Task 2 把 TodoPanel 的 `SNAME` 與 `todoTone` 改成與專案頁 chip 相同的「卡住」字樣。Task 3 等 B 組落地後重建 bundle，派一個 `fankeel-render-reviewer` 對 /m 與 Sessions 頁重判並把判決寫進紀錄。
**Tech Stack:** station-ui：React 19.3.1、TypeScript 7.0.2、Vite 8.3.8、Vitest 5.1.0、@testing-library/react 16.3.3、jsdom 31.0.0（`station-ui/package.json`，版本固定、只有 devDependencies）。
**Spec:** [../records/task-20261119T011018/survey.md](../records/task-20261119T011018/survey.md)
**Planned at:** 7242569bf

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`、沒有 `AGENTS.md`；慣例在 `CONTRIBUTING.md:8-29`。`.fankeel/map.md` 把 plan 歸 `docs/90-agent/plans`，TODO 條目歸 `docs/90-agent/todo/`（一條一檔，由 `scripts/todo.js` 寫，不手改）。
- 不加依賴：`station-ui/package.json` 只有固定版本的 `devDependencies`。
- station-ui 的測試是 Vitest：implementer 只跑自己的檔，`npm --prefix station-ui test -- src/lib/sessions.test.ts` 這種形式；型別檢查 `npm --prefix station-ui run check`（`tsc --noEmit`）。整套由 parent 在 commit 一組前跑。
- `npm --prefix station-ui run build` 寫 `assets/station-v2/{index.html,app.js,app.css}`（`station-ui/package.json:5`），這三個檔是 commit 進 repo 的；render 拍的 /m 與 `#/sessions` 都由它供出（`.fankeel/render.json:6`、`:23-32`），改了 station-ui 卻沒重建，render 拍到的是舊頁。
- station-ui 原始碼 2 格空白縮排、單引號、分號；檔頭與註解寫繁體中文（照 `Sessions.tsx:1-3`、`sessions.ts:1-3`）。
- 專案頁 chip 的既定中文（`Projects.tsx:151`，B 組的檔，本組不讀它的現行版本）：有天數是 `'卡住 ' + N + ' 天'`，零天是 `'今天起卡住'`；`Projects.test.tsx:63-75` 斷言專案頁整頁不含 `Blocked`。TodoPanel 的新字要與它一致。
- `lib/stable.js:6` 的 `FROZEN = Date.UTC(2026, 0, 1, 12)` 與 `scripts/render.js:547` 的注入不在本組，不改。
- commit 標題 `type: what changed, under 60 characters`；升版不在本組，照 index 在 main 合併後做。
- render 要 Chrome 完整路徑：`FANKEEL_BROWSER` 設成 chrome.exe 的完整路徑。

## Risks

- 使用者自己的瀏覽器（時鐘正常）裡停了沒收卡也是「—」，那原因就不是凍住的時鐘 — Task 1 — 第 1 步先對 live station 算一次 `Date.now() - updated`；全部是正數而真頁面仍是「—」，停下回報，不做 `clockOf`。
- `clockOf` 把「現在」墊到最新動靜，清單的「N 分前」與 7 天區間也跟著換基準 — Task 1 — 只在時鐘落後資料時才換（`Math.max`），時鐘正常時值不變；既有 `Sessions.test.tsx` 全部要照舊通過。
- 改 `SNAME.blocked` 會一併改到 `Project.tsx:73` 的 TODO 分頁標籤（不在本組，但只讀 `SNAME`）— Task 2 — 跑 `npm --prefix station-ui test -- src/components/Project.test.tsx` 確認沒有斷言 `Blocked`；`Project.tsx:2`、`:64` 自己的 `Blocked` 字樣由 Task 2 一併改掉。
- B 組還沒落地就拍 /m，重判拍到的是舊 CSS — Task 3 — 第 1 步先確認 `Mobile.css` 的 `.m-seg` 已不是 `gap: 4px`，不是就停。
- 重判回來的 fix 項落在 `Mobile.css`（B 組）或 `Mobile.tsx`（沒有組 own）— Task 3 — 本組不改那兩個檔；逐條寫進紀錄，交給持有 build 的 session 決定開 TODO 或駁回。

## Task 1: 停了沒收卡與「最久停了」在時鐘落後資料時也顯示時長

**Files:**
- Modify: `station-ui/src/lib/sessions.ts` — 新增 `clockOf`
- Modify: `station-ui/src/components/Sessions.tsx` — `Sessions()` 開頭改用 `clockOf` 算出的 `now`，並傳給 `useStale`
- Read: `station-ui/src/components/List.tsx` — `useStale`（:218）用 `p.now`、`StaleCard`（:228-246）用 `now` prop 算 `since(now - r.updated)`
- Read: `lib/stable.js` — :6 的 `FROZEN`
- Read: `station-ui/src/App.tsx` — :95 `now = state.readAt ?? Date.now()`
- Test: `station-ui/src/lib/sessions.test.ts`
- Test: `station-ui/src/components/Sessions.test.tsx`

**Interfaces:**
- Consumes: `lastOf(s: Sess): number`、`kpisOf(all: Sess[], series: Series | null, now: number): Kpis`、`since: (ms: number) => string | null`（都在 `sessions.ts`）；`useStale(p: PageProps)`、`StaleCard({ s, now })`（`List.tsx`）
- Produces: `clockOf(all: Sess[], now: number): number` — `now` 與每個 session `lastOf` 的最大值

**Flows:** none — survey 沒有 flow 表

**Dispatch:** implementer, sonnet — 原因與程式碼都在 plan 裡；第 1 步的檢查有寫明停下的條件。

1. 先確認原因，不改任何檔。live station 開著時（`node scripts/station.js serve --detach`），算每個停了沒收的 session 離現在多久：

   ```sh
   node -e "fetch('http://127.0.0.1:28888/station/station-data.js').then(r=>r.text()).then(t=>{const d=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));const now=Date.now();for(const s of d.sessions.filter(s=>s.state==='stale'))console.log(s.id.slice(0,8),s.updated,Math.round((now-Date.parse(s.updated))/36e5)+'h')})"
   grep -n "FROZEN" lib/stable.js
   ```

   預期：每列的小時數是正數（約 24h 以上），`lib/stable.js:6` 是 `Date.UTC(2026, 0, 1, 12)`。也就是真時鐘下時長算得出來，只有 render 的凍結時鐘（2026-01-01）讓 `now - updated < 0`。若有一列是負數或 `NaN`，停下回報那一列，不往下做。用 `node F:/ymlab/fankeel-dist/scripts/context.js add "station-109：k.oldest 不是 null，是 render 凍住 Date 於 2026-01-01 讓 now - updated 為負，since 回 null" --at lib/stable.js:6 --session <id>` 記下。

2. 寫重現與修正的測試。在 `station-ui/src/lib/sessions.test.ts` 的 import 行（:4）加上 `clockOf`：

   ```ts
   import { FRESH, NEED_WORD, clockOf, compareOf, itemsOf, kpisOf, needOf, pageOf, pagesShown, quotaParts, routesOf, since, staleOf, tokensOf, view } from './sessions';
   ```

   在 `station-ui/src/lib/sessions.test.ts` 的 `describe('sessions page parts', ...)` 裡、`kpisOf counts the last 7 days` 那個 `it` 之後加：

   ```ts
   it('a clock behind the data makes the stale age negative and since null; clockOf lifts it to the newest move', () => {
     const FROZEN = Date.UTC(2026, 0, 1, 12);
     const all = [mk(0, { updated: NOW }), mk(1, { state: 'stale' })];
     expect(kpisOf(all, null, FROZEN).oldest).toBeLessThan(0);
     expect(since(kpisOf(all, null, FROZEN).oldest as number)).toBeNull();
     expect(clockOf(all, FROZEN)).toBe(NOW);
     expect(since(kpisOf(all, null, clockOf(all, FROZEN)).oldest as number)).toBe('1 天');
   });
   it('clockOf leaves a clock ahead of the data alone, and a list with no usable time too', () => {
     const FROZEN = Date.UTC(2026, 0, 1, 12);
     expect(clockOf([mk(0, { updated: NOW })], NOW + DAY)).toBe(NOW + DAY);
     expect(clockOf([], FROZEN)).toBe(FROZEN);
     expect(clockOf([mk(2, { updated: null, started: 'x' })], FROZEN)).toBe(FROZEN);
   });
   ```

   在 `station-ui/src/components/Sessions.test.tsx` 的 `describe('Sessions', ...)` 裡、第一個 `it` 之後加：

   ```tsx
   it('a clock behind the data (render freezes Date at 2026-01-01) still says how long the stale ones stopped', () => {
     const FROZEN = Date.UTC(2026, 0, 1, 12);
     const { container } = draw(TWELVE, { now: FROZEN, load: { ...OK, readAt: FROZEN } });
     expect(block(container, 'ss-kpi')?.textContent).toContain('最久停了 1 天');
     expect(block(container, 'ss-need')?.textContent).toContain('最久的停了 1 天');
     expect([...container.querySelectorAll('[data-block="ss-stale"] .ss-row-v')].map((v) => v.textContent)).toEqual(['停了 1 天', '停了 1 天']);
     expect(container.textContent).not.toContain('停了 —');
   });
   ```

   （`TWELVE` 的兩個 stale 是 `NOW - 30H`、`NOW - 31H`，最新動靜是 `mk(0)` 的 `NOW`，所以兩列都是「1 天」。）

3. 跑測試，看它失敗：

   ```sh
   npm --prefix station-ui test -- src/lib/sessions.test.ts src/components/Sessions.test.tsx
   ```

   預期：`clockOf` 不存在（import 失敗）；Sessions 那條斷言拿到「最久停了 —」。

4. 實作。在 `station-ui/src/lib/sessions.ts` 的 `kpisOf` 上方（`const cents = ...` 之後）加：

   ```ts
   /** 頁面用的「現在」：時鐘落在資料最新的動靜之前（render 把 Date 凍在 2026-01-01，lib/stable.js:6；或裝置時鐘慢），
    *  就墊到那個動靜，停了多久才不會是負數、畫成「—」。時鐘正常時原樣回傳。 */
   export function clockOf(all: Sess[], now: number): number {
     return all.reduce((t, s) => Math.max(t, lastOf(s)), now);
   }
   ```

   在 `station-ui/src/components/Sessions.tsx:12` 的 import 加上 `clockOf`：

   ```tsx
   import { DAYS, FRESH, NEED_WORD, PER, PLABEL, QUOTA_TITLE, ROUTE, SORTS, clockOf, compareOf, costOf, int, itemsOf, kpisOf, lastOf, midSplit, money, needOf, pageOf, pagesShown, placeOf, quotaParts, routesOf, since, startOf, view, when } from '@/lib/sessions';
   ```

   在 `station-ui/src/components/Sessions.tsx:293-296`，把

   ```tsx
   export function Sessions(props: PageProps) {
     const { data, load, now, route } = props;
     const st = useStale(props);
     const raw = useMemo(() => (data?.sessions ?? []) as unknown as Sess[], [data]);
   ```

   在 `station-ui/src/components/Sessions.tsx` 換成：

   ```tsx
   export function Sessions(props: PageProps) {
     const { data, load, route } = props;
     const raw = useMemo(() => (data?.sessions ?? []) as unknown as Sess[], [data]);
     // 時鐘落後資料（render 凍住 Date）時用最新動靜當現在；KPI、要你做的事、清單與停了沒收卡（StaleCard 的 now）同一個基準。
     const now = clockOf(raw, props.now);
     const st = useStale({ ...props, now });
   ```

   :298 起的 `const all = useMemo(...)`、:314-316 的 `view`/`kpisOf`/`routesOf`、:349 的 `ListCard now={now}`、:353 的 `<StaleCard s={st} now={now} />` 都不用改，它們讀的已是新的 `now`。

5. 跑測試與型別檢查，看它通過：

   ```sh
   npm --prefix station-ui test -- src/lib/sessions.test.ts src/components/Sessions.test.tsx src/components/List.test.tsx
   npm --prefix station-ui run check
   ```

6. Commit：`fix: sessions page ages stale cards against the newest move`。

## Task 2: TODO 卡片改寫「卡住」，與專案頁 chip 一致

**Files:**
- Modify: `station-ui/src/components/TodoPanel.tsx` — `SNAME.blocked`、`todoTone` 的卡住字樣、:37 與 :54 的註解
- Modify: `station-ui/src/components/Project.tsx` — :2 的註解與 :64 的空清單說明把 Blocked 改成卡住；:7、:73 讀 `SNAME` 畫分頁標籤（不改）
- Test: `station-ui/src/components/TodoPanel.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: `SNAME.blocked === '卡住'`；`todoTone(x, now).text` 對 `state: 'blocked'` 是 `'卡住 N 天'`（N ≥ 1）、`'今天起卡住'`（今天記下或 stamp 在未來）、`'卡住'`（沒有 stamp）

**Flows:** none — survey 沒有 flow 表

**Dispatch:** implementer, sonnet — 字串替換加測試，程式碼都在 plan 裡。

1. 改測試。在 `station-ui/src/components/TodoPanel.test.tsx:1-4` 的 import 之後加：

   ```tsx
   import { readFileSync } from 'node:fs';
   import { resolve } from 'node:path';

   // vitest 讀不到原始碼字串，直接從磁碟讀：TodoPanel 的字、註解都不該再有英文 Blocked。
   const src = readFileSync(resolve(__dirname, 'TodoPanel.tsx'), 'utf8');
   ```

   在 `station-ui/src/components/TodoPanel.test.tsx:122-135`，把兩個 `todoTone` 的 `it` 換成：

   ```tsx
   it('todoTone says the due day, the stuck age in Chinese, and marks 待決定', () => {
     expect(todoTone(e('a', 'blocked', { due: true, dueAt: new Date(2026, 10, 15).getTime() }), NOW)).toEqual({ tone: 'stop', text: '11-15 到期' });
     expect(todoTone(e('b', 'blocked', { stamp: '2026-11-12' }), NOW)).toEqual({ tone: '', text: '卡住 5 天' });
     expect(todoTone(e('c', 'blocked', { stamp: '2026-11-17' }), NOW)).toEqual({ tone: '', text: '今天起卡住' });
     expect(todoTone(e('d', 'decision'), NOW)).toEqual({ tone: 'wait', text: '待決定' });
     expect(todoTone(e('r', 'ready'), NOW)).toEqual({ tone: '', text: 'Ready' });
     expect([ageOf(undefined, NOW), ageOf('2026-10-01', NOW)]).toEqual([null, 47]);
   });
   it('todoTone near misses: one day stuck, stuck with no stamp, due with no date, and a due 待決定 is stop', () => {
     expect(todoTone(e('b1', 'blocked', { stamp: '2026-11-16' }), NOW)).toEqual({ tone: '', text: '卡住 1 天' });
     expect(todoTone(e('b0', 'blocked'), NOW)).toEqual({ tone: '', text: '卡住' });
     expect(todoTone(e('bf', 'blocked', { stamp: '2026-11-20' }), NOW)).toEqual({ tone: '', text: '今天起卡住' });
     expect(todoTone(e('nd', 'blocked', { stamp: '2026-11-12', due: true, dueAt: null }), NOW)).toEqual({ tone: '', text: '卡住 5 天' });
     expect(todoTone(e('dd', 'decision', { due: true, dueAt: new Date(2026, 10, 15).getTime() }), NOW)).toEqual({ tone: 'stop', text: '11-15 到期' });
   });
   it('the panel names a stuck entry 卡住 and the source has no English Blocked left', () => {
     const { container } = draw({ entry: { ...ENTRY, state: 'blocked' } });
     expect(container.querySelector('.pp-state')?.textContent).toBe('卡住');
     expect(container.textContent).not.toContain('Blocked');
     expect(src).not.toContain('Blocked');
   });
   ```

   在 `station-ui/src/components/TodoPanel.test.tsx` 檔尾加（Project.tsx 的字也不該再有英文 Blocked）：

   ```tsx
   it('Project.tsx has no English Blocked left', () => {
     expect(readFileSync(resolve(__dirname, 'Project.tsx'), 'utf8')).not.toContain('Blocked');
   });
   ```

2. 跑測試，看它失敗：

   ```sh
   npm --prefix station-ui test -- src/components/TodoPanel.test.tsx
   ```

   預期：拿到 `'Blocked 5 天'`、`'Blocked'`，`.pp-state` 是 `Blocked`，`src` 含 `Blocked`。

3. 實作。在 `station-ui/src/components/TodoPanel.tsx:15`，把 `SNAME` 換成：

   ```tsx
   export const SNAME: Record<string, string> = { ready: 'Ready', decision: '待決定', blocked: '卡住', watch: 'Watch' };
   ```

   在 `station-ui/src/components/TodoPanel.tsx:37`，註解換成：

   ```tsx
   /** 卡住的條目到期的日子；到了就加粗並帶時鐘。 */
   ```

   在 `station-ui/src/components/TodoPanel.tsx:54`，註解換成：

   ```tsx
   /** 卡裡與清單裡的順序：到期（先到期的在上）→ 卡住（記下最早的在上）→ 待決定 → Ready → Watch。 */
   ```

   在 `station-ui/src/components/TodoPanel.tsx:65-68`，`blocked` 分支換成（字樣同專案頁 chip：`卡住 N 天`、`今天起卡住`）：

   ```tsx
     if (x.state === 'blocked') {
       const a = ageOf(x.stamp, now);
       return { tone: '', text: a === null ? '卡住' : a ? '卡住 ' + a + ' 天' : '今天起卡住' };
     }
   ```

   在 `station-ui/src/components/Project.tsx:2`，把註解裡的 `Blocked` 換成 `卡住`：

   ```tsx
   // #/projects/<pkey>/todo 分頁列出 Ready、待決定、卡住、Watch；#/projects/<pkey>/todo/<id> 時 TodoPanel 取代清單。
   ```

   在 `station-ui/src/components/Project.tsx:64`，把空清單說明換成：

   ```tsx
           <p className="pj-empty">這個專案沒有 TODO 條目。在專案裡用 node scripts/todo.js new 記第一條，這裡就會分 Ready、待決定、卡住、Watch 列出。</p>
   ```

4. 跑測試，看它通過；`Project.tsx` 讀 `SNAME`，它的測試也跑：

   ```sh
   npm --prefix station-ui test -- src/components/TodoPanel.test.tsx src/components/Project.test.tsx src/components/Projects.test.tsx
   npm --prefix station-ui run check
   ```

5. Commit：`fix: todo panel says 卡住 instead of Blocked`。

## Task 3: B 組落地後重建 bundle，派 render reviewer 獨立重判 /m 與 Sessions 頁

**Files:**
- Modify: `assets/station-v2/app.js` — `npm --prefix station-ui run build` 重建，收進 B 組與本組 Task 1、2 的改動
- Modify: `assets/station-v2/app.css` — 同上
- Modify: `.fankeel/build/task-20261119T011018/render-mobile.txt` — 重判的判決與每項的處理
- Read: `station-ui/src/components/Mobile.css` — 確認 B 組的 `.m-seg` gap 與選項 input 尺寸已改（`## 共用介面`「手機頁 CSS 改動已落地」）
- Read: `.fankeel/build/task-20261118T051205/render-mobile-r1.txt` — 第二輪原判 fix/polish 的四項
- Read: `.fankeel/build/task-20261118T051205/render-mobile.txt` — brain 自裁 ship 的那一份
- Read: `.fankeel/render.json` — /m 的格子（:23-32）與 `sessions`（:6）
- Read: `agents/fankeel-render-reviewer.md` — 它要的 brief 與回傳
- Read: `tests/fixtures/mobile-station.js` — 第 3 步起 origin 用的 fixture（不改）

重判找到的新問題不在本 task 改程式：每項由主 session 派 `fankeel:fankeel-todo-writer` 開一條 TODO，本 task 只把 id 寫進 `render-mobile.txt`。

**Interfaces:**
- Consumes: 手機頁 CSS 改動已落地 — `station-ui/src/components/Mobile.css` 的 `.m-seg` gap 與選項 input 尺寸改完並 commit（B 組）；Task 1 的 `clockOf`、Task 2 的 `SNAME`／`todoTone` 已 commit
- Produces: `.fankeel/build/task-20261119T011018/render-mobile.txt`，第 1 行 `disposition: <recapture|fix|ship>`、第 2 行 `quality: <…>`，之後每項一行 `<項> — fixed <sha> | rejected: <理由> | todo <id>`

**Flows:** none — survey 沒有 flow 表

**Dispatch:** in-session — 這一步是派一個 `fankeel-render-reviewer` 並照它的回傳寫紀錄；只有持有 build 的 session 能派 agent，implementer 不能再派。

1. 確認 B 組已落地，否則停下：

   ```sh
   git log --oneline 7242569bf..HEAD -- station-ui/src/components/Mobile.css
   grep -n "^\.m-seg {" station-ui/src/components/Mobile.css
   ```

   預期：第一行至少一個 B 組的 commit；`.m-seg` 那行不再是 `gap: 4px`。任一不符就停下，等 B。

2. 重建 bundle 並確認只動了兩個產出檔：

   ```sh
   npm --prefix station-ui run build
   git status --short assets/station-v2
   ```

   預期：`M assets/station-v2/app.js`、`M assets/station-v2/app.css`（`index.html` 引用固定檔名，不變）。Commit：`chore: rebuild station-v2 bundle for the mobile re-review`。

3. 起 render 要的 origin，再 preflight：

   ```sh
   node scripts/station.js serve --detach
   node tests/fixtures/mobile-station.js
   node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local
   node scripts/render.js preflight .fankeel/render.json --wait 20
   ```

   預期：28888、28889、28891 三行 `up:`。（兩個 fixture 用 `run_in_background` 起。）

4. 派一個 `fankeel-render-reviewer`（不寫 model，它的檔固定 sonnet），在派出的回應裡說出：一個，`fankeel-render-reviewer`。brief：

   ```text
   重判 /m（task-20261118T051205 第二輪原判 fix/polish、ship 是 brain 自裁），並確認 Sessions 頁停了沒收的時長。
   ask：獨立判 /m 是否可 ship；逐條回 .fankeel/build/task-20261118T051205/render-mobile-r1.txt 的四項現在是否還在。
   mockup：沒有核准的 /m mockup，請在第一行說明；以 r1 四項與 a11y、layout、stress 的 findings 為準。
   design.md：沒有（這是 TODO 盤點，不是設計任務），請在第一行說明。
   render.json：.fankeel/render.json；只看 m-home、m-attach、m-offline、m-rc、m-ask、m-ask-sheet、m-undo、m-away、m-away-long、m-ask-empty 與 sessions 這幾列，其餘略過。
   --config 加 --layout 與 --a11y，再加 --stress 跑一次。
   sessions：data-block="ss-kpi" 的「停了沒收」格與 data-block="ss-stale" 的每列，要是時長（N 分、N 小時、N 天），不是「—」。
   回傳：第一行 disposition、第二行 quality，之後每個 fix 一行，寫明 data-block 或 selector、檔案與行號。
   ```

5. 寫紀錄。在 `.fankeel/build/task-20261119T011018/render-mobile.txt`，照 reviewer 的回傳原樣放前兩行，之後每項一行說怎麼處理：

   ```text
   disposition: <reviewer 的值>
   quality: <reviewer 的值>
   reviewer: fankeel-render-reviewer, task-20261119T011018, after <B 組落地的 sha> and <step 2 的 sha>
   r1-1 Mobile.css:79 .m-row-2 overflow-wrap — <fixed 已在 Mobile.css:83 | still open: ...>
   r1-2 Mobile.tsx:255-261 paired but no quota — <fixed 已在 Mobile.tsx:247-248 | still open: ...>
   r1-3 scroll-padding-block on the scroller — <fixed 已在 Mobile.css:6 | still open: ...>
   r1-4 a11y focus-visible, input.sr-only, 4px tab spacing — <fixed by B <sha> | rejected: <理由> | todo <id>>
   sessions ss-kpi / ss-stale — <shows <時長> | still —>
   <reviewer 新提的每一項> — <fixed <sha> | rejected: <理由> | todo <id>>
   ```

   本組 owns 裡的檔（`Sessions.tsx`、`sessions.ts`、`TodoPanel.tsx` 與其測試）有 fix 就在這裡修、重跑第 2-4 步；落在 `Mobile.css`（B 組）或 `Mobile.tsx`（沒有組 own）的 fix 不改，寫成 `todo <id>`（`node scripts/todo.js new` 開條目）或 `rejected: <理由>`，交給持有 build 的 session 在 gate 上說。sessions 那行若仍是「—」，Task 1 沒修到，回 Task 1 第 1 步。

6. Commit：`docs: mobile render re-review after the CSS fixes`（`.fankeel/build/` 若被 `.gitignore` 擋，就只留在磁碟，紀錄路徑寫進 build 報告）。

## Coverage

| promise | task |
|---|---|
| station-109 停了沒收卡｜時長顯示 — — `Sessions.tsx:326` 仍是 `since(k.oldest ?? NaN) ?? '—'`，原因未查 — do now | Task 1 |
| unknown: station-109 時長顯示 — 的原因（k.oldest 是 null，還是 since 回 null）要 build 去查 | Task 1（第 1 步；plan 已讀出是 since 對負數回 null） |
| station-ui-6 TODO 卡片｜Blocked 英文殘留 — `TodoPanel.tsx:15` 與 `:67` 仍寫 Blocked — do now | Task 2 |
| render-8 Mobile 審查｜等重判 — `render-mobile-r1.txt:1` 原判 fix/polish，`render-mobile.txt:1` 的 ship 是 brain 自己裁的 — do now | Task 3 |
