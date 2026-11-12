# Build 收尾：TODO 大批次

- lib/gatepage.js、lib/taskcard.js、lib/schema-redline.js、lib/gatereport.js、assets/station/gate-tab.js、assets/station/i18n.js — 修整枝審查的五項：任務卡拆出數、records 目錄跟 docs.json、gate 兩行字串進字串表、卡片日期用本地日 (326a05379)
- tests/gatepage-records.test.js、card-md.test.js、gate-redline.test.js、schema-redline.test.js — 新增四個測試
- docs/90-agent/reference/*.md、docs/01-guide/profile.md — 引用行號跟上程式；station.md 補四個分頁、任務卡與 redline/ERD (fac4766d8)
- tests/todo-skill-wording-a.test.js +1/-1 — build 技能的 `todo.js new` 行改釘 623

done: 13 組全部完成（A、B、C、D、E、F、G、H、I、J、K、M、N 的組報告都在 `.fankeel/build/task-20261111T232250/`）；N 組的 Task 3 與 M 組兩個付費實驗（各 `--cap 15`）是 `user` 任務，尚未跑，留給使用者。
hands: M 組兩個付費實驗（各 --cap 15）、N 組 Task 3（stage-agents-10 在 2.1.322 再現）

整枝審查：一位 reviewer（high）回 7 項加 2 項刪減，第二位 verify 全數 CONFIRMED，已由一位 implementer 一次修完（刪減提案未採，是舊有四份重複的整理，另記）。
suite：第一輪 7938 pass、3 fail。兩個我修了（技能行號釘、documents.md 兩處引用）；`tests/serve.test.js` 的「fingerprint 不符則重啟」單獨跑 15 pass，是全套並行下的不穩，未重跑全套。修完後只動了 .md 與一行測試釘，沒再跑全套。
docs-check: 已修 24 處，剩 5 處：collisions.md:204 與 subagents.md:58 引文少了 `!scratchOnly(command)`、station.md:1177 的 `flow:<name>` 已無出處、improvement-brief.md:1053、todo/model-3.md:12；另 11 處 gone 是更早的 task 目錄連結，非本次。
未檢查：瀏覽器真實渲染（ERD 英文備註是否塞得下）、各組在 412 寬的畫面、前述 serve 測試的根因。
worktree 裡原本就有的未提交 .md 修改（行號類）已併入收尾 commit。

reads:
- docs/90-agent/plans/2026-11-12-todo-batch-design.md — 驗證要對照的 spec 九節
- docs/90-agent/plans/2026-11-12-todo-batch-index.md — 共用介面與各組擁有檔
- .fankeel/build/task-20261111T232250/build-g8.md — M 組付費實驗尚未跑的細節
- .fankeel/build/task-20261111T232250/build-g60.md — N 組與新開的四條 Ready TODO
- tests/serve.test.js — 並行下不穩的 fingerprint 測試

```json gate
{
  "plain": {
    "done": "13 組 TODO 批次全部做完並整枝審查，審查的七項問題已修；兩個不屬於修正的付費實驗與一個互動再現任務留給使用者。",
    "result": "全套第一輪 7938 通過、3 失敗；其中兩個已修，一個（serve fingerprint）單獨跑通過，判斷為並行不穩。docs-check 剩 5 處引用過期。",
    "decide": "要不要進 verify。兩個付費實驗與一個再現實驗，要使用者在場才跑。",
    "risk": "修完後沒有再跑全套；serve 測試不穩的原因未查；真實瀏覽器渲染未檢查。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 大批次，build 做完了，進 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "13 組全部落地、整枝審查的問題已修；verify 會重跑全套、對照 spec，並檢查 serve 測試的不穩。M 組付費實驗與那個再現實驗之後與使用者一起做。"},
        {"label": "Stay in Build", "description": "留在 build：先處理剩下 5 處過期引用，或重跑全套確認兩個修正後沒有新紅燈。"},
        {"label": "暫停", "description": "先停在這裡；組報告與 commit 都已保存，之後可從 verify 接手。"}
      ]
    }
  ],
  "next": "Build 完成，進 verify 重跑全套並對照 spec；付費實驗留給使用者。"
}
```
