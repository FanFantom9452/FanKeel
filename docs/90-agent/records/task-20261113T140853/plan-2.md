docs/90-agent/plans/2026-11-14-browser-recorder.md — 3 tasks

1. `localDir` 與機器層 `local.dir`：lib/localdir.js, lib/profile.js, docs/01-guide/profile.md, tests/localdir.test.js
2. 取樣、歸根、分工具與寫紀錄：lib/reap.js, lib/browsers.js, tests/browsers.test.js
3. `browsers.js` 指令與 station serve 的定時取樣：scripts/browsers.js, scripts/station.js:1500-1560, tests/browsers-cli.test.js, tests/station-browsers.test.js

constraints: 12 lines, from map.md, package.json, tests/source.test.js, tests/profile-table.test.js
lint: fankeel ledger — lint: clean
reviewer: 3 gaps, 1 fixed

任務 1 與任務 2 用到的檔案互不重疊，所以 build 會在同一個回應裡派出兩個 sonnet implementer。任務 3 要用前兩個任務做出的 `localDir` 和 `lib/browsers.js`，因此等它們完成後，再派一個 sonnet implementer。三個任務都派在 floor 模型 sonnet 上，沒有一個往上調，因為每個任務的程式碼都已寫在計畫裡。`task.js intends` 回 `none`，表示沒有別的 session 正在寫這些檔案。

我派了一個 fankeel-reviewer 審計畫，它回報三點。第一，任務 1 的 Files 列了 `lib/registry.js`，但沒有任何步驟讀它；這點已經修掉。第二，它說各任務跑的既有測試檔（例如 `tests/station-serve.test.js`）不在 Files 裡；這不算缺口，因為 plan skill 規定 `Test:` 只列任務自己寫的測試，只需要保持綠燈的測試不列。第三，設計寫「每個根同時記下父程序」，計畫卻只在 headless 程序達 40 個時，才把父程序寫進 `roots` 清單。這照的是設計 §3 的紀錄格式，Coverage 表那一列也寫明了。reviewer 逐條核對過計畫引用的錨點行，都存在；它也逐條推過三個新測試檔的斷言，沒有一條會和計畫裡的程式碼衝突。但它沒有實際跑測試。

我沒有跑任何測試。下面三點還沒確認：Playwright MCP 和 agent-browser 實際用的 profile 目錄名、新鍵 `local.dir` 會不會讓列舉 `KEYS` 的監控站測試失敗、站內取樣測試在套件負載重時會不會超過 15 秒。三點都已寫進計畫的 Risks。

reads:
docs/90-agent/plans/2026-11-14-browser-recorder.md — 計畫本身，每個任務的程式碼與測試
docs/90-agent/plans/2026-11-14-browser-recorder-design.md — 設計規格
.fankeel/build/task-20261113T140853/context.md — 已核對的行號（station 插入點、profile 只讀機器層的做法）

```json gate
{
  "plain": {
    "done": "我把背景瀏覽器紀錄器拆成三個任務，每個任務都附上完整的程式碼和測試，lint 也已通過。",
    "result": "任務 1 和任務 2 會同時派給 sonnet，任務 3 等它們完成後再派，所以 build 共派三次，全部用 sonnet。",
    "decide": "你要決定是否照這份計畫進入 build。",
    "risk": "我還沒跑任何測試，兩個工具的 profile 目錄名也還沒親眼核對過，所以這兩點都要到 build 才會確認。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 背景瀏覽器紀錄器拆成三個任務、全部派 sonnet，照此進 build？",
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准計畫並開始 build：先同時派任務 1 和任務 2，再派任務 3。之後各站自動選 Recommended，只在必須由你決定時才停下來。"},
        {"label": "Go to Build — 每站照問", "description": "核准計畫並開始 build，之後每一站的 gate 仍然逐一問你。"},
        {"label": "Stay in Plan", "description": "計畫要先改，例如紀錄器輸出的欄位、40 個的門檻，或 show 預設看 24 小時的長度。"},
        {"label": "暫停 Plan", "description": "先不動，計畫已存檔，下次從 build 接著做。"}
      ]
    }
  ],
  "next": "背景瀏覽器紀錄器：計畫三個任務已寫好、lint 已通過，等核准進 build"
}
```
