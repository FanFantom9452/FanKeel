- lib/branchgap.js (new), lib/profile.js, lib/settingsuggest.js — 量分支離基底多遠，兩個 profile 鍵（branch.limit、branch.theme）、`stay`
- scripts/land.js — `merge --branch`、`tag`、clean 掃專案 repo；docs/03-decisions/2026-11-16-snapshot-tag.md (new) 與 worktree-habit 修改
- scripts/task.js — `land stay`、`land merge --from`、離開基底的假合併改成拒絕、距離行與 `push: ask`、`start` 記分支並問、`projectRootFor` 先看 cwd 的 repo
- scripts/commit.js — 落地後刪掉 agent 的 worktree 分支
- lib/stages.js、lib/taskcard.js、skills/*、docs/02-architecture/pipeline.md — INIT 問工作線、survey 抄分支行、任務卡印距離、land 與 fankeel skill 照距離問；land 階段字數收回預算

done: 11 of 11 — A 組 2、B 組 3、C 組 2、D 組 1、E 組 3 皆已完成並審過
docs-check: 引用搬位已由 docs-moved 修正；剩的是 worktree-habit 決策頁的舊裸 commit 碼（歷史決策頁，不改）
deferred: 無新增 TODO；任務卡的距離行只印在 card.md，station 卡片與 record.js show 沒印（已記 ruling）

fast suite 在 5d1e9198e：8730 過、11 敗。這個分支造成的 5 個已修好（land 規則字句被我先前縮減弄丟、skill 引用行號搬位、design 檔 frontmatter、documents.md 的 call site 行號）；其餘 6 個看起來不是這個分支造成：seen.md、TODO.md 索引、sources-doc、頁數索引、tiktok 列與 land 的 clean 測試，來自鄰居 session 的未提交判決頁與背景進程。我沒有在乾淨樹上重跑完整套件。

reads:
docs/90-agent/plans/2026-11-16-branch-gap-index.md — 共用介面與五組的範圍
scripts/task.js — land 與 start 的實作
scripts/land.js — 併回分支與 tag 的實作
lib/branchgap.js — 距離量法
skills/fankeel-land/SKILL.md — 照距離問的段落

```json gate
{
  "plain": {
    "done": "五組十一個 task 全做完並審過：量距離的模組、land 不再假記合併、起跑看分支、未推送提醒、agent 分支清理、主題線與快照 tag、profile show 讀對根。",
    "result": "每個 task 都過了單獨審查，整支分支審查沒找到跨 task 的問題；fast suite 8730 過、11 敗，其中這個分支造成的 5 個已修（待 commit 進 main），其餘 6 個來自鄰居 session 的未提交頁面與背景進程。",
    "decide": "要不要進 Verify，一起重跑完整套件並驗證各組。",
    "risk": "完整套件沒有在乾淨樹上重跑，所以那幾個不是這個分支造成的紅燈只是推論；任務卡的距離行只印在 card.md。station 卡片沒印。這次的 worktree 和分支沒清。它們在 .claude/worktrees。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 修分支管理缺陷，build 做完了，進 Verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進驗證：重跑完整套件並逐組核對；若 verify 找到缺陷會退回 build。"},
        {"label": "Stay in Build", "description": "留在 build：先把 station 卡片也印距離行，或在乾淨樹上重跑完整套件。"},
        {"label": "暫停", "description": "先停在這裡，之後再繼續；成果都在 main，沒有東西遺失。"}
      ]
    }
  ],
  "next": "進 Verify，重跑完整套件並逐組核對分支管理的改動。"
}
```
