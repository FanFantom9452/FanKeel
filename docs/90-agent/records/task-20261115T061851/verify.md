# Verify：TODO 全表盤點 Ready 五項

結論：四組都建成，但有兩條 build 的缺口要回去補（todo 按鈕少了「開啟中…」，stall 標記沒有測試），所以我不建議直接 land。Desktop 實機的滑過與按下我沒有檢查，要使用者親手點。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session f0fcb7d0-cee6-4084-8d3c-593439307a36 --fast
suite: 8569 pass, 3 fail @ e4fb5bcb — workers: 31 — halved for 2 other active sessions
```

那 3 條紅燈與 build 收尾時相同：tmp-clean 只在整套下紅、鄰居未提交的 judgement 檔引用 REVIEWER-COST-260907 沒列進 Cited by、`prose-1.md` 與 `station-101.md` 的引用在 base 就紅。這次沒設 FANKEEL_BROWSER，suite 自己警告了，所以 render 測試的結果不算 Chrome 的證據。

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.
```

```
$ FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node scripts/render.js --config <只留兩格的 drill.json>
exit 0；docs-flow-drill ok（attempts 2），docs-flow-drill-412 ok（attempts 1），console 與 page 錯誤皆空
```

- station-96 的兩個鑽入格 — held。1600 格結束時回到路線層、沒有麵包屑、圖已平移，符合腳本最後一步按 Esc 退出；412 格停在 plan 內、有「stage 路線 › plan」麵包屑。我看了兩張 png（.fankeel/build/task-20261115T061851/scratch/shots/guest/）。只有 favicon 404，不是這次造成的。
- Trovara 報告的 87 與 99 — did not hold，已在此修好。我用 git 重數：本地 87、remote-tracking 12，`branch -a` 為 99，所以條目的 99 含遠端分支，報告原來寫「少的 12 條查不到」是錯的。fixer 改了第 10 行與最後的 unread 行。
- Desktop 實機滑過與按下 — 未檢查。引擎是否把滑過與放開送到透明 Hit 層和六個 tab，只能使用者在真 Desktop 上點。
- land-18 的原因 — 仍是推測，報告已自己註明，land.js 與 residue.js 沒讀。
- 對手審查員的結果（opus 另一位覆核）：
  - stall 標記沒有測試，確認。`scripts/suite.js:488` 與 `:234`：tests/suite-stall.test.js 只測 stallOf、stallLine、busiestNow，刪掉 main 回傳行的 `stallLine(...)` 測試仍全綠。→ build
  - todo 數量按鈕沒走 pressStation，確認。`hooks/pane.ts:1123` 直接呼叫 openStation，只有 station 按鈕（:1120）顯示「開啟中…」，違反「CLI 互動上完全相同」。測試 `tests/pane.test.js:2029-2037` 只驗第一個 station 按鈕。→ build
  - 按下後游標離開再放開，按下底色可能留著，似是而非。`hooks/pane-tabs.ts:32` leave 只送 hover -1，只有 up 清 mark.down（`hooks/pane.ts:1057`）；Desktop 是否仍送 up 沒查。→ build，或交給實機點擊判斷
  - rejected.js 的 readStdin 讀失敗回空字串，filter 會印空行並吐掉整份提案，似是而非（找不到真實會觸發的呼叫端）。`scripts/rejected.js:167-173`。→ build
  - Trovara D 組沒有 reviewer，帳上有十個 commit 沒有對應的 review 檔（多為 docs、或鄰居的 565059f13）；安全 lens 零發現。
- adversary: 派了 1 位對手（sonnet）加 1 位 opus 覆核；擊倒 stall 標記無測試、todo 按鈕缺「開啟中…」兩條（確認），另兩條疑似 → build。
- docs: 無新增錯誤（Trovara 報告已修）。
- fixed here: docs/90-agent/reports/2026-11-15-trovara-branches.md:10、:88，docs-check clean，commit 檔 verify-commit.md。
- 已知未做：test-19 與 flaky-8 要求的「整套連跑三次」我沒跑，因為這台有鄰居 session 同時在跑，三次整套的耗時不可比；留給使用者決定要不要。

reads:
hooks/pane.ts — 1117-1125 的 openStation／pressStation 分岔，補 todo 按鈕
tests/pane.test.js — 2029-2037 加 todo 按鈕的「開啟中…」斷言
scripts/suite.js — 234、488 的 stall 標記，補 main／--wait 測試
tests/suite-stall.test.js — 現有只測純函式
hooks/pane-tabs.ts — 25-32 的 leave 與 up 處理
scripts/rejected.js — 167-173 readStdin 的失敗行為
docs/90-agent/todo/pane-21.md — 實機點擊清單

```json gate
{
  "plain": {
    "done": "我跑了 fast suite（8569 過 3 敗）、docs-check、用 Chrome 拍了 station 說明頁兩個鑽入圖的格子，並請對手審查員與另一位 opus 覆核。我也用 git 重數 Trovara 分支，修了報告第 10 行。",
    "result": "兩格鑽入圖都正常；Trovara 的 99 是 87 本地加 12 遠端，報告已更正；三條紅燈都不是這次造成的。",
    "decide": "要不要先回 build 補兩個已確認的缺口（todo 按鈕的「開啟中…」、stall 標記的測試），再 land。",
    "risk": "Desktop 實機滑過、按下與六個 tab 我沒驗，要使用者親手點；按下後移出再放開的底色、rejected.js 讀不到 stdin 兩項只是疑似；Trovara 報告裡「分支沒清」的原因仍是推測。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，對手找到兩個已確認缺口，怎麼走？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land",
          "description": "直接 land：兩個已確認缺口、三條紅燈與 Desktop 實機未驗都帶上線。Trovara 修正已提交。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 補兩條：todo 按鈕也走 pressStation（否則終端與 Desktop 不同），與 stall 標記的測試；補完再回 verify。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，等你在真 Desktop 點完滑過、按下與六個 tab 再決定。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不丟進度，下次從 verify 接手。"
        }
      ]
    }
  ],
  "next": "回 build 補 todo 按鈕的「開啟中…」與 stall 標記測試，再回 verify。"
}
```
