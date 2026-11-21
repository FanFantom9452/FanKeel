---
status: design-intent
task: task-20261121T100802
---

# TODO 全表盤點（第三輪）— Index

**Spec:** [survey.md](../records/task-20261121T100802/survey.md)
**Planned at:** b1ff86220

這次的 spec 是盤點報告：每條標 `do now` 的條目就是一個 promise，它的 TODO 檔（`docs/90-agent/todo/<id>.md`）裡的「完成條件：」就是驗收標準。survey 關卡的答覆記在 `../records/task-20261121T100802/survey-answer.md`：你選了 Go to Plan；Desktop 親手按的四條（Pane 實機點 tab、遠端 chip、k-ready 第三項、手機版難用點）你選了「這次不排」，留在 TODO，k-ready 與 l-bundle 兩份計畫不封存。所以 G 組這次不排。

I、F 兩組沿用第一輪 index（`2026-11-21-todo-patrol-index.md`）的計畫檔與 ledger，從 ledger 記的進度接著做：I 是 0 of 3，F 已完成 Task 1、2，只剩 Task 3。D 組的刪檔（`Sessions.tsx`、`Projects.tsx` 等）已經落地，I 依賴的前提成立。K 組（檔案頁語法色）已由 8fdcc775d、f38ee517a、1391f2972 做完，它那條由 F 的 Task 3 拍完深淺截圖後關（F 計畫第 378 行已寫好那行 `todo.js done station-ui-17`）。O 是這一輪新寫的組。

每個 task 做完都要把它那條 TODO 關掉：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>`。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `station-ui/src/lib/review.ts` | O | I | O 的 Task 2 只改第 84、90 行的註解，不增減行數；I 的 Task 2 只讀它第 5 行的 `import { ROUTE } from '@/lib/sessions';`，所以 I 在 O 之後跑 |
| `station-ui/src/**` 原始碼 | O, I | F | 各組改完的 `station-ui/src/**` 先各自 commit；F 跑 `npm --prefix station-ui run build` 重建 `assets/station-v2/`，不改 `station-ui/src/components/**` |
| `assets/station-v2/` | F | none | 由 `npm --prefix station-ui run build` 產生；F 之外沒有組改它 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| O small-fixes | [2026-11-21-todo-patrol-3-o-small-fixes.md](../../99-archive/2026-11-21-todo-patrol-3-o-small-fixes.md) | Ready：docs bucket｜單檔路徑對不上、station 註解｜講舊頁名 | `lib/docs.js`, `tests/docs-single-file-bucket.test.js`, `docs/90-agent/reference/documents.md`, `station-ui/src/lib/review.ts` | 120 | `station-ui/src/lib/review.ts` | none |
| I dead-code | [2026-11-21-todo-patrol-i-dead-code.md](../../99-archive/2026-11-21-todo-patrol-i-dead-code.md) | Ready：station 舊頁｜死碼進 bundle | `station-ui/src/components/Mobile.tsx`, `station-ui/src/lib/spend.ts`, `station-ui/src/lib/sessions.ts`, `station-ui/src/components/PageTaps.test.ts`, `station-ui/src/components/Sessions.css`, `station-ui/src/components/Projects.css`, `station-ui/src/components/TodoPanel.tsx`, `station-ui/src/components/TodoPanel.css`, `station-ui/src/components/Mobile.test.tsx`, `station-ui/src/lib/sessions.test.ts`, `station-ui/src/lib/spend.test.ts`, `docs/90-agent/reference/station.md` | 150 | none | O |
| F bundle-render | [2026-11-21-todo-patrol-f-bundle-render.md](2026-11-21-todo-patrol-f-bundle-render.md) | Ready：手機 /m 離開列｜305 寬破版、station 新 bundle｜沒重拍；Needs a decision：檔案頁語法色｜深色看不清（只差重拍關檔） | `station-ui/src/index.css`, `assets/station-v2/`, `.fankeel/render.json`, `tests/render-json-portable.test.js`, `tests/station-v2-render-json.test.js` | 250 | `assets/station-v2/` | O, I |

station-ui-19（station 舊頁｜死碼進 bundle）的完成條件要「app.js 重建後變小」：I 的三個 task 都不關它，由 F 關。F 的 Task 1 已在上一輪做完，所以這次由 F 的 Task 3 重建 bundle 之後，量 `assets/station-v2/app.js` 是否比 3dfa3bc99 的 814,765 bytes 小，變小才關 station-ui-19；沒變小就不關、記進 found。

build order: O first; I after O; F after O and I.
