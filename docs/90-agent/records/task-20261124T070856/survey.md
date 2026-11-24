# survey — worktree.js gc

> map（HEAD cb00918e2）：3306 份 markdown，35 份 planned, not built，844 份 retired，1085 份 undeclared。

> fankeel survey — 4330 files, matching: worktree, residue, gc, junction
> source: git
> skipped: 3 over the size cap, 1576 with no pattern for their extension
> 對到的是 scripts/residue.js、tests/residue-*.test.js、TODO worktree-1/2；沒有 scripts/worktree.js。

結論：清理已經有一半做好了，但只清 `.claude/worktrees/agent-*` 這一種。`gc` 應該擴充 `residue.js --sweep`（現有的掃除功能），不要另起一套。

- scripts/residue.js:466 — `sweep()` 已經會刪三種東西：用完的 `worktree-agent-*` 分支、detached 的 agent worktree、沒登記的 agent 目錄。它用 `git cherry` 判斷有沒有落地，兩小時內有人動過就不刪。
- scripts/residue.js:527 — 沒登記的目錄用 `fs.rmSync(recursive)` 刪，會不會穿過 junction 沒有測試。
- scripts/land.js:422 — land 收尾時已經會跑一次 sweep。
- scripts/land.js:350 — `.fankeel/worktrees/<id8>` 跑完 `git worktree remove` 後，沒檢查目錄還在不在。這就是缺口 (2) 的來源；commit.js:239 對 agent 目錄有做這個檢查。
- scripts/task.js:1526 — `task.js start` 建 `.fankeel/worktrees/<id8>`，分支是 `fk/<id8>`。sweep 完全不管這一類。
- lib/stall.js:324 — 只數 `fankeel-ab-pin-*`／`fankeel-base-*` 暫存 worktree，不刪。scripts/suite.js:365 有 `finally` 會移除；docs/90-agent/reports/evidence/2026-10-09-build-verify-ab/ab.sh:121 沒有 trap，中途被殺就會留下。`mainck` 是 docs/90-agent/records/task-20261119T094337/audit.md:13 裡手動建的，沒有程式會建它。
- docs/90-agent/plans/2026-11-21-todo-patrol-f-bundle-render.md:71 — `station-ui/node_modules` 的 junction 是 implementer 照計畫手動 `mklink /J` 建的，沒有程式會建它。
- scripts/orient.js — 目前完全沒印 worktree 資訊。
- lib/profile.js:30 — `branch.limit` 的格式是 `3d,100`，數量上限可以照這個寫法。
- 落地判斷：sweep 只看 `git cherry`，沒有用「subject 相同」比對，也沒有處理 dirty diff。
- TODO land-6、land-11、land-18、worktree-1 都已經 done；沒有還開著的 worktree 生命週期條目。決策文件是 docs/99-archive/2026-10-02-worktree-habit-design.md §5。

- modules: scripts/layout.js — not touched — 只借用 parseArgs
- modules: scripts/stall.js — not touched — 只讀計數
- modules: skills/fankeel-land/SKILL.md — touched — 要寫 gc 這一步
- modules: skills/fankeel-audit/SKILL.md — touched — residue 的說明
- modules: docs/01-guide/scanners.md — touched — residue 的段落
- modules: docs/01-guide/profile.md — touched — 新的上限設定
- modules: docs/01-guide/stall.md — not checked
- modules: agents/fankeel-init-scout.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-stall/SKILL.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: agents/fankeel-todo-writer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: skills/fankeel-design/direction.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/stop.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/localdir.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/onboard.js — not checked
- modules: lib/render.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/stages.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/commit.js — touched — 移除後檢查殘殼的做法要跟 gc 共用
- modules: scripts/compact-window.js — not checked
- modules: scripts/drive.js — touched — 自己建暫存 worktree，是第五個建立方
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/profile-table.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/weekly.js — not checked

planned, not built: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md、docs/90-agent/plans/2026-11-21-todo-patrol-d-shell-cleanup.md（兩份都沒打開）
not found: scripts/worktree.js、gc 指令、程式建立 junction 的地方、程式建立 `mainck` 的地方
unknown: Node 的 `rmSync` 和 `git worktree remove` 在 Windows 上會不會穿過 junction；這次清掉的 41 個現在已不在硬碟上，沒辦法重驗
skipped: 1576 個沒有語法樣式的檔，大多是 json 和 md；相關的 TODO 和計畫已經用 grep 讀過
users: docs/02-architecture/users.md — 這件任務沒有畫面，不用更新
considerations: stops=none; away=n; neighbours=none
branch: fk/c0702a43（worktree F:/ymlab/fankeel/.fankeel/worktrees/c0702a43）
class: architectural — 結果是「四種來源的 worktree 不再堆積，而且刪除時不會穿過 junction 刪到主 checkout」。這件事要新增刪除規則、orient 的輸出和 profile 設定。
route: now: survey → design → plan → build → verify → audit → land

reads:
scripts/residue.js — sweep() 是 gc 要擴充的本體
scripts/land.js — clean 和 sweep 的接點，remove 後沒檢查目錄
scripts/commit.js — agent worktree 移除與 Windows 殘殼的處理
scripts/task.js — fk worktree 從這裡建立
lib/stall.js — 暫存 worktree 的辨識 regex
scripts/orient.js — 要加「worktree：N 個可清」的地方
lib/profile.js — branch.limit 的寫法

```json gate
{
  "plain": {
    "done": "我讀了 residue.js、land.js、commit.js、task.js、stall.js 和 TODO，也把任務類別升成 architectural。",
    "result": "現有的 sweep 只清 .claude/worktrees/agent-*。fk worktree 的殘殼、暫存 A/B worktree 和 junction 都沒有人處理，所以 gc 應該擴充 sweep。",
    "decide": "你要決定是否照 architectural 的七段路線，進 design 設計 gc 的刪除規則。",
    "risk": "Windows 上刪除會不會穿過 junction，我沒有實測，因為殘留已經清光了；兩份 planned 計畫我也沒打開。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : worktree.js gc，照 architectural 七段路線進 design 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "接受 architectural 七段路線。design 會以擴充 residue.js 的 sweep 為主軸，設計刪除規則與 junction 安全刪除。" },
        { "label": "Stay in Survey", "description": "類別或範圍要改，例如降回 bounded 跳過 plan 和 audit，或把桌面版的 claude/* worktree 也納入刪除範圍。" },
        { "label": "暫停", "description": "先停在 survey，報告會留著，下次從這裡接著做。" }
      ]
    }
  ],
  "next": "survey 完成：gc 以擴充 residue.js sweep 為主軸，等你決定是否進 design。"
}
```
