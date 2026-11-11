# Verify 報告

結論：七項任務的行為都成立，fast suite 綠，但對抗審查打掉兩列，都屬 build 的範圍（agents/ 與需要測試的修改），所以建議退回 build 做一個小修正，而不是帶著進 land。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session fc7d1cbc-3ebb-4a5c-83c0-7370cdc42802 --fast
suite: 7609 pass, 1 fail @ c81fc0a5 — retried tests/station-board-edit.test.js alone, passed: at a gate a rename is written and logged; a bad batch is 422 and changes nothing
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
moved: docs/90-agent/reference/subagents.md:88  hooks/guard.js:230 does not hold ...  [reference]   (其餘同類，皆非本次 diff 的檔案)
```

package.json 宣告 `test`、`test:fast`、`clean`，沒有 build 或 lint；test 一列即上面的 suite，那一個失敗是 station-board-edit 的既有不穩測試，單獨重跑通過，與本次改動無關。

- 計畫七項任務（record 印 reply 區塊、stop 檢查回覆、budget 擋判官整檔 Read 與超長回報、title 在 auto 模式不改寫、窗格顯示 ctx 峰值與費用、fankeel-planner 及其文件） — held（審查者跑七個相關測試檔 63 全過，並確認 title-auto、budget 測試有失敗路徑）
- 窗格接線（hooks/pane.ts:357、hooks/pane-status.ts:306、:405 把 spend 傳到 agent 列） — did not hold：tests/pane-spend.test.js 只測 `agentSpend` 與 `spendLabel`，把接線拿掉所有窗格測試仍會過
- agents/fankeel-judge.md:125 — did not hold：仍寫「Where the brief says `html: yes`」，但 scripts/judge.js:99 說 `html: yes` 已不決定任何事、頁面每筆都寫；tests/judge.test.js:194 還斷言 `/html: yes/`，等於把舊說法釘住
- docs: none（docs-check 的 moved 項皆在本次 diff 之外，先前就有）
- fixed here: none（兩項都在 agents/ 或需要新測試，不在 verify 可修範圍）
- adversary: 兩列 → build（上面兩條 did not hold）；安全面向沒有發現，stop 的新檢查包在 try/catch，三個 hook 對無意見的呼叫都靜默。

未檢查：審查者沒讀 stop-ask-reply、judge-reply、plan-planner 三個測試檔全文；FANKEEL_BROWSER 未設；auto 模式下 `permission_mode` 是否真是字串 `auto` 計畫已列為風險，未實測。

reads:
agents/fankeel-judge.md — 第 125 行要改成不依賴 `html: yes`
tests/judge.test.js — 第 194 行的 `/html: yes/` 斷言要一起改
hooks/pane.ts — 第 357 行 spend 接線，需要測試
hooks/pane-status.ts — 第 306、405 行顯示 spendLabel
tests/pane-spend.test.js — 補接線測試的地方

```json gate
{
  "plain": {
    "done": "跑完 fast suite、docs-check，並派一位對抗審查者逐項核對七項任務的證據。",
    "result": "fast suite 7609 過、1 敗（既有不穩測試，單獨重跑過）；七項行為成立，但有兩列被打掉。",
    "decide": "是否退回 build 修兩個小缺口，或直接進 land。",
    "risk": "窗格 spend 接線沒有測試守著；judge agent 檔仍寫 html: yes 的舊條件；auto 模式的 permission_mode 值未實測。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : ask-reply-agent-spend，審查打掉兩列，退回 build 修嗎？",
      "options": [
          {
            "label": "Back to Build (Recommended)",
            "description": "修 judge 檔第 125 行與 judge.test.js:194 的舊說法，並補窗格接線測試；這兩處 verify 不能自己修。"
          },
          {
            "label": "Stay in Verify",
            "description": "留在 verify，不離開本階段；兩個缺口維持未修，之後可再核對。"
          },
          {
            "label": "Go to Land",
            "description": "帶著兩個已知缺口進 land：窗格接線被誤刪時沒有測試會報，judge 檔仍寫舊條件。"
          },
          {
            "label": "暫停",
            "description": "停在 verify 結束處，缺口先記著，之後再決定退回或進 land。"
          }
        ]
    }
  ],
  "next": "Verify 完成；有兩列被打掉，等你決定退回 build、進 land 或暫停。"
}
```
