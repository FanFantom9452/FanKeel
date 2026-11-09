# Build 收尾

- scripts/wait.js (new) — 等鄰居放手的命令；收尾時刪掉沒人 import 的 `module.exports`
- lib/guard.js、tests/guard.test.js — 撞檔訊息印出 wait.js 命令
- skills/fankeel-land/SKILL.md — 完整 suite 改背景跑加 `--wait HEAD`（整支審查發現原寫 `<sha>` 不明，已改）
- tests/skill-size.test.js — cap 26500

done: 3 of 3 — ledger 三項皆 complete
docs-check: 5 項未解（collisions.md、subagents.md 的 lib/guard.js 行號位移，sources.md 指向不存在的 todo-patrol 計畫），皆非本次新增的引用錯誤，本次未處理；需 docs-moved 的位移會在 land 前由 verify 看
deferred: 整支審查另指出 guard 印出的 `--path <rel>` 未加引號，路徑含空格會失敗；與既有 TASK_SCRIPT 寫法相同，Ruling: 不在此修，另開 TODO

套件（fast）：7308 通過、2 失敗。其一（wait.js 多餘 export）已修，相關測試重跑 13 通過；其二是 `sources-doc` 抱怨未追蹤的 `2026-11-09-ai-manage-all-fankeel.md` 判決頁沒列入 sources.md，屬鄰居 session 的檔案，不是本次所改。修正後未重跑完整套件。已派 1 個整支 reviewer、2 個 fixer。

修正（SKILL.md 與 wait.js）尚待提交，見 build-g3-commit.md。

reads:
- scripts/wait.js — 新命令本體
- lib/guard.js — 撞檔訊息（約 170-176 行）
- skills/fankeel-land/SKILL.md — land 的 suite 步驟（約 60-70 行）

```json gate
{
  "plain": {
    "done": "三項任務已做完並審過；收尾時整支審查找到兩點，其中 land 技能的 `--wait` 缺少 commit 已改成 HEAD，wait.js 沒人用的 export 已刪。",
    "result": "快速 suite 7308 通過、2 失敗：一個是我們的 wait.js export，已修且相關測試重跑全過；另一個是鄰居未追蹤的判決頁沒登記進 sources.md，不是我們改的。",
    "decide": "是否進入 Verify；那個鄰居判決頁造成的失敗要在 land 前由擁有者登記或提交。",
    "risk": "修正後沒有重跑完整套件；guard 印出的路徑未加引號，含空格的路徑會讓命令失敗（與既有寫法相同，未修）；docs-check 仍有 5 項既有引用問題。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : neighbour-wait，進入 Verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "三項任務都完成且審過；進入 Verify 會重跑套件並檢查文件引用，剩下的兩項失敗中只有鄰居的判決頁登記不是我們的。"},
        {"label": "Stay in Build", "description": "留在 Build 先處理 guard 路徑引號或 docs-check 的 5 項引用；代價是多一輪修正，目前沒有擋住 Verify 的缺陷。"},
        {"label": "暫停", "description": "先停在這裡，之後再從 Verify 接手；修正尚未提交，要先完成提交。"}
      ]
    }
  ],
  "next": "提交 SKILL.md 與 wait.js 的修正後進入 Verify，注意鄰居判決頁造成的 sources-doc 失敗。"
}
```
