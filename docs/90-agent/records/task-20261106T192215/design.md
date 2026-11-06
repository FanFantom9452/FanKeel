# Design — 落實判決 2026-11-06-git-workflow（pick B）

bounded 以上的任務改成在自己的 worktree 裡做，worktree 任務的版本 bump 移到 `land.js merge` 之後、在 main 上做，這樣兩條平行分支就不會在 18 個版本檔上撞到；另外清掉已經沒用的 worktree 和分支。

## 1. Profile

- `.fankeel/profile.json` 加 `worktree: bounded`（用 `task.js profile set worktree bounded`）；`land.push false`、`land.integration merge` 不動。

## 2. 版本 bump 移到 merge 之後

- `lib/release.js` 的 `unbumped(tree)`：如果 `tree` 停在 `fk/<id8>` 分支（也就是 `task.js start` 開的 worktree），就回 `null`。這樣在 worktree 裡跑 suite 時，不會要求先 bump。
- `skills/fankeel-land/SKILL.md`：worktree 這條路改成這個順序：worktree 裡跑 suite（不 bump）→ `land.js merge` → 在 main 上做 2a（`version.js <next>`，commit `chore: x.y.z`）→ 從主 checkout 跑 suite → 綠了才 clean。沒有 worktree 的任務順序不變。
- `docs/01-guide/development.md:243-270`：發版步驟的文字跟著改。
- 記憶 `fankeel-release-every-change`：順序改成 merge → bump → suite → dist pull → plugin update。

## 3. 清理（不 push）

- `git worktree prune`：清掉 9 個已經不在的 `Temp/fankeel-ab-run-*`。
- `land.js clean`（`residue.js --sweep`）：清 `.claude/worktrees/agent-*`。
- 刪分支：3 條已經併入 main 的 `claude/*`、6 條 `worktree-agent-*`（其中 4 條是 cherry-pick 留下的重複）。
- `claude/bold-clarke-b6690a` 上有 1 筆 commit 沒進 main，先留著，刪之前另外問你。

| file | change | dispatch |
|---|---|---|
| `lib/release.js` + `tests/suite-release.test.js` | `fk/` 分支時 `unbumped` 回 null，先寫測試 | implementer, sonnet |
| `skills/fankeel-land/SKILL.md` | worktree 路徑的 bump 順序 | implementer, sonnet |
| `docs/01-guide/development.md` | 發版步驟文字 | implementer, sonnet |
| `.fankeel/profile.json` | `worktree: bounded` | in-session — 一個 `task.js profile set` |
| git worktree／分支、記憶 | 清理、改順序 | in-session — 每項都是一個指令，刪除前先問 |

proves it done: 新測試「停在 `fk/x` 分支、code 已改、package.json 沒 bump 時，`unbumped` 回 null」現在會失敗，改完會通過；主線上原本的兩條 `unbumped` 測試仍然是綠的。
against the map: `docs/03-decisions/2026-10-02-worktree-habit.md` 說的是內建預設值 `false`，這次只改專案層的設定，沒有衝突。
unverified: worktree 被 clean 掉之後，`task.js land` 的 `blocker` 會不會擋（`lib/suite.js:352`）；所以 `task.js land` 要在 clean 之前跑，這點留給 build 去驗。
spec: .fankeel/build/task-20261106T192215/design.md

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : 評估更好的 git workflow 設計","options":[{"label":"Go to Build (Recommended)","description":"照 design.md 做：profile worktree bounded；release.js 在 fk/ 分支跳過 unbumped，加測試；land skill 與 development.md 改成 merge 後才 bump；清 prunable worktree 與已併入的分支，bold-clarke 另問。"},{"label":"Stay in Design","description":"沒有待決定的事；要改方案就留在這裡。"},{"label":"暫停","description":"先停在這裡，任務保留，之後再回來。"}],"multiSelect":false}],"next":"build：release.js 測試先行，再改 land skill、development.md，最後清理"}
```
