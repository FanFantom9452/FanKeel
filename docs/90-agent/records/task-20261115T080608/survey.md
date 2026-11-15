# Survey — 交棒後自己停下：已經有什麼、怎麼建

> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
> 2551 markdown files, 5 planned, not built, 600 retired, 751 undeclared

> fankeel survey — 4217 files, matching: park, stopfailure, handoverat, preanswer, allowcovers, idle-stage, index.lock, stop_hook_active
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> lib/guard.js:871  function allowCovers(stop, text, allows) {
> lib/handoff.js:826  const PARK_MS = 5 * 60 * 1000;
> lib/registry.js:862  function setPreanswer(projectRoot, sessionId, answers, rules) {
> lib/stages.js:673  const PREANSWER_HOLD = ...

結論先說：判決選的四件事，每一件在程式裡都有現成的接點，但有兩處和判決的假設不同，design 要先處理。

- lib/stop.js:95-102 — `refusal()` 只看有沒有 stage、`awayAt`、背景工作，不看 `handoverAt`，推回文字留著「在等使用者就再結束一次」的出口。
- hooks/stop.js:89 — 用 `stop_hook_active !== true` 判斷，所以每次停只推一次；3 次上限需要把計數存進 session 紀錄。
- lib/guard.js:910-921 — 交棒後硬停被拒時只說「跳過、做別的」，沒有「沒別的可做」的出口；park 要從這裡接。
- lib/guard.js:871-876 — `allowCovers()` 已能只放行清單上的路徑，預先核准的刪檔清單可以直接用它。
- lib/registry.js:917-925 — `handover()` 一次寫入 `handoverAt` 與 preanswer，沒有放核准刪檔清單的欄位。
- lib/plantasks.js:24 — 計畫的 `Files:` 只認 Modify、Test、Read、Consumes、Produces，沒有 Delete；所以今天沒有任何計畫列出要刪的檔，交棒那一題要列的清單得先有來源。
- scripts/commit.js:224-228 — `staleLockHint` 偵測 0 位元組、超過 5 分鐘的 `index.lock`，但刻意不刪，理由是別的 worktree 或編輯器的 git 可能正握著鎖（commit 4e9d85d80）。自動刪鎖等於推翻這個決定，design 要寫明多加哪道檢查。
- lib/handoff.js:821-827 — `parked` 已經是 stage agent 等待的一個狀態名，新的 `task.js park` 要換字或明確區分。
- hooks/pane.ts:219-234 與 assets/station/mobile.js:675 — Pane 與手機的「離開中」只看 `leavingAt`，交棒（`handoverAt`）不會顯示，park 通知要擴充這裡。
- .claude-plugin/plugin.json — 沒註冊 StopFailure。

- modules: lib/stop.js — touched
- modules: hooks/stop.js — touched
- modules: lib/guard.js — touched
- modules: lib/registry.js — touched
- modules: lib/stages.js — touched
- modules: hooks/resume.js — touched — 交棒作答在這裡寫入
- modules: hooks/pane.ts — touched
- modules: assets/station/mobile.js — touched
- modules: .claude-plugin/plugin.json — touched
- modules: scripts/task.js — touched
- modules: scripts/commit.js — touched
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-phone/SKILL.md — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — touched — 判決要把第二次 Back to 的規定暫停改成 park（未親自開）
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — touched — 判決要人回來時先顯示 park 的那一行（未親自開）
- modules: hooks/touch.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/drift.js — not checked
- modules: lib/render.js — not checked
- modules: lib/suite.js — not checked
- modules: lib/taskcard.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/tune.js — not checked
- modules: scripts/wait.js — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/carry.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/leave.js — not checked
- modules: hooks/relay-cap.js — not checked
- modules: lib/agentends.js — not checked
- modules: lib/bench.js — not checked
- modules: lib/clear.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/hook.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/live.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/peers.js — not checked
- modules: lib/phone.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/queued.js — not checked
- modules: lib/rcseen.js — not checked
- modules: lib/remote.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/spend.js — not checked
- modules: lib/stall.js — not checked
- modules: lib/station.js — not checked
- modules: lib/suitelock.js — not checked
- modules: lib/weekly-collect.js — not checked
- modules: scripts/archive.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/docs-audit.js — not checked
- modules: scripts/docs-check.js — not checked
- modules: scripts/docs-move.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/gate-check.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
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
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: lib/planindex.js — not checked
- modules: docs/01-guide/design.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: lib/plain.js — not checked
- modules: lib/scratch.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/todo.js — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: docs/01-guide/what-runs.md — not checked

planned, not built: 與本題無關（5 頁：bench 範例兩頁、patrol 兩頁、improvement-brief）
not found: StopFailure、park 動詞（程式裡都沒有；歷史裡也沒有決定禁止它們）
unknown: 刪鎖要多加哪道「沒有 git 在跑」的檢查才安全（Windows 查不便宜，原作者因此不刪）
skipped: 1576 個沒有宣告樣式的檔（json、html、設定檔），相關的 plugin.json 已親手讀；1 個超過大小上限，與本題無關
users: none — 這是 plugin 的 hook 與腳本改動，沒有新畫面；Pane 與手機只多一個狀態
considerations: stops=architectural; away=n; neighbours=hooks/gate.js
class: architectural — 新增一個 hook 事件（StopFailure）、一個 task.js 動詞、計畫格式多一種 Delete 項目，且 Pane、手機、guard 都要讀新的 registry 欄位，這是多個子系統依賴的介面改動。
route: now: survey → design → plan → build → verify → audit → land

reads:
docs/90-agent/judgements/2026-11-15-away-handover-self-stop.md — 已定的 pick 與使用者的兩個回答，第六節是改檔表
.fankeel/build/task-20261115T080608/context.md — 本站記下的 12 條事實與行號
lib/stop.js — refusal() 是 stop hook 要改的核心
lib/guard.js — allowCovers 與 stopReason，刪檔核准與 park 出口
lib/plantasks.js — Files: 項目種類，Delete 要加在這裡
scripts/commit.js — staleLockHint 不刪鎖的理由
hooks/pane.ts — 交棒狀態顯示的接點
.fankeel/build/research/2026-11-15-claude-code-stop-resume.md — Stop 上限 8 次、StopFailure 只能觀察的官方文件

```json gate
{
  "plain": {
    "done": "我查了判決要改的每一個檔，確認四件事在程式裡都有接點，並把路線升成七站。",
    "result": "四件事都能接上現有程式，但計畫格式沒有「要刪的檔」這一項，而且 commit.js 當初刻意不自動刪 git 鎖檔。",
    "decide": "你要決定是否同意這是架構級改動、走完整七站，進 design 先處理這兩個缺口。",
    "risk": "自動刪鎖檔前要確認沒有 git 在跑，因為 Windows 上這件事不好查，design 還沒想出做法。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意以架構級七站進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受架構級分類與七站路線；design 先決定計畫怎麼列要刪的檔，以及刪鎖檔前怎麼確認沒有 git 在跑，再寫 park、stop hook 與 StopFailure 的介面。"
        },
        {
          "label": "Stay in Survey",
          "description": "如果你覺得分類太重（例如想降成 bounded、跳過 plan 與 audit），留在這站改分類；但路線只能往上調，已升的七站降不回去。"
        },
        {
          "label": "Go to Design — 刪鎖檔先不做",
          "description": "照七站進 design，但這次只做任務要刪的檔的預先核准；git 鎖檔維持 commit.js 現在的做法，只印出刪除指令讓你自己跑。"
        },
        {
          "label": "暫停 Survey",
          "description": "先停在這裡，報告與路線都已存好；回來後從 design 接著做。"
        }
      ]
    }
  ],
  "next": "回來後從 design 接著做：先定計畫的 Delete 項目與刪鎖檔的安全檢查。"
}
```
