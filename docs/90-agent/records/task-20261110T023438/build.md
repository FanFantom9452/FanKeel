- lib/reap.js +1/-1 — `ps` 呼叫補上 `windowsHide: true`
- tests/tmp-clean.test.js +1 test — `main` 不刪除仍有程序指名的 render 目錄
- scripts/render.js +1 — 用法註解補 `--max`
- docs/01-guide/what-runs.md、docs/02-architecture/layout.md — `leave.js` 列補上殘留瀏覽器清理

done: 4 of 4 — ledger 全數完成；收尾修正已提交（b545d34b）。
docs-check: clean（只有「沒有引文」的提示，皆非本次改動）
整體審查找出 5 項：4 項已修（兩頁 `leave.js` 說明過時、`render.js` 用法缺 `--max`、`tmp-clean` 的 `inUseNames()` 沒有測試擋）。第 5 項：單頁路徑的 `spawnSync` 會擋住 `--max` 計時器，所以那條路徑只受每次 120 秒逾時限制，未修，見 risk。
快速測試套件在修正提交時為 7419 通過、2 失敗（`windows-hide` 與 index 頁數）；我隨後單跑 `windows-hide.test.js` 與 `contract.test.js` 共 25 項全綠，但未再整套重跑。

reads:
- docs/90-agent/plans/2026-11-10-agent-shell-residue.md — 計畫與完成條件
- scripts/render.js — `--max`、收尾與退出清理
- lib/reap.js — 標記、列舉、清理
- hooks/leave.js — SessionEnd 清理
- scripts/tmp-clean.js — 略過使用中目錄

```json gate
{
  "plain": {
    "done": "四項任務全部完成並通過逐項審查，整體審查的四項發現已修並提交。",
    "result": "render 瀏覽器改依 profile 收尾，新增 reap 工具、tmp-clean 略過使用中目錄、tune 重用與閒置結束、SessionEnd 清理。",
    "decide": "是否進入 verify；單頁 render 路徑的 --max 限制是否要另開 TODO。",
    "risk": "整套快速測試在修正後沒有重跑，只單跑了兩個相關檔；單頁路徑的 --max 因 spawnSync 阻塞而不準；非 Windows 與 --max 計時器移除未能測。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : agent 殘留程序，是否進入 verify？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "四項任務都已完成並審查，修正已提交；verify 會整套重跑測試並檢查單頁 --max 的說明是否過度承諾。"},
        {"label": "Stay in Build", "description": "先處理單頁路徑 --max 被 spawnSync 阻塞的問題；代價是多一輪修正。"},
        {"label": "暫停", "description": "停在這裡，不進入下一階段。"}
      ]
    }
  ],
  "next": "進入 verify，整套重跑測試並核對 --max 說明。"
}
```
