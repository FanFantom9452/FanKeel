> fankeel map — 3040 markdown files, 11 planned, not built, 771 retired, 958 undeclared（HEAD d9d3825a7）

> fankeel survey — 4212 files, matching: class, gates, verdict, floor, dispatch-gate
> source: git
> skipped: 2 over the size cap, 1576 with no pattern for their extension

四項量測都還沒有程式在記；四位 sonnet reader 各查一項，我開過下面每一行。

- scripts/task.js:640 — 給了 `--route` 就不套 `class.default`，所以用 `--route` 起的任務沒有類別。
- scripts/task.js:670 — `class` 只來自 `--class` 或 `class.default`；`--todo` 只寫 `todo` 清單。
- scripts/task.js:1898 — `route` 指令遇到非預設路線會刪掉 `class`。
- lib/stages.js:536 — `classForRoute` 只認三條預設路線，其餘回 null，註解說這是刻意的。registry 裡 212 個任務有路線沒類別，最多的是巡查路線 survey→plan→build→verify→land。
- lib/gates.js:73 — gate 紀錄只有 `picked`，沒有退回旗標，也沒有理由；hooks/leave.js:156 在 SessionEnd 寫入。理由可以從被選選項的 `descriptions` 或使用者打的 Other 文字取得。
- lib/registry.js:63 — `claims`（Edit/Write 改過的檔）上限 60 個；registry 沒有改檔數欄，也沒有 plan task 數欄。scripts/task.js:2176 解析了 plan 卻丟掉 task 數。
- hooks/title.js:22 — auto 模式下 title.js 直接跳過，因為改寫過的輸入在 auto 模式會被拒一次；所以補 model 不能只靠改寫輸入。
- hooks/guard.js:343 — Agent 分支只檢查 mockup 與 brain，已有拒絕的機制；skills/fankeel/SKILL.md:570 只用文字要求帶 model。
- 讀這些欄位的：lib/detail.js:960、scripts/land.js:152 讀 `class`；lib/station.js:1018、lib/taskcard.js:56 讀 `gates`；scripts/spend.js、scripts/weekly.js 一個都不讀。

- modules: agents/fankeel-brain.md — not touched — 只引用指令
- modules: agents/fankeel-judge.md — not touched — 只引用指令
- modules: agents/fankeel-render-reviewer.md — not touched — 只引用指令
- modules: agents/fankeel-todo-writer.md — not touched — 只引用指令
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not touched — 與量測無關
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not touched — 與量測無關
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not touched — 與量測無關
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not touched — 與量測無關
- modules: docs/01-guide/troubleshooting.md — not touched — 與量測無關
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not touched — 只引用指令
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not touched — 只引用指令
- modules: skills/fankeel-init/SKILL.md — not touched — 只引用指令
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked — 570 帶 model 的規則
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked — 512 BACK 判斷
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not checked — 960 讀 class
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked — dispatch.floor
- modules: lib/render.js — not checked — 類別缺席時不印
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked — 讀 gates 與 claims，新欄位可能要加進投影
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked — 152 讀 class 寫 commit trailer
- modules: scripts/ledger.js — not checked — plan task 數
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: hooks/leave.js — not checked
- modules: hooks/agent-end.js — not checked — 讀最後一個 gate
- modules: hooks/budget.js — not checked
- modules: hooks/carry.js — not checked
- modules: hooks/dispatch-gate.js — not checked — Agent 派工 hook，可能的落點
- modules: hooks/relay-cap.js — not checked
- modules: hooks/stop-failure.js — not checked
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not checked — 寫 claims
- modules: hooks/wake-gate.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/agentends.js — not checked
- modules: lib/bench.js — not checked
- modules: lib/clear.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/guard.js — not checked — 拒絕機制
- modules: lib/hook.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/live.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/peers.js — not checked
- modules: lib/phone.js — not checked
- modules: lib/queued.js — not checked
- modules: lib/rcseen.js — not checked
- modules: lib/remote.js — not checked
- modules: lib/spend.js — not checked — 目前不讀這些欄位
- modules: lib/stall.js — not checked
- modules: lib/stop.js — not checked
- modules: lib/suite.js — not checked
- modules: lib/suitelock.js — not checked
- modules: lib/taskcard.js — not checked — 56 讀最後一個 gate
- modules: lib/weekly-collect.js — not checked
- modules: scripts/archive.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/docs-audit.js — not checked
- modules: scripts/docs-check.js — not checked
- modules: scripts/docs-move.js — not checked
- modules: scripts/fanout.js — not checked
- modules: scripts/gate-check.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/limits-series.js — not checked
- modules: scripts/map.js — not checked
- modules: scripts/memory-check.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/orient.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/plugin-prune.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/rejected.js — not checked
- modules: scripts/residue.js — not checked
- modules: scripts/sessions.js — not checked — 187 讀另一種 gates 形狀
- modules: scripts/shelf.js — not checked
- modules: scripts/skills-check.js — not checked
- modules: scripts/spend.js — not checked — 目前不讀這些欄位
- modules: scripts/station.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/tmp-clean.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: scripts/todo.js — not checked
- modules: scripts/upgrade.js — not checked
- modules: scripts/version.js — not checked
- modules: scripts/wait.js — not checked
- modules: scripts/weekly.js — not checked — 目前不讀這些欄位
- modules: scripts/why.js — not checked
- modules: agents/fankeel-reader.md — not checked

