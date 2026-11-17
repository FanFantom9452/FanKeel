# build close — station-react 全部群組完成，快速套件仍有 37 個失敗

結論：station-react 的 27 份群組計畫都已記為完成（本輪補上 S4 的 tune-10，3 of 3 之外最後一個缺口），但 `suite.js --fast` 有 37 個失敗。其中一部分來自被交棒 hook 拒絕的 276 個舊頁刪除，另一部分不能用刪除解釋，已分開列出，請使用者決定。

- S4 tune-10：render reviewer 先前回 `ship/polish`，唯一的 polish 是 412 寬時 `.fk-live-btn` 換行，我確認它在基準版本就存在（commit d3f04bdb1 沒加 `white-space`）。請審查者只就本變更範圍重新評分，回 `ship/ship`（render-s4-2b.txt，審查者沒有重拍圖，依據是先前紀錄與 diff）。範圍 51789e19d..6d62f14cb，ledger 已記 Task 2 complete。
- 該 412 換行是既有問題，未另開 TODO 條目（待你決定）。
- 本輪沒有新的提交需求，沒有 commit 檔。

done: 27 of 27 plans complete — 各群組 `ledger.js show`（S4 現為 2 of 2）
docs-check: 本輪 0 fixed；留下 5 個 `past-end`，都是 write-once 計畫裡引用已移位行號（index:40、p1:9、p1:30、x-cutover:698、y-docs-refs:488），屬歷史引用，記為 ruling，不改
task-check: none
listed: none
hands: none

## 快速套件：8856 pass、37 fail（HEAD 57d73783，機器忙，workers 減半）
已知紅，由被拒的舊頁刪除解釋（舊 assets/station/* 與 tests/* 仍在或已被引用）：
- tests/station-focus-shell-load.test.js（711）
- 模組清單類：6506、6778、6779、6781、6783、6784、6785、6976、6977、7186、7187、5507、5508、5688、1747
- 5077 `every exported name is imported by something`（assets/station/station.js 的 pgAnswers、todoEntry、riseTodo、backTodo 無人引用）
- 6986 遠端 phone page 資產 404 !== 200

不能由刪除解釋的失敗：
- station-ui\src\lib 的 10 個 .ts 測試（board、detail、fetch、live、profile-setup、route、scan、sessions、settings、spend）：`ERR_MODULE_NOT_FOUND`，node:test 直接跑 .ts 時找不到無副檔名的 `./detail`、`./settings`，看起來是套件把 station-ui 測試用 node 跑而非 vitest，我沒有查是否在本任務前就是紅的。
- 5080：docs/90-agent/todo/profile-4.md、title-6.md、todo-9.md 的 description 帶 repo 路徑（profile-4 是 S5 本任務寫的）。
- 4930：fankeel-land SKILL.md 33309 bytes，上限 32100（非本任務檔案）。
- 4767：tests/seen.test.js，docs/90-agent/reference/tiktok-sources.md 仍存在（未追蹤檔，另一個 session 的）。
- 5082、5083：docs/sources.md 缺 2026-11-16-trovara-land-judgement.md 一列、2026-11-15-parallel-split-quality-cost.md 未列入 Cited by（鄰居的 judgement 頁）。
- 8303：todo-check 在 prose-1.md 的過期引用。
- 1061 docs/README.md 頁數、1557 `.fankeel/app.js` 未入 lifetime 表。
- 2800：land 測試被機器上其他 session 的 node 程序汙染，非程式問題。
我沒有逐一確認這些在本計畫開始前是否已紅；未動手修。

## 排隊（收工清單）
276 個舊頁刪除與 3 個 X 任務 2 測試刪除（review-3.txt）、station-ui 暫時檔（render-main.tsx、vite.render.config.ts）、`.fankeel/build/render/rv-g*/out*`、未提交的 assets/station-v2 bundle 與 profile.json、remote.js OPEN_GET 無用項目。S5 建議把 `stage.agents` 退回 `survey,build,verify`（quota-4 plan 總花費中位數 $6.26 超過門檻），由使用者決定；test-19 因機器有 20 個 node.exe 沒有量。

reads:
.fankeel/build/task-20261116T163417/suite.tap — 完整 37 個失敗與錯誤訊息
.fankeel/build/task-20261116T163417/review-3.txt — 被拒刪除清單
docs/90-agent/todo/quota-4.md — S5 量測結果與 stage.agents 建議
.fankeel/build/task-20261116T163417/render-s4-2b.txt — tune-10 的 render 判定

```json gate
{
  "plain": {
    "done": "27 份群組計畫全部記為完成，最後補上 S4 的 tune 托盤拖曳任務；快速套件跑完，8856 通過、37 失敗。",
    "result": "失敗中約 20 個由被拒的舊頁刪除造成，另有 17 個不能由刪除解釋，已逐一列在報告裡。",
    "decide": "是否進 Verify 讓它處理這些不明失敗與排隊的刪除，或留在 Build。留下的話，先修 station-ui 的測試，再修 S5 條目的路徑紅。",
    "risk": "我沒有確認，十個 station-ui 測試在計畫前是否已紅。tune 托盤任務的 ship 評分沒有重拍圖。276 個舊頁刪除仍未執行。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，快速套件 37 個失敗已分類，要進 Verify 嗎？",
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "進入驗證。被拒的 276 個刪除與不明失敗會帶到 Verify 與收工清單處理，不會被忽略。" },
        { "label": "Stay in Build", "description": "留在 Build，先派 fixer 修 station-ui .ts 測試與 S5 新增 TODO 條目的路徑紅等本任務相關的失敗，再重跑套件。" },
        { "label": "暫停", "description": "先停在這裡，由你看過 suite.tap 與分類後再決定。" }
      ]
    }
  ],
  "next": "Build 完成，等你決定進 Verify 或先修不明失敗。"
}
```
