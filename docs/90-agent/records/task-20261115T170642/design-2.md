# Design — 分支離 main 多遠：量、說實話、問

新增 `lib/branchgap.js` 量「離基底分支多遠」。land、start、station 都讀它。land 在「沒 worktree、不在基底」時不再記 `merge`，一律問你要併回還是留在分支；起跑、未推送、agent 分支、主題線與快照 tag、`profile show` 這幾項都掛在同一個量法上。

| file | change | dispatch |
|---|---|---|
| lib/branchgap.js（新） | `gap`／`line`／`over`，`baseOf` 從 `onBase` 抽出 | implementer, opus |
| lib/profile.js、lib/settingsuggest.js | `branch.limit`、`branch.theme` 兩個鍵；`unpushed` 改呼叫 branchgap；suggest 排除 `stay` | implementer, opus |
| scripts/task.js | land 加 `stay`／`--from`／拒絕假 merge／`d.land.gap`；start 寫 `branch` 並印 `ask:`；`projectRootFor` 先看 cwd 的 repo | implementer, opus |
| scripts/land.js | `merge --branch`、`tag`、clean 改掃專案 repo | implementer, opus |
| scripts/commit.js | detached 時由目錄名推出分支，cherry 乾淨才刪 | implementer, opus |
| lib/stages.js、lib/taskcard.js | survey 帶距離行、INIT 加一題；任務卡顯示三個數 | implementer, opus |
| skills/fankeel-land、skills/fankeel、docs/01-guide/profile.md、docs/03-decisions/2026-11-16-snapshot-tag.md（新） | 併回／留與推送一律問；起跑 ask；新鍵表；推翻「不打 tag」 | implementer, opus |

proves it done: 在 `feat/x`、沒 worktree 的 fixture 上跑 `task.js land merge`，現在會記成 `merge`；改完要 exit 1，並指名 `land stay`。另外，detached 的 `agent-<x>` 跑完 `commit.js` 後，`worktree-agent-<x>` 現在還在，改完要被刪掉。
against the map: `docs/03-decisions/2026-10-02-worktree-habit.md:28`「不打 tag」被新決策頁推翻，其餘 map 頁面沒有衝突。
unverified: `.claude/worktrees/agent-<x>` 是否一定對到 `worktree-agent-<x>` 還沒實測；所以只在分支存在、`git cherry` 也乾淨時才刪。
spec: docs/90-agent/plans/2026-11-16-branch-gap-design.md

不是前端工作，所以不畫 mockup：唯一會出現在畫面上的是任務卡多出的三個數字，沿用既有的卡片樣式。build 要排在 away-stuck 完成 land 之後，plan 可以先寫。

```json gate
{
  "plain": {
    "done": "我讀了 survey 報告與 task.js、land.js、commit.js、profile.js 的相關行，寫好設計檔並 commit。",
    "result": "一個新的量距離模組，加上兩個 profile 鍵，修好七項；收尾遇到不在 main 時一律問你，不再假裝合併。",
    "decide": "你要決定這份設計能不能照著進 plan。",
    "risk": "agent 目錄名對分支名的對應還沒實測，所以只在分支存在、git cherry 也乾淨時才刪；build 要等 away-stuck 完成 land。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 修 fankeel 分支管理缺陷，照 docs/90-agent/plans/2026-11-16-branch-gap-design.md 進 plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "照 docs/90-agent/plans/2026-11-16-branch-gap-design.md 拆成計畫組；build 等 away-stuck 完成 land 後才開始。"
        },
        {
          "label": "Stay in Design",
          "description": "要改某一條的行為時選這個，例如主題線不問也不印、或快照 tag 改成每次併回都問。"
        },
        {
          "label": "暫停",
          "description": "設計檔已經 commit，下次接手從 plan 開始。"
        }
      ]
    }
  ],
  "next": "照 2026-11-16-branch-gap-design.md 進 plan，build 排在 away-stuck 完成 land 之後"
}
```
