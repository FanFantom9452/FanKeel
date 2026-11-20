# D shell — notes for the plan-stage session

D2 已切出（`2026-11-19-station-redesign-d2-lazy.md`）；本組 fence 行數仍在 800 以內（加了 model 測試的 4 行，route.test.ts 壓掉 4 行），lint 只剩別組的 promise。下面是本組改不到、需要指派或寫進 `## 共用介面` 的。

## 1. 本組不擁有但會被這次改動弄紅的檔

- 已解決：`tests/station-v2-model.test.js` 已進 D 的 owns；D Task 1 step 1 把 `:158-161` 改成 `['#/', '#/work', '#/files', '#/review', '#/prefs']`、改測試名稱，step 2／step 4 用 `node --test` 跑。
- `station-ui/src/components/Spend.test.tsx:37,117,251,291,325,335` 的 `Route` 字面值（I 組，已告知）：新形狀是 `{ page: 'review', tab: 'spend', legacy: null, parts, query }`。

## 2. 介面細節，請一併寫進 `## 共用介面`

- `Route` 比 index 的形狀多兩個欄位：`legacy: LegacyKey | null`（還沒換掉的舊頁；回顧除週報、文件健康外沒有舊頁，是 `null`）與 `parts: string[]`（舊頁讀的分段）。新頁元件只讀 `page`／`id`／`tab`／`query`。
- 回顧路由：`#/review/<tab>`，`tab` 為 `overview|dashboard|explore|spend|weekly|health`；舊 `#/spend[/quota7]` → `{ page: 'review', tab: 'spend', legacy: null }`；`#/weekly/<until>`、`#/docs?tab=weekly&until=…` → `{ page: 'review', tab: 'weekly', legacy: 'docs' }`，`until` 在 query；`#/docs?health=1` → `tab: 'health'`。
- 舊 `#/docs` → `{ page: 'files', legacy: 'docs' }`，query 補 `mode=doc`（已有 `mode` 就不動）。
- `hrefOf` 有兩個多載：`hrefOf(page: PageKey, id?, tab?)`，以及舊鍵的 `hrefOf(page: LegacyKey, ...parts)`（照舊寫舊網址）。`LegacyKey` 保留 `'spend'`，因為 `Now.tsx:241`、`Sessions.tsx:254` 還寫 `hrefOf('spend')`。
- 目前專案放在網址 `?project=<pkey>`（頂列切換用 `withQuery` 寫；四個分頁的連結都帶著它）。F1/G 要讀目前專案，就讀 `route.query.get('project')`。
- TODO 左欄的網址是 `#/work?left=todo&project=<pkey>&todo=<id>`（舊 `#/projects/…` 轉到這裡）。
- `Shell` 的 props 是 `{ waiting, load, current?, projects, project, onProject, onWaiting, onPalette, children }`；外觀切換搬到偏好頁頂的 `PrefsNav`。`## 共用介面` 的 `Shell` 外框那列沒寫檔案路徑，K、L 的 lint 會報 `Shell.tsx from group D is not in 共用介面`。
- `App.tsx` 不再 import `@/components/Spend`；`ReviewPage` 載不到 `review.js` 時畫「尚未完成」條與錯誤訊息（`error.message`），沒有舊頁可退。
