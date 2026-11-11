# 建置收尾報告

- hooks/pane-agents.ts +58/-12 — Pane 從 agent transcript 讀 model 與 effort（`agentRan`）
- hooks/pane.ts +9/-9 — 呼叫 `agentRan` 取代問號
- lib/title.js +46/-12 — title hook 從 subagent transcript 讀別名版本（`ranOn`）
- tests/pane-agents.test.js +33、tests/pane.test.js +15、tests/title.test.js +49/-24（另加 +18）— 對應測試
- docs/90-agent/reference/subagents.md +3/-3 — 版本改由 agent-<id>.jsonl 取得

done: 2 of 2 — ledger（另有一輪修正：ranOn 測試補強，範圍 2e2cbbbf5..7551ba370）
docs-check: 18 項舊引用未解，皆在 guard.js、station.js 等本次未動的檔案，非本次造成，未處理
deferred: 無

整個分支審查（opus、high）找到一項：`ranOn` 的 assistant 來源與「最新一行優先」兩處沒有測試會變紅。已確認，由一位 implementer 補了兩個測試並逐一用變異驗證，再審為 clean。

快速套件：7614 通過、1 失敗 @ 2e2cbbbf。失敗的是 `tests/sources-doc.test.js` 的 QUOTA-CALIBRATION-260921，原因是鄰近工作階段的提交新增的 `docs/90-agent/judgements/2026-11-11-recent-quota-burn.md` 未列入 Cited by，與本次無關。title 測試補強後 22 通過 0 失敗；補強提交後未重跑全套件。

reads:
hooks/pane-agents.ts — agentRan 的實作
lib/title.js — ranOn 與 versionFor
.fankeel/build/task-20261111T072007/suite.tap — 套件失敗細節

```json gate
{
  "plain": {
    "done": "Pane 與 title hook 改從 agent transcript 讀 model、effort 與版本，兩項任務都完成並審查通過，另補了兩個測試。",
    "result": "相關測試全數通過；快速套件 7614 通過，唯一失敗是鄰近工作階段新增的 judgement 頁未列入 sources.md，與本次無關。",
    "decide": "是否進入 verify；套件那項失敗要不要在 verify 前先請原提交者補上 Cited by。",
    "risk": "補測試的提交之後沒有重跑全套件；docs-check 有 18 項舊引用未解，不是本次造成。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Pane 與 title 讀 transcript，建置完成，進入驗證嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "兩項任務與補強測試都已提交且審查為 clean；verify 會再跑完整套件，屆時可一併確認 sources-doc 那項失敗。"},
        {"label": "Stay in Build", "description": "留在建置，先處理 sources-doc.test.js 的失敗（鄰近工作階段的提交造成），再進 verify。"},
        {"label": "暫停", "description": "停在這裡，不進 verify，稍後再回來。"}
      ]
    }
  ],
  "next": "建置完成，等你決定進入 verify 或暫停。"
}
```
