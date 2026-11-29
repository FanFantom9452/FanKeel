# Build 修正輪：TODO 全表盤點

結論：verify 退回的五項都已修好並提交，快速套件在 HEAD 51aa9ae3 從 14 項紅降到 2 項紅，剩下兩項是鄰近工作留下的，不是這一版造成的。（交棒代答：verify 閘口選了 Back to Build (Recommended)。）

- lib/render.js、lib/stages.js、tests/inject-caps.test.js、tests/render.test.js、tests/resume.test.js（提交 74e1edf6）— 標頭的任務名改成按 UTF-8 位元組截斷（TASK_BYTES = 24，超過就以 … 結尾），長英文名、中文名和鄰居名都不再超過 360 位元組；resume 測試改用 blockParts 量三段上限，不再寫死 2880；舊的 2,400 數字改成 BLOCK_CAP；新增 5 個測試，各自寫明什麼變動會讓它變紅。
- station-ui/src/v3/pm/escape-layers.test.tsx（469bc7ff）— 空轉的第三個測試改成要求「抓到被擋下的 Escape」，空清單不會過；另加一個測試，拿掉 Tasks.tsx:115 的 defaultPrevented 檢查就會紅。兩種變異都實測過會紅。
- docs/02-architecture/pipeline.md、docs/01-guide/scanners.md、docs/90-agent/reference/sources.md（51aa9ae3）— 舊的 2,640 與 2,400 字元改成三段上限 2,990 位元組；sources.md 補三列與 Cited by，sources-doc 測試轉綠。

done: 修正輪 3 組全部提交（範圍如上）
docs-check: sources-doc 已綠；其餘 docs-check 項目（約 193 條未解參照）不在這一版動過的檔案裡，這輪沒有逐條對照上一版，所以只能說「看起來不是這一版造成」
task-check: none
listed: 快速套件 8598 通過、2 紅 @ 51aa9ae3。tests/source.test.js 紅在 docs/90-agent/judgements/2026-11-28-template-first-design.md 的 related: 路徑（鄰近提交 551d895b0 所寫的 write-once 頁，沒有改）；tests/todo-check.test.js 紅在 pane-38、station-119、station-120、suite-13、test-31，這些是主工作樹裡未追蹤的鄰近 TODO 檔，缺 accept:。fixture-start 的 EADDRINUSE 一項重跑單獨通過（偶發）。
deferred: 沒有新增 TODO；兩項紅燈屬鄰近工作，請其擁有者處理。

沒有查證的部分：
- 標頭上限只在「無鄰居、無備註」時成立；加上鄰居行單獨就超過 200 位元組，這點修正前就如此，沒有處理。bounded 任務的 class 行比測試用的範例長，標頭可能超過 360，沒有量。
- stages.js 與 render.js 仍有其他 2400 字樣（render.js:316、506；stages.js:656、661、900、917、923，以及 render.test.js 的 `< 2400` 斷言），不在 verify 列的項目內，沒動。
- pipeline.md 約 250 行的「2,557、under 2,600」等數字在這一版之前就與斷言不一致，沒動。
- 渲染審查沒做，verify 會用有 ready 選擇器的逐頁拍法重做。
- 子代理在工作樹留下未追蹤的 station-ui 暫存物（.badlink、CuMGyZYb/ 等）與一個 scratch/fixcb.js，因為刪除被擋下，留給收工清單清理。

reads:
.fankeel/build/task-20261129T020731/suite.tap — 最新套件結果（2 項紅，皆為鄰近工作）
.fankeel/render.json — 重拍 v3 時要有頁面過濾或更長的 --max
lib/render.js — TASK_BYTES 與三段上限
station-ui/src/v3/pm/escape-layers.test.tsx — 重寫後的 Escape 測試

```json gate
{
  "plain": {
    "done": "我們修了標頭上限、空轉的 Escape 測試、舊數字和 sources-doc 紅燈，三組修正都已提交，並在 HEAD 重跑了快速套件。",
    "result": "快速套件 8598 通過、2 紅，這兩紅來自鄰近工作留下的檔案，不是這一版造成。",
    "decide": "要進 Verify 重做 v3 渲染審查，還是先停下。",
    "risk": "渲染審查還沒做；標頭上限在有鄰居行或 bounded 類別時可能仍超過 360；剩下兩項紅燈要等鄰近工作的擁有者處理。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，修正輪做完了，要進 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify，用有 ready 選擇器的逐頁拍法重做 v3 渲染審查；套件只剩兩項鄰近工作造成的紅燈。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先處理那兩項紅燈或標頭有鄰居行時的超量，但那兩項屬鄰近工作，改了可能碰到別人的檔案。"
        },
        {
          "label": "暫停",
          "description": "先停下，三組修正都已提交，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 Verify 重做 v3 渲染審查。"
}
```
