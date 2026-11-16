# Survey：鄰座等待的叫醒與通知

> fankeel map — 2624 markdown files, 5 planned, not built, 625 retired, 793 undeclared（HEAD c513917a9）

> fankeel survey — 4244 files, matching: waiterson, waitingfor, wait.js, notifywaiters
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> files whose name matches: scripts/await.js, scripts/wait.js
> declarations: lib/registry.js:1216 function waitersOn(...), tests/wait-join.test.js:31 function waitingForOf(...)

結論：等待機制已在（wait.js --for 與 waitersOn），缺的是兩個接點，所以這是在既有流程上補洞的 bounded 任務。

- lib/registry.js:1216 — `waitersOn` 回傳 sessionId、task、why、since，沒有 `host`；條目的 `host` 由 task.js start 寫入（scripts/task.js:675）。
- scripts/task.js:1912 — `land` 只印 `waitersLine`（「有 N 個 session 在等你」），不給通知行。
- scripts/task.js:1496 — `down` 有等待者時拒絕，要 `--force`，同樣只印人數。
- scripts/wait.js:187 — `--for` 寫 `waitingFor {session, why, since, pid}`，退出時清掉。
- skills/fankeel-land/SKILL.md:105 — 只有 land 紅燈的 `通知鄰座` 規定背景跑 wait.js --for；其他 gate 的暫停沒有這條。
- hooks/gate.js:384 — 暫停答案只在 away 時記 stuck，不看 `next` 是不是在等鄰座。
- scripts/suite.js:291 — 紅燈的 `owned by` 行已帶 `— host <id>`，可當通知行的先例。
- scripts/wait.js:159 — `moved` 只比 HEAD，自己的 commit 也會叫醒（待辦 wait-2）。
- lib/station.js — 不讀 `waitingFor`（待辦 station-102）。

- modules: hooks/inject.js — touched — 每回合印 waitersLine，通知行要一致
- modules: hooks/gate.js — touched — 暫停答案落地處，可提醒跑 wait.js
- modules: hooks/agent-end.js — not touched — 不碰等待
- modules: hooks/brief.js — not touched — 不碰等待
- modules: hooks/budget.js — not touched — 不碰等待
- modules: hooks/carry.js — not touched — 決定不採用 presumedGone
- modules: hooks/dispatch-gate.js — not touched — 不碰等待
- modules: hooks/gate-write.js — not touched — 不碰等待
- modules: hooks/guard.js — not touched — 不碰等待
- modules: hooks/leave.js — not checked
- modules: hooks/relay-cap.js — not touched — 不碰等待
- modules: hooks/resume.js — not checked
- modules: hooks/stop-failure.js — not touched — 不碰等待
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not touched — 不碰等待
- modules: hooks/wrap-up.js — not touched — 不碰等待
- modules: lib/agentends.js — not touched — 不碰等待
- modules: lib/bench.js — not touched — 不碰等待
- modules: lib/clear.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/guard.js — not checked
- modules: lib/hook.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/live.js — not touched — liveHostId 照用
- modules: lib/migrate-pack.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/peers.js — not checked
- modules: lib/phone.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/queued.js — not checked
- modules: lib/rcseen.js — not checked
- modules: lib/remote.js — not checked
- modules: lib/render.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/spend.js — not checked
- modules: lib/stall.js — not checked
- modules: lib/stop.js — not checked
- modules: lib/suite.js — not touched — owner 已帶 host
- modules: lib/suitelock.js — not checked
- modules: lib/taskcard.js — not checked
- modules: lib/weekly-collect.js — not checked
- modules: scripts/archive.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/docs-audit.js — not checked
- modules: scripts/docs-check.js — not checked
- modules: scripts/docs-move.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/gate-check.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/limits-series.js — not checked
- modules: scripts/map.js — not checked
- modules: scripts/memory-check.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/orient.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/rejected.js — not checked
- modules: scripts/residue.js — not checked
- modules: scripts/sessions.js — not checked
- modules: scripts/shelf.js — not checked
- modules: scripts/skills-check.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/tmp-clean.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: scripts/todo.js — not checked
- modules: scripts/upgrade.js — not checked
- modules: scripts/version.js — not checked
- modules: scripts/weekly.js — not checked
- modules: scripts/why.js — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — touched — gate 暫停規則
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — touched — build gate 暫停等鄰座
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: bench/station-gather.js — not checked
- modules: lib/docsearch.js — not checked
- modules: lib/serve.js — not checked
- modules: +94 more — not checked

planned, not built: none 與本題相關（五頁皆為 bench 與 patrol 計畫）
not found: notifyWaiters（沒有任何通知函式）
unknown: 主控能否用 SendMessage 直接送訊息給另一個頂層 session 的 `host`（land skill 寫了，但沒有測試或紀錄證明它能送到）；design 要先確認，否則退回 `mcp__ccd_session_mgmt` 或請使用者轉達。
skipped: 1576 個無宣告樣式的檔（json、html 等設定與資產），與等待邏輯無關；1 個過大檔未開
users: none — 這是 fankeel 本身的指令稿與 skill，不改前端；若併做 station-102 才會碰站頁
considerations: stops=none; away=n; neighbours=none
branch: fk/930c6db1（worktree .fankeel/worktrees/930c6db1）
class: bounded — 結果是「暫停等鄰座的 session 一定被記成等待者，被等的一方 land 或 down 時會拿到送給它的通知行」，流程已在 repo 裡
route: unchanged（survey,design,build,verify,land）

reads:
docs/03-decisions/2026-11-13-neighbour-waiter.md — 現行機制與放棄過的方案
lib/registry.js — waitersOn 與 waitersLine 要加 host 與通知行
scripts/task.js — land（約 1912 行）與 down（約 1496 行）的等待者輸出
scripts/wait.js — --for 的寫入與 moved 判定（併 wait-2 時要改）
skills/fankeel-land/SKILL.md — 105 行是唯一已規定背景 wait.js 的 gate
hooks/gate.js — 暫停答案的處理，可加等鄰座的提醒
tests/task-waiters.test.js — 現有 land/down 等待者測試，新測試的起點
docs/90-agent/todo/wait-2.md — 自己提交也醒的待辦

```json gate
{
  "plain": {
    "done": "我讀了 wait.js、registry 的 waitersOn、task.js 的 land 與 down，以及各 gate 的暫停規則。",
    "result": "等待機制已經存在，但只有 land 紅燈會跑 wait.js，而且 land 和 down 只印人數，不給要送給等待者的通知行。",
    "decide": "你要決定是否照 bounded 進 design，並決定 「自己提交也醒」與「總覽等鄰座沒顯示」兩個待辦要不要同任務做。",
    "risk": "我沒有驗證 SendMessage 能送到別的 session，所以 design 要先確認這條路。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 鄰座等待通知，照 bounded 進 design？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：補暫停規則與 land/down 通知行，並併做「自己提交也醒」待辦，「總覽等鄰座沒顯示」另開任務。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先確認 SendMessage 能否送到另一個 session 的 host，再進 design。"
        },
        {
          "label": "Go to Design — 三個一起做",
          "description": "一樣進 design，但把「總覽等鄰座沒顯示」待辦也併入，任務變大，要改站頁並跑 render 檢查。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，next 設為「survey 已完成，待決定是否併兩個待辦後進 design」。"
        }
      ]
    }
  ],
  "next": "survey 已完成，待決定是否併兩個待辦後進 design"
}
```
