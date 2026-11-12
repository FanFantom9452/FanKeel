fankeel map: 2171 份 markdown，5 份 planned not built，524 份 retired，525 份 undeclared（HEAD 9d58e5f62）。
scanner（`survey.js station React Vite`）：source: git；3961 個檔；skipped: 1 個超過大小上限、1535 個副檔名無宣告樣式；匹配 `assets/station/*` 共 451 個檔名，宣告 35 筆（皆為 station 相關函式，沒有任何 React／Vite 宣告）。

結論先說：現況不需要為了「體驗」先換框架，但這份 survey 沒有拿到「弱在哪」的實測，因為我沒有截圖；下面的弱點只是從程式與既有決定推得，需要 design 階段用 render 實測補上。

- assets/station/ — 約 60 個檔、24,589 行的 classic script 加 CSS（station.js 1,968 行、mobile.js 2,415 行、station.css 2,354 行、mobile.css 1,074 行），無 build、無依賴；vendor 只有 jsqr.js（130 KB）與 pele.js（709 KB）。
- assets/station/index.html:21-45 — 模組清單只寫在這一處；`<main id="page">` 是空的，由 station-data.js（每次請求即時算）之後的 `station.js` 整頁重畫；載入中的樣子是 CSS 骨架，已有 `data-skel` list／detail／form 三種（index.html 內嵌腳本）。
- docs/03-decisions/2026-10-24-station-vanilla-modules.md — 留 vanilla 的理由：node:http 零依賴無 build；55 個 node:vm 測試跑 classic script；file:// 後備；ESM 在 vm 與 file:// 都壞；每 3 秒整頁重畫，沒有逐鍵響應需求。
- docs/90-agent/judgements/2026-10-23-station-skeleton-stack.md — 同日判斷：框架只在需要逐鍵響應式更新時才翻盤（"would flip if"）；它問的是骨架與模組化，不是「體驗不好」。
- lib/station.js:1387-1388 — `MODULES = modulesOf(SHELL)` 從 index.html 讀出，`EMITTED` 再加上 `station/detail`；:1421 把每個模組讀進寫出的 file:// 頁。
- scripts/station.js:79 — `STATIC` 正規表示式由 `SERVED` 名單產生；:1674 匯出供測試使用。
- tests/station-module-lists.test.js:1-30 — 斷言 index.html、`MODULES`、`STATIC` 三者一致，且 `MODULES` 末尾固定附 gate-frame、board-edit、focus-page、vendor/pele.js；`tests/station-src.js` 依 index.html 順序載入腳本給 vm 測試。
- tests/ — 83 個測試檔用 node:vm，其中 77 個檔名含 station；約 204 個檔直接引用 assets/station。換成 React 元件，這些測試的載入方式（`window.FK_*` 加 CJS guard）全部要重寫或改用 jsdom／瀏覽器測試。
- .fankeel/render.json — 現有 40 多個 render 頁（home、projects、project、sessions、settings、docs、live、days、weekly 含 412／305 寬與 light 主題、m-* 手機頁、f-* focus 閘門頁、f-board*），可作為重做時的回歸基準。
- fankeel-dist — 打包 assets 目錄原樣複製（dist 有 assets/station），沒有 build 步驟；引入 Vite 會多出 build 產物與「dist 是否收進產物」的決定。這點我只看到目錄存在，沒有讀 dist 的產生腳本。
- 另一個 live session「TODO 大批次」（worktree .fankeel/worktrees/605f7e5a，分支 fk/605f7e5a，stage build）相對 main 已改：assets/station/diagram.js、diagram.css、gate-frame.css、gate-tab.js、i18n.js、session-page.js、session-page.css、station.js、flows.json，以及 lib/station.js（+21）、scripts/station.js（15 行）；也新增 tests/station-flows-json.test.js、session-card-tab.test.js。這些就是重疊面：session 頁、閘門 ERD 與 diagram、i18n、MODULES 與 STATIC。
- docs/90-agent/todo/station-95.md — 使用者要求記下的 13 個 UI 庫網站，已建為 Watch 項「UI 元件庫參考清單」（stamp 2026-11-12，附 Aceternity Pro 付費與 21st.dev 逐元件授權的備註、完成條件）。注意：todo.js 把檔寫進了主工作樹 F:/ymlab/fankeel/docs/90-agent/todo/station-95.md（約 1 KB），不在本 worktree，worktree 乾淨；標題被 28 欄上限縮短。尚未執行 todo-check.js，也沒有 commit。

