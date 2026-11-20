---
status: current
---

# I explore-spend — notes for the index

這份計畫用到的跨組形狀，以及一個組放不進來的事。第 1–3 項 index 已經對齊（記下來備查），第 4–7 項仍待其他組或 plan 站決定。

1. **（已對齊）`SpendTab` 需要 `page: PageProps`。** index「回顧子分頁」列已寫 `SpendTab(p: { data: ReviewData, range, page: PageProps })`，H 傳 `page={p}`。`SpendTab` 讀 `page.route.query.get('view')`（`comp`｜`day`｜`use`，預設 `comp`）當起始檢視。`Explore(p: { data: ReviewData; range: Range })` 不變。

2. **（已對齊）I 依 D。** index 的 depends 已是 B, C, D：`Spend.tsx`、`Explore.tsx` 用 D 的 `hrefOf('work', id, 'chat' | 'dispatch')` 與 `Route`（`d-shell.md:214`）。

3. **（已對齊）`station-ui/src/lib/review.ts` 的匯出。** index 列寫 `fetchReview(): Promise<Got<ReviewData>>`、`inRange(tasks, range)`、型別 `Range`；計畫照這些名字：`fetchReview(fetchImpl?: typeof fetch): Promise<Got<ReviewData>>`（不帶參數呼叫即 index 的形狀）、`inRange(tasks: ReviewTask[], range: Range): ReviewTask[]`、`type Range = { from: number; to: number; versions?: [string, string] }`（原本叫 `ReviewRange`，已改名）。H 另可用的：`ReviewStage`、`ReviewMetric`、`Split`、`Group`、`Part`、`RouteCost`、`CmpRow`、`cmpVersion`、`prevRange`、`valueOf`、`splittable`、`aggregate`、`groupBy`、`compareTasks`、`routeCost`、`partsOf`、`taskKey`、`SPLITS`、`NONE`（形狀見計畫 Task 1 Interfaces）。注意 `lib/spend.ts:11` 也有一個不同形狀的 `Range`，H 不要從兩處都 import。

4. **`Spend.css` 的去處。** `Spend.tsx` import `./Spend.css`，它只進延後的 `review.js`。index「延後載入的 bundle」列已允許另出 `review.css`（純 CSS，不經 Tailwind 外掛）由 `loadLazy` 插 `<link>`；`Spend.css` 沒有 `@apply`，符合。若 D2 的設定沒有把 `Spend.css` 輸出進 `review.css`，請 D2／H 處理；本組不改 `vite.config.ts`。`Explore.tsx` 只用 Tailwind utility class，不受影響。

5. **`Spend` 頁匯出刪除。** Task 3 刪掉 `export function Spend`；今天 `App.tsx:18,35` 靜態 import 它。D 的新 `App.tsx` 必須已經不引用（舊 `#/spend` 走 D 的舊 hash 對照到 回顧 › 花費）。Task 3 開工先查，還有引用就停下。

6. **資料缺口。** `ReviewTask` 沒有 model 與每次派工：探索的「模型」拆分顯示「未收集」；花費組成第三層只列主 session 與各 agent 類型，每次派工連到 工作 › 派工 分頁。若 B 想讓第三層畫最貴的 N 次派工，`ReviewTask.stages[]` 要加 `dispatches`（A 的 `spend[stage].subagents.dispatches` 形狀），這份計畫目前不讀它。

7. **探索的預設報表**用 `metrics[].key` 的 `usd` 與 `ms`（「版本對花費」「哪種 agent 最貴」「各類別耗時」）；B 的 `metrics` 不含其中一個時，載入那份報表會退回第一個指標，不會壞。
