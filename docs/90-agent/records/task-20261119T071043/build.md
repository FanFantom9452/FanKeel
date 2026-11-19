# Build 收尾報告：補派工量測

- tests/measure-size.test.js、tests/measure-tier.test.js — 補 5 個測試（land 三個後備、route 與 adopt 的 `todo`），範圍 77ea9349..07e0f7a6
- docs/90-agent/reference/subagents.md、registry.md — guard 頁改成「擋兩種」、重新對齊 `guard.js` 與 `task.js` 的行號，範圍 07e0f7a6..25c46114

done: 5 of 5 — 四組 plan 的 ledger 都已 complete
docs-check: 本次改動的頁面乾淨；registry.md 第 36、38 行與 subagents.md 的 moved 是這次建置之前就有的
task-check: none
listed: none
deferred: adopt 取 tier 來源的差異 — 舊 entry（`measure` 出現前寫的）adopt 時用 `source.floor`，start 用 `class.default`，只影響舊 entry，記為裁決，未開 TODO

整枝審查找到 6 條，5 條已修，1 條（上述 adopt 差異）裁決保留。fast suite 7256 過、1 紅（`skill-size`，因我多加的一句讓 `skills/fankeel/SKILL.md` 超出 39500 位元組上限）；已刪掉該句，`skill-size`、`sources-doc` 與兩個 measure 測試重跑 21 過 0 紅。未檢查：修完後沒有重跑整個 fast suite；`/tmp/x` 空檔因交棒後刪除被擋，留到收工清單。

reads:
docs/90-agent/reference/registry.md — 新的 `measure` 與 gates `outcome`／`reason` 欄位說明
docs/90-agent/reference/subagents.md — guard 擋 model-less 派工的說明
hooks/guard.js — 新增的 `MODEL_LESS` 檢查
scripts/task.js — measure.tier／files／planTasks 的寫入處

```json gate
{
  "plain": {
    "done": "五個 task 都完成並 commit；我另外跑了整枝審查，找到 6 條，修了 5 條，1 條留作裁決。",
    "result": "派工量測已寫入 task.js、gates 與 guard，registry.md 與 subagents.md 已對齊；相關測試 21 過 0 紅。",
    "decide": "是否進 verify 驗收。",
    "risk": "修完測試與文件後沒有重跑整個 fast suite；adopt 對舊 entry 的 tier 來源與 start 不同，只影響 measure 出現前的舊紀錄。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 補派工量測，進 verify 驗收？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify，由 verify 再跑一次完整測試與對照程式碼；adopt 的舊 entry 差異會帶過去讓它看。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先重跑整個 fast suite，或把 adopt 的 tier 來源改成與 start 一致再往下走。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進 verify，之後再回來。"
        }
      ]
    }
  ],
  "next": "Build 完成，等你決定是否進 verify 驗收。"
}
```
