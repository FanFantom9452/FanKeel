---
status: design-intent
task: task-20261121T050038
---

# TODO 全表盤點（第二輪）— Index

**Spec:** [survey.md](../records/task-20261121T050038/survey.md)
**Planned at:** b744ce450

這次的 spec 是盤點報告：每條標 `do now` 的條目就是一個 promise，它的 TODO 檔（`docs/90-agent/todo/<id>.md`）裡的「完成條件：」就是驗收標準。survey 關卡的答覆記在 `../records/task-20261121T050038/survey-answer.md`：

- 報告寫法：留著 custom。
- Desktop 實按：使用者說 Pane 六個 tab 之前就測過，程式碼一樣，算通過；這次不排親手按。遠端 chip 沒有回答，所以 chip 相關的條目這次不動，留在 TODO。

D、F、G、I 四組沿用上一輪 index（`2026-11-21-todo-patrol-index.md`）的計畫檔與 ledger，從 ledger 記的進度接著做。K 組已由 8fdcc775d、f38ee517a、1391f2972 做完，不再排進來；它那條「檔案頁語法色｜深色看不清」由 N 組關檔。

每個 task 做完都要把它那條 TODO 關掉：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id>`。

隔壁 session fa35a5b7 鎖住 `scripts/tune.js`、`tests/tune-queue-page.test.js`、`.fankeel/build/task-20261121T003957/`。任何組都不改、也不 commit 這三處。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `station-ui/src/**` 原始碼 | D, I, N | F | 各組改完的 `station-ui/src/**` 先各自 commit；F 跑 `npm --prefix station-ui run build` 重建 `assets/station-v2/`，不改 `station-ui/src/components/**` |
| `assets/station-v2/` | F | G, N | N 只 grep 已提交的 `assets/station-v2/app.js` 不含「不問就畫」，不改；F 之後重建不會把那句加回去（src 已沒有）。其餘由 `npm --prefix station-ui run build` 產生；F 之外沒有組改它 |
| `station-ui/src/components/Sessions.tsx`、`Projects.tsx` 已刪 | D | I | D 的 Task 3 刪掉這兩個檔之後，I 才刪它們的 CSS 和 `PageTaps.test.ts` |
| `station-ui/src/lib/sessions.ts`、`station-ui/src/components/PageTaps.test.ts` | I | D | D 只讀；I 排在 D 之後才改，所以 D 讀到的是改之前的版本 |
| `station-ui/src/components/Work.tsx`、`station-ui/src/components/Spend.tsx` | D | I | I 只讀，確認它們還 import 什麼；I 在 D 之後跑 |
| `docs/90-agent/reference/station.md` 的 `path:line` 引用 | D | I | owns 歸 D；I 刪 export 之後，在 D 之後依序修它自己造成的引用位移 |
| `station-ui/src/components/Now.tsx` 的 `tallyOf(series: Series \| null): Tally` | D | N | N 只在註解裡點名、只 grep，不改；D 若改了這個名字，N Task 1 第 1 步停下回報 |
| `station-ui/src/lib/phoneWhy.ts` 的 `sayRefusal(status: number, why: string)`、`stopWhy` | N | I | N 只改第 23 行那句提示的頁名，不動這兩個函式的名字與參數；I 只讀 |
| `lib/station.js` 第 1182 行的註解 | N | none | N 把 `station-ui Projects.tsx rowsOf` 改成現在算 landing 的檔與函式；只改註解，不改程式 |
| `.fankeel/profile.json` 的 `prose.style` | N | none | N 只把 `"prose.style": "custom"` 這一行送進 index（工作樹上其他未提交的改動不屬於這次任務，不 commit） |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| D shell-cleanup | [2026-11-21-todo-patrol-d-shell-cleanup.md](2026-11-21-todo-patrol-d-shell-cleanup.md) | Ready：station 舊頁｜死碼進 bundle | `station-ui/src/App.tsx`, `station-ui/src/App.test.tsx`, `station-ui/src/components/Sessions.tsx`, `station-ui/src/components/Sessions.test.tsx`, `station-ui/src/components/Projects.tsx`, `station-ui/src/components/Projects.test.tsx`, `station-ui/src/components/Project.tsx`, `station-ui/src/components/Project.test.tsx`, `station-ui/src/components/List.tsx`, `station-ui/src/components/List.test.tsx`, `station-ui/src/components/List.css`, `station-ui/src/components/Work.tsx`, `station-ui/src/components/Work.test.tsx`, `station-ui/src/components/Spend.tsx`, `station-ui/src/components/Now.tsx`, `docs/90-agent/reference/station.md` | 700 | none | none |
| I dead-code | [2026-11-21-todo-patrol-i-dead-code.md](../../99-archive/2026-11-21-todo-patrol-i-dead-code.md) | Ready：station 舊頁｜死碼進 bundle（D 之後剩下的未用 export） | `station-ui/src/components/Mobile.tsx`, `station-ui/src/lib/spend.ts`, `station-ui/src/lib/sessions.ts`, `station-ui/src/components/PageTaps.test.ts`, `station-ui/src/components/Sessions.css`, `station-ui/src/components/Projects.css`, `station-ui/src/components/TodoPanel.tsx`, `station-ui/src/components/TodoPanel.css`, `station-ui/src/components/Mobile.test.tsx`, `station-ui/src/lib/sessions.test.ts`, `station-ui/src/lib/spend.test.ts` | 150 | none | D |
| M scripts-fix | [2026-11-21-todo-patrol-2-m-scripts-fix.md](2026-11-21-todo-patrol-2-m-scripts-fix.md) | Ready：Pane 任務膠囊｜多組沒數字、plan 報告｜路徑在後行讀不到（render 判定｜算到別人 commit 已由隔壁在 3c46cb566 修好） | `hooks/pane-svg.ts`, `tests/pane-svg-groups.test.js`, `lib/stages.js`, `tests/plan-named-in.test.js` | 200 | none | none |
| N close-out | [2026-11-21-todo-patrol-2-n-close-out.md](2026-11-21-todo-patrol-2-n-close-out.md) | Ready：station 註解｜講舊頁名、手機 peer｜停不了看不到檔、mockup auto｜說明會變錯；Needs a decision：`ui.landing`｜存了但沒人讀、檔案頁語法色｜深色看不清；Blocked：報告寫法｜乙版試用兩個任務（答覆：留著 custom）；Ready：Pane｜Desktop 實機沒點過（答覆：六個 tab 已測過） | `lib/station.js`, `station-ui/src/lib/phoneWhy.ts`, `station-ui/src/lib/phoneWhy.test.ts`, `tests/peers-forward-gate.test.js`, `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`, `.fankeel/profile.json` | 150 | `lib/station.js` 第 1182 行的註解 | none |
| F bundle-render | [2026-11-21-todo-patrol-f-bundle-render.md](2026-11-21-todo-patrol-f-bundle-render.md) | Ready：app.css｜重建與提交不一致、手機 /m 離開列｜305 寬破版、station 新 bundle｜沒重拍 | `station-ui/src/index.css`, `assets/station-v2/`, `.fankeel/render.json`, `tests/render-json-portable.test.js`, `tests/station-v2-render-json.test.js` | 250 | `assets/station-v2/` | D, I, N |
| G scripts | [2026-11-21-todo-patrol-g-scripts.md](2026-11-21-todo-patrol-g-scripts.md) | Ready：k-ready 計畫｜第三項沒做；Needs a decision：Pane｜遠端 chip 沒反應；Blocked：station｜等版面重新設計任務 | `scripts/await.js`, `lib/planindex.js`, `skills/fankeel-plan/SKILL.md`, `tests/await-report-name.test.js`, `tests/await-stuck-child.test.js`, `tests/planindex-blocked-commands.test.js`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md`, `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` | 400 | none | F |

G 只剩 Task 3（`Dispatch: user`，Desktop 實按遠端 chip、指出新外殼難用的地方）。使用者說 Pane 的 tab 已測過，chip 沒有回答，所以 Task 3 照交棒規則成為收工清單的一項，不讓 build 停下來等。

放不進 N 三個 task 的兩條關檔，由握 build 的 session 在 land 前跑（收工清單）：

- 檔案頁語法色｜深色看不清：F 的 Task 3 重拍後，深淺主題的截圖都看過，再跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-17 --sha 1391f2972 --commits 8fdcc775d,f38ee517a,1391f2972 --record "檔案頁語法色改成深淺兩套，跟著頁面主題換；F 組重拍後深淺都讀得清楚。"`
- Pane｜Desktop 實機沒點過：你選了「六個 tab 之前就測過，程式碼相同算通過」；它的完成條件還要封存 l-bundle 兩份計畫，這件事歸 G 的 Task 3。G Task 3 照交棒規則進收工清單，所以這條也跟著留在收工清單，封存時一起關。

station 註解｜講舊頁名還有一處 `station-ui/src/lib/review.ts:84` 不在任何一組的 owns，N 只改另外兩處，並把條目縮成剩下這一處，不關檔。

build order: D, M, N at once; I after D; F after D, I and N; G after F.
