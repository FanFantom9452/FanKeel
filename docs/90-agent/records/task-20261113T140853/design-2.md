# design — 背景瀏覽器紀錄器

fankeel 自己每 60 秒讀一次本機程序表，依命令列裡的 profile 目錄分出每顆背景瀏覽器是哪個工具開的。紀錄寫到統一的機器層位置 `localDir('browsers')`。預設和 Claude 放在同一處：`<Claude 設定目錄>/fankeel/`，這台機器上是 `C:\Users\user\.claude\fankeel\`，Claude 搬家時會跟著搬。使用者也可以用機器層的 `local.dir` 自己指定。

| file | change | dispatch |
|---|---|---|
| lib/localdir.js（新） | `localDir(...sub)`：預設 `<configDir>/fankeel/`，機器層 `local.dir` 可覆寫；fankeel 寫機器層資料的唯一入口 | implementer, sonnet |
| lib/profile.js | 加 `local.dir` 鍵，只讀機器層 | implementer, sonnet |
| lib/reap.js | `processes()` 多回 `ppid`、`ws` 兩欄；reap 的行為不變 | implementer, sonnet |
| lib/browsers.js（新） | 子程序歸到根程序、依 `--user-data-dir` 分工具、寫 jsonl、刪 14 天前的檔 | implementer, sonnet |
| scripts/browsers.js（新） | `record` 取樣一次；`show [--since]` 印時間 × 工具的表，加上峰值時的根程序清單 | implementer, sonnet |
| scripts/station.js | serve 每 60 秒非同步取樣一次 | implementer, sonnet |
| tests/browsers.test.js、tests/localdir.test.js（新） | 用假程序清單測分類、歸根、門檻、保留天數；測 `local.dir` 有設與沒設兩種情況 | implementer, sonnet |

proves it done：兩個測試檔現在不存在、會失敗。完成後要通過：
- 假清單分出正確的 roots／procs／MB。
- 總數 ≥40 時那筆紀錄帶 `roots`。
- 15 天前的檔被刪掉。
- 設了 `local.dir` 時，紀錄寫到那裡；沒設時，寫到 `<configDir>/fankeel/browsers/`。

對產物本身的檢查：同一筆紀錄的 `total` 等於各工具 `procs` 的加總。

against the map：沒有衝突。leave.js 與 land.js 只用 `sweep`、`carrying`。`roots.json` 的位置不變。

unverified：Playwright MCP 與 agent-browser 實際用的 profile 目錄名，還沒親眼核對。

spec: docs/90-agent/plans/2026-11-14-browser-recorder-design.md

```json gate
{
  "plain": {
    "done": "我把預設位置定成和 Claude 同一處，也保留使用者自己指定的鍵。",
    "result": "紀錄預設寫到 .claude 下的 fankeel，Claude 搬家時跟著搬；設 local.dir 就能自己指定。",
    "decide": "你要決定這個做法是否照此進入 plan。",
    "risk": "兩個工具的 profile 目錄名我還沒親眼核對。station serve 沒開時，紀錄器不會留下紀錄。"
  },
  "questions": [
    {
      "header": "→Plan",
      "question": "Design -> Plan | fankeel : 背景瀏覽器紀錄器，預設和 Claude 同一處、local.dir 可自己指定，照此進 plan？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "照 docs/90-agent/plans/2026-11-14-browser-recorder-design.md 拆成任務；七列、全部派 sonnet implementer。"},
        {"label": "Stay in Design", "description": "還有要改的，例如取樣間隔、門檻 40 個，或不掛在 station serve 上。"},
        {"label": "暫停", "description": "先不動，下次從 plan 接著做。"}
      ]
    }
  ],
  "next": "背景瀏覽器紀錄器：設計改為統一位置 localDir，等核准進 plan"
}
```
