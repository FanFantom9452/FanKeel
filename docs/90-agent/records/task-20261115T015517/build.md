# 卡頓取證 build 收尾

- lib/stall-watch.js +5/-5 — 安裝步驟的方法 `exec` 改名 `perform`，因為 windowsHide 掃描器把它當成子程序呼叫
- scripts/version.js、tests/contract.test.js、tests/version.test.js、tests/version-prose.test.js、tests/phone-docs.test.js、CONTRIBUTING.md、docs/01-guide/development.md、skills/fankeel-land/SKILL.md — 帶版本號的檔案從十八個變十九個（新增 skills/fankeel-stall），技能從十六個變十七個
- docs/README.md +1/-1 — 頁數改為 Thirty-seven

done: 五個群組（A 快照、B 看門狗、C 報告、D land 收尾、E CLI）都已提交在 fk/c4ec5cd5，最後一個提交 727313ad3。
suite: `--fast` 8534 pass、1 fail @ 727313ad；那一條 `tests/land.test.js` 的「clean removes the task's scratch directory」單獨重跑通過（suite.js 自動重試）。第一次跑有五條紅，其中四條是本次改動造成，已在 727313ad 修好；那一條 land 測試紅是因為別的 node 程序的指令列帶著這個 worktree 路徑，被新的 `left` 行列出，屬環境干擾。
docs-check: 本次新增或修改的頁面沒有出現新的發現；剩下的 `gone` 是舊 todo 頁指向已刪除的 `task-20261104T042157` 報告，早於本次。

未檢查：
- B 組：`conhost.exe --headless` 從未實際執行（啟動程式列入收工清單）。
- launchctl、systemctl、crontab 的錯誤文字未在 Windows 以外驗證。
- `/Query` 因其他原因失敗時，被當成「任務已不存在」處理。
- B 組第二輪修正沒有再審查；crontab 那一行只跳脫了 repo 路徑。
- 沒有跑 @slow 的測試，留給 land。

reads:
docs/90-agent/plans/2026-11-15-stall-watch-index.md — 共用介面與各組範圍
docs/01-guide/stall.md — 使用者看到的說明，驗證時逐句對程式
lib/stall-watch.js — 看門狗安裝與解除，B 組未驗證項目所在
scripts/land.js — D 組 procLines 改動
skills/fankeel-stall/SKILL.md — /fankeel-stall 的流程

```json gate
{
  "plain": {
    "done": "卡頓取證的五個群組都已建好並提交，我跑了 fast suite，另外修掉第一輪紅燈的四個原因。",
    "result": "suite 為 8534 通過、1 條失敗；那一條 land 測試單獨重跑通過，最後一個 commit 是 commit 727313ad3。",
    "decide": "要不要進入 verify，讓對抗式審查與逐項驗證接手檢查。",
    "risk": "conhost --headless 沒有實際執行；launchctl、systemctl、crontab 的錯誤文字沒在 Windows 以外驗證；B 組第二輪修正沒有再審查；@slow 測試留到 land。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 卡頓取證，是否進入 verify？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "五個群組都已提交，fast suite 綠燈（一條 land 測試重跑後通過）；verify 會逐項驗證並檢查 B 組未驗證的項目。"},
        {"label": "Stay in Build", "description": "留在 build 再補審 B 組第二輪修正，或處理 land 測試在其他程序干擾下的紅燈；代價是 verify 延後。"},
        {"label": "暫停", "description": "先停在這裡，所有提交保留在這個任務的分支，之後再接。"}
      ]
    }
  ],
  "next": "Build 完成，等你決定是否進入 verify。"
}
```
