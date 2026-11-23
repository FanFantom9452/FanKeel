# audit — 換手點清單與冷讀對照檢查（TODO handoff-5）

node scripts/docs-check.js
```
194 行，除下列外都在舊頁、main 上就已存在。
本任務造成的移位引用：subagents.md:213（verify SKILL 181→186）、:956、:959（task.js 1499→1595、1492→1588）— 已修
既有、非本任務：profile-keys.md:18/22/27、registry.md:33/422、skills/fankeel-survey/SKILL.md:334（main 上就已對不上）
```

node scripts/residue.js
```
2 directories hold no files at any depth:
  .fankeel/build/2026-10-09-build-verify-ab
  .fankeel/build/task-20261123T160542/scratch/root/docs/90-agent/todo
```

knip／deptry：沒跑，沒有依賴變更。docs-audit.js：沒跑，非雙週深掃。

- docs/90-agent/reference/subagents.md:764 — 第一站 read first 沒寫判決與原話這條分支（已修，bfa9b87cc）
- docs/90-agent/reference/subagents.md:123-132 — 離站拒絕只寫 foundGaps，沒寫三條上游檢查；todo-writer 沒寫 `--from`（已修）
- docs/90-agent/reference/todo.md:92 — `todo.js new` 旗標與拒絕清單少 `--from` 與兩種拒絕（已修）
- docs/02-architecture/pipeline.md:983 — verify 圖仍寫「對 plan」，改成對判決與原話（已修）

adversary: 1 位 reviewer（sonnet），抓到上面 4 處，都已修；CLI contract 3/3 過。
clean: docs/01-guide/、README.md、docs/02-architecture/layout.md、tests/cli-contract.test.js
docs tests: tests/docs-check.test.js + tests/source.test.js 39 過 0 敗

```json gate
{
  "plain": {
    "done": "我跑了 docs-check 與 residue，派 1 位 sonnet reviewer 找本任務讓哪些文件不再成立，並修了它找到的 4 處與 3 條移位引用。",
    "result": "4 處過時文件與 3 條移位引用已改，並 commit 進這個任務的分支；文件測試 39 過 0 敗。",
    "decide": "是否進 land：把「換手｜細節一層層流失」TODO 裡的 16 改成 21、關 TODO、升版、合併，不 push。",
    "risk": "另有 6 條移位引用在 main 上就已對不上，不是本任務造成，沒修；兩個空資料夾留待收工清單。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : 換手｜四處過時文件已修並 commit，進 land 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "接受這份 audit：四處文件已改（bfa9b87cc）；既有的六條移位引用不是本任務造成，不修。land 會改 handoff-5 的 16、關 TODO、升版、合併，不 push。"
        },
        {
          "label": "Stay in Audit",
          "description": "沒有懸而未決的選擇；只有你想順手修那六條既有移位引用時才選。"
        },
        {
          "label": "暫停",
          "description": "先停在 audit，next 記成「回來進 land：改 16→21、關 TODO、升版合併」。"
        }
      ]
    }
  ],
  "next": "回來進 land：改 16→21、關 TODO、升版合併"
}
```
