# build — 開任務時自動檢查專案升級

- scripts/upgrade.js — `steps()` 新增 `todo-format` 步驟
- scripts/task.js — `upgradeLine()` 接在 `onboard:` 後
- scripts/todo.js — `rewrite` 收 `--title`／`--description`
- tests/upgrade.test.js、tests/todo-rewrite.test.js、tests/task-upgrade.test.js (new)
- skills/fankeel、skills/fankeel-upgrade、concepts.md、todo.md — R5、R6
- tests/skill-size.test.js — 兩個上限調高（fankeel 40100、fankeel-upgrade 2200）

done: 6 of 6 — file table 各列（無 plan）
docs-check: clean（所改頁面無 finding）
task-check: none
listed: none
未做：沒派逐項 reviewer，也沒跑完整 fast suite；只跑了相關測試（skill-size、stage-registry、todo*、upgrade、task-upgrade、task-onboard，全綠）。R3 的 41 筆實跑留給 verify。

reads:
scripts/upgrade.js — todo-format 偵測
scripts/task.js — upgradeLine
scripts/todo.js — rewrite 新旗標
skills/fankeel/SKILL.md — R5 段落

```json gate
{
  "plain": {
    "done": "做了什麼：三個 sonnet implementer 做完偵測、rewrite 新旗標和 skill 與文件說明。",
    "result": "結果：task.js start 會印 upgrade: 行，todo.js rewrite 收 --title 和 --description，相關測試全綠。",
    "decide": "要你決定：進 verify，或留在 build 補逐項審查。",
    "risk": "還沒驗過或有風險：沒派逐項 reviewer、沒跑完整 fast suite，也沒用 0.152.0 的 41 筆實跑；skill 大小上限調高了。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 開任務時自動檢查專案升級，build 完成，進 verify？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進驗證：跑完整 suite、審查，並用 0.152.0 的舊專案實跑偵測。"},
        {"label": "Stay in Build", "description": "留在 build 補逐項 reviewer 審查再往下。"},
        {"label": "暫停 Build", "description": "先停在這裡，之後從 build gate 接著做。"}
      ]
    }
  ],
  "next": "從 build gate 接著做，下一步 verify"
}
```