planned, not built: 5 份（本次未逐份開啟，與 station 改版無關者不展開）
not found: React、Vite、Bun（程式與設定中皆無）
unknown: (1) 使用者說的「勉強及格」具體是哪幾頁與哪些互動；我沒有截圖，雖然 127.0.0.1:28888 目前回應 200，可以拿來截；(2) 該 vanilla 決定之後有沒有新的測試或後備依賴；(3) dist 打包腳本如何處理 build 產物；(4) 13 個庫中哪些能脫離 React 使用（Base UI、Radix、Sonner、Vaul、cmdk、NumberFlow 多為 React 元件，需 design 查證）。
skipped: 1535 個無宣告樣式的檔（html、css、md、json 等）改以檔名與 grep 讀取，不逐一開啟；1 個超過上限的檔未讀。
users: none — 本 survey 未讀 package.json 以外的角色設定，user map 未更新；station 為單人本機工具，nature 提議 `tool`，待使用者確認。
considerations: stops=none; away=n; neighbours=F:/ymlab/fankeel/.fankeel/worktrees/605f7e5a
class: architectural — 一旦涉及換技術棧就會改動 `MODULES`／`STATIC`／打包與 77 個以上測試的載入介面；改寫後的結果是「station 在不失去 file:// 後備與測試的前提下，體驗不再只是及格」。
route: unchanged

reads:
docs/03-decisions/2026-10-24-station-vanilla-modules.md — 現行決定與被挑戰的理由
docs/90-agent/judgements/2026-10-23-station-skeleton-stack.md — would-flip 條件與測試數字
assets/station/index.html — 模組清單與骨架腳本
lib/station.js — MODULES、EMITTED、file:// 後備寫出
scripts/station.js — STATIC、served 名單
tests/station-module-lists.test.js — 三處一致的斷言
.fankeel/render.json — 可截圖的頁面清單
.fankeel/worktrees/605f7e5a — 另一 session 的重疊修改

```json gate
{
  "plain": {
    "done": "盤點了 station 前端現況（約 60 個檔、24,589 行、無 build）、兩份舊決定的理由、會被換棧打到的測試與後備，並列出另一個 session 的重疊檔；也依指示把 13 個 UI 庫網站記成 Watch 項。",
    "result": "舊決定的理由大多仍成立（node:vm 測試、file:// 後備、無 build），只有「沒有響應式需求」可能被新理由挑戰；但我沒有截圖，所以「體驗弱在哪」尚未實證。",
    "decide": "要不要先讓 design 階段截圖實測弱點，並比較三條路：留 vanilla 借庫的模式、局部引入、整個改 React+Vite。",
    "risk": "沒有截圖；dist 打包腳本與各庫能否脫離 React 都沒查；Watch 項被寫進主工作樹而非本 worktree，且還沒 commit。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : Station 改版評估，要帶著這份盤點進 design 嗎？",
      "options": [
        { "label": "Go to Design (Recommended)", "description": "接受 architectural 分類，design 先用 render 截圖列出弱點，再比較留 vanilla 借模式、局部引入庫、整個改 React+Vite 三條路；技術棧在那裡才決定。" },
        { "label": "Stay in Survey", "description": "留在 survey 補測：先截圖現有頁面、查 dist 打包腳本與各庫是否能脫離 React，再回來問。" },
        { "label": "暫停", "description": "先不進 design，保留這份報告與 Watch 項，之後再接續。" }
      ]
    }
  ],
  "next": "Station 改版：design 先截圖實測弱點，再比三條路，技術棧在 design 決定。"
}
```