planned, not built: none（11 頁 design-intent，沒有一頁講這四項）
not found: 判決說的「104 個任務 38 個有類別」我重現不出來；reader 數到 481 個任務、239 個有類別，可能篩選條件不同。
unknown: 非預設路線要不要給新類別（例如 `custom`）還是照路線推最近的類別，這要在 design 決定；lib/render.js 與 lib/profile.js 是否只接受三種類別，還沒查。
skipped: 1576 個副檔名沒有樣式的檔與 2 個過大檔沒開；這次要找的是 JS 程式與 registry JSON，兩者都讀過了。station-ui 的 GatePage 等元件只看了檔名，沒有打開。
users: none — 這次只改紀錄欄位與 hook，不改畫面
considerations: stops=architectural; away=n; neighbours=none
branch: fk/a108d7a4
class: architectural — 結果是「之後每個任務、每個 gate、每次派工都留下可以分析的量測」；這要改 registry 欄位與 Agent 派工 hook，所有 session 都會受影響，所以選比較重的類別。
route: fankeel — route: survey → design → plan → build → verify → audit → land

reads:
F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-19-session-dispatch-efficacy.md — 第 9 節「條件 → 動作」表
scripts/task.js — 640、670、1898 寫入類別，2176 解析 plan，1932 是 land
lib/stages.js — 536 classForRoute 只認預設路線
lib/gates.js — 73 gate 紀錄的欄位
hooks/title.js — 22 auto 模式跳過、41 改寫 model
hooks/guard.js — 343 Agent 派工的拒絕機制
lib/registry.js — 63 claims 上限

```json gate
{
  "plain": {
    "done": "四位 reader 查了四項量測；我開過每一個引用的行號。",
    "result": "四項目前都沒有程式在記，因為類別只在三條預設路線上才存，gate 紀錄也沒有退回欄；四項各有一個明確的改點。",
    "decide": "你要決定是否接受 architectural 七站路線，因為改的是每個 session 都會碰到的紀錄和派工 hook。",
    "risk": "判決的 104/38 我重現不出來；auto 模式下 hook 改寫輸入會被拒，所以補 model 要改成拒絕再重派。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 補派工量測，接受 architectural 七站路線進入 design？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 七站路線。design 會決定三件事：非預設路線的類別、退回理由的來源、沒帶 model 的派工是拒絕還是改寫。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先釐清判決的 104/38 為何和 registry 實數 481/239 對不上，再進 design。"
        },
        {
          "label": "Go to Design — 降成 bounded",
          "description": "四項都是加欄位，用 bounded 路線 survey、design、build、verify、land 就可以；不寫 plan 檔，也不跑 audit。"
        },
        {
          "label": "暫停",
          "description": "現在停下，survey 報告留在原處，下次從 design 繼續。"
        }
      ]
    }
  ],
  "next": "survey 完成，四項量測的改點都找到了；下一步進 design 決定類別、退回理由與 model 的處理方式。"
}
```
