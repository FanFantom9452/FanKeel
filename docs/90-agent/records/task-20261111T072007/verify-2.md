# 驗證報告

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 28adc7a9-2433-4d93-a321-dd7d04818c0b --fast
suite: 7616 pass, 1 fail @ 65dee5eb
$ node --test tests/title.test.js tests/pane-agents.test.js tests/pane.test.js
ℹ pass 134 / ℹ fail 0
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
moved: docs/90-agent/todo/model-3.md:12  lib/stages.js:772 does not hold `model`  [todo]
```

專案只宣告 `test`、`test:fast`、`clean`，沒有 build 與 lint（none declared）。

- Pane 與 title hook 改從 agent transcript 讀 model、effort 與版本：held。三個相關測試檔 134 通過 0 失敗，adversary 對照計畫逐行檢查，並確認新增的 Pane 案例在舊程式碼上會變紅。
- 提交 7551ba370 補的兩個測試會抓到變異：held。adversary 從程式碼推論，拿掉 assistant 分支會得 `sonnet · medium`，取最舊一行會得 `sonnet 5.3`，兩者都使測試變紅。我沒有另派 mutator 實跑。
- 套件唯一失敗：不是本次造成。失敗的是 `QUOTA-CALIBRATION` 那列，引用它的 `docs/90-agent/judgements/2026-11-11-recent-quota-burn.md` 屬於鄰近工作階段的提交 0c0146226，不在本範圍內，也不在本任務的未追蹤 judgement 頁。
- ledger 範圍：兩個任務列與兩個修正列互不重疊；但提交 7551ba370（ranOn 測試補強）不在 ledger 任何列，來源是 build 報告所述的整分支審查後補測試。adversary 已讀過它，沒有打下任何 row。
- docs: none。`docs-check` 的 moved 項目皆在本次未動的檔案（`profile.js`、`stages.js` 對應的頁面）。`docs/90-agent/reference/model-choice.md:46` 與 `subagents.md:118` 是歷史觀察，不是規則，不算false。
- fixed here: none（未派 fixer，沒有 commit 檔）
- adversary: nothing（一位 `fankeel:fankeel-reviewer`，high；未跑 `## Sensitive`，profile 未要求；它沒有跑完整快速套件，只追溯了失敗那項）

未能檢查：沒有設定 FANKEEL_BROWSER，render 測試走 Edge 或 Chrome 後備；沒有派 mutator 實跑變異；本變更沒有畫面，故未派 render reviewer。

reads:
hooks/pane-agents.ts — agentRan 的實作
lib/title.js — ranOn 與 versionFor
.fankeel/build/task-20261111T072007/suite.tap — 套件唯一失敗的細節

```json gate
{
  "plain": {
    "done": "我跑了快速套件、三個相關測試檔與 docs-check，並派一位 adversary 對照計畫逐行審查。",
    "result": "相關測試 134 通過 0 失敗；快速套件 7616 通過 1 失敗，失敗來自鄰近工作階段的 judgement 頁未列入 sources.md；adversary 沒有打下任何一列。",
    "decide": "是否進入 audit；套件那一項失敗是否先請鄰近工作階段補上 Cited by。",
    "risk": "沒有實跑 mutator 變異，也沒有設定 FANKEEL_BROWSER；套件仍有 1 項紅，land 時會要求整套全綠。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : Pane 與 title 讀 transcript，驗證完成，進入 audit 嗎？",
      "options": [
        {"label": "Go to Audit (Recommended)", "description": "本次變更的測試與審查都過，沒有 row 被打下；套件那一項紅與本次無關，可在 audit 或 land 前請鄰近工作階段補上。"},
        {"label": "Stay in Verify", "description": "留在驗證，例如另派 mutator 實跑變異，或先等套件那一項失敗被處理後重跑。"},
        {"label": "暫停", "description": "停在這裡，稍後再回來。"}
      ]
    }
  ],
  "next": "驗證完成，等你決定進入 audit 或暫停。"
}
```
