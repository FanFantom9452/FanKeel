# Audit — 補派工量測

node scripts/docs-check.js（worktree）
- 這次改動讓 `guard.js`、`task.js` 行號移動，3 份 reference 與 survey skill 的引用跟著過時 → 已改（cfeacf6、5b004ff）。
- 其餘 moved／long-sentence／bare-code／orphan 在 base eb101f4 就有，不是這次造成的；三份 03-decisions 紀錄的舊行號是歷史紀錄，不改。

node scripts/residue.js
- 用完的 agent 分支 `worktree-agent-a8c4d090749082515`、`.fankeel/build/` 的 scratch → 刪除排進收工清單。

knip / deptry：沒跑（這次沒動依賴）。docs-audit：沒跑（不是兩週一次的深掃）。

- hooks/guard.js:360 — 只跑過 `/fankeel`、`/fankeel-ask` 的 session（active、`task: ''`）也被擋 → 已修：要有非空 `mine.task`（77535a7）。
- hooks/guard.js:360 — `model: ""`、`"inherit"` 被當成有 model → 已修，與 lib/title.js:204 一致（77535a7）。
- scripts/task.js:1681 × scripts/task.js:657 — adopt 舊紀錄不認 `class.default` → 已修，照 start（77535a7）。
- hooks/guard.js:38-43 — 註解說每個 agent 都自帶 model，`Plan`／`Explore` 不是 → 註解已改；行為照 spec 放行。
- layout.md:116、what-runs.md:27、subagents.md、profile-keys.md:24 — 沒提新的拒絕 → 已改（5b004ff）。

adversary: 一位（opus, high），找到 8 條，全部處理；三個新測試修前紅、修後綠，相關測試 100 過 0 敗，guard／task 測試 512 過 0 敗，文件測試 178 過 0 敗。
clean: fankeel 自己的 agent、skill、stages.js、workflow 腳本都沒有不帶 model 的 general-purpose 派工；registry.md 的 measure 與 gates 說明。

```json gate
{
  "plain": {
    "done": "我跑了 docs-check 與 residue，派一位 opus adversary 讀整個分支；它找到 8 條，程式 3 條由 implementer 修（先寫會紅的測試），文件 5 條我改了，都已 commit。",
    "result": "guard 現在只在真的有任務時才擋，空字串與 inherit 也算沒帶 model；相關測試全過，文件與程式一致。",
    "decide": "是否進 land：升 minor 版號、跑完整測試、merge 回 main、更新 plugin。",
    "risk": "audit 修完後還沒重跑完整 fast suite（land 會跑）；`model: \"\"` 會不會在 hook 之前就被 host 擋下沒實測；Plan／Explore 不帶 model 仍照主對話模型跑。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : 補派工量測，進 land？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "接受 8 條 audit 發現與修正（77535a7、5b004ff）；land 跑完整測試、升 minor、merge 回 main。"
        },
        {
          "label": "Stay in Audit",
          "description": "沒有未決的 audit 問題；選這個代表你想再查某一處，或要 Plan／Explore 也必須帶 model。"
        },
        {
          "label": "暫停",
          "description": "現在停下，next 設為「audit 完成並 commit，待進 land」。"
        }
      ]
    }
  ],
  "next": "audit 完成並 commit；下一步 land。"
}
```
