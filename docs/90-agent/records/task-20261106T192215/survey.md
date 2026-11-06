fankeel map：1762 份 markdown，5 份 planned not built，455 份 retired，305 份 undeclared（HEAD 6432d808c）。

survey.js worktree bounded version bump：3644 個檔案，skipped: 1 over the size cap, 1542 with no pattern for their extension；命中 `lib/profile.js:434 wantsWorktree`、`scripts/task.js:1214 openWorktree`、`scripts/commit.js:151 landWorktree`、`scripts/version.js`、`lib/release.js:16 unbumped`。

判決已讀完（docs/90-agent/judgements/2026-11-06-git-workflow.md），本站以它為輸入，只確認現況：

- lib/profile.js:434 — `wantsWorktree` 已支援 `bounded`；`.fankeel/profile.json` 沒有 `worktree` 鍵，現在吃內建 `false`，所以第一步只是加一個鍵。
- lib/release.js:16 — `unbumped` 要求跑 suite 前版本已 commit（land 步驟 2a）。判決要把 bump 移到 merge 之後，這條檢查與 fankeel-land 的 2a 順序都要跟著改，這是 design 站的主要工作，不是只改設定。
- git worktree list — 9 個 `Temp/fankeel-ab-run-*` 標 `prunable`；`.claude/worktrees/` 下 6 個 `agent-*` 與 2 個 detached 仍在。`git branch -a` 共 18 條。
- `.github/` 不存在；`land.push false`、`land.integration merge`、`guard deny` 皆如判決所述。

planned, not built: 5 份 design-intent 頁，與本題無關（未逐一開）。
not found: 無；詞都有命中。
unknown: 第二輪已查：4 條 `worktree-agent-*`（abc15bb、acc9f24、af645ee、aa213c9）各有的那一筆，主線上都有同標題、不同 sha 的 commit（55cd63114、725f8ea41、5e6856123、ddd96809f），是 cherry-pick 重複，可刪。唯一真的沒進 main 的是 `claude/bold-clarke-b6690a` 的 `fix: 0.159.1 - stage agents no longer end their turn…`（git cherry 為 +，主線也找不到標題），刪之前要使用者決定。Gitea Actions 能否跑 claude-code-action 未證實（判決已排除 C）。
skipped: 1542 個無宣告樣式的檔案（多為文件與證據檔，與 git 流程無關）與 1 個超過大小上限的檔案，只回報數量，不派 reader。
users: none — 無前端變更；此題是 profile、land 順序與 git 清理。
considerations: stops=none; away=n; neighbours=none
class: bounded — 流程已在本 repo（profile、land、release.js），範圍是一個設定、一段發版順序與清理，沒有新子系統或對外介面。
route: unchanged

reads:
F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-06-git-workflow.md — 已定的 pick、第一步與兩題答案
F:/ymlab/fankeel-dist/skills/fankeel-land/SKILL.md:39 — 版本 bump（2a）現在在 merge 之前，要改順序
F:/ymlab/fankeel/lib/release.js:16 — `unbumped` 假設 bump 先於 suite
F:/ymlab/fankeel-dist/scripts/land.js:65 — `--no-ff` merge 與衝突 abort，可沿用
F:/ymlab/fankeel/docs/01-guide/development.md:250 — 發版步驟文字要同步

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 評估更好的 git workflow 設計","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類並進 design。要落實：profile worktree 設 bounded。版本 bump 移到 merge 之後，含 release.js 與 land 步驟順序。清舊 worktree 與分支，不 push。"},{"label":"Stay in Survey","description":"還要再讀就留在這裡；worktree-agent 分支的重複已查清，不必再查。"},{"label":"暫停","description":"先停在這裡，任務保留，之後再回來。"}],"multiSelect":false}],"next":"design 站落實判決：profile worktree bounded、bump 移到 merge 之後、清舊 worktree 與分支"}
```
