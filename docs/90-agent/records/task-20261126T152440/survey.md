# Survey — 入口避讓：orient 標出別的 live session 已拿走的 TODO，start --todo 撞到時拒絕

結論：fankeel 現在沒有這個機制，但需要的零件都在。orient 已經讀到 registry 和 live 名單，只是沒有交給 TODO 區塊；`task.js start` 已經有一段「找出還活著的鄰居」的程式，只是 `--todo` 沒有用到它。這次照 bounded 走，route 不變。

> map: `.fankeel/map.md` 已寫；planned, not built 共 52 頁，沒有一頁講 TODO 避讓。

> fankeel survey — 4571 files, matching: todosof, orient, start--todo, liveneighbours
> source: git
> skipped: 3 over the size cap, 1662 with no pattern for their extension
> declarations: lib/registry.js:1462 todosOf；lib/phonetodos.js:51 todosOf；hooks/pane.ts:937 todosOf；scripts/orient.js（todoBlock 等 57 項未列出）
> documentation: docs/90-agent/reference/registry.md:964 ## What orient reports

- scripts/orient.js:374-386 — `scan()` 已經讀了 `registry.readActive` 和 `live.runningIds`，但 `todoBlock(dir, now)`（:520，:764 呼叫）兩者都沒拿到。
- scripts/orient.js:561 — Ready 每筆印成 `[id] title`，沒有標出誰拿著。
- scripts/orient.js:600-601 — `start:` 那行叫 patrol「每個 Ready id 都 `start --todo`」。
- scripts/task.js:391-401 — `collisions()` 用 `readLive` + `isLive` + `!presumedGone` 過濾掉自己以外已死的 session，這段可以直接給 `--todo` 用。
- scripts/task.js:227-236、:684 — `--todo` 只檢查不是空字串，`cmdStart` 直接寫進 `data.todo`。
- lib/registry.js:1462 — `todosOf(data)` 讀 registry 的 `todo` 欄位。
- lib/stages.js:159 — INIT 規則說 Ready 不當選項、由 patrol 建；被拿走的 id 要在這裡講清楚不給。
- skills/fankeel/SKILL.md:389 — 同一句「patrol 時每個 Ready id 各 start 一次」。
- lib/phonetodos.js:28-39 — 手機和 station 的 TODO 頁已經把 entry 對到持有它的 session，但不看 live。
- tests/orient-todo.test.js、tests/task-todo.test.js — 分別測 todo 區塊和 `start --todo`；tests/orient.test.js:400 示範用 `CLAUDE_CONFIG_DIR` 下的 `sessions/<pid>.json` 假裝 live。

- modules: scripts/orient.js — touched — exports: none (CLI)
- modules: scripts/task.js — touched — exports: none (CLI)
- modules: lib/stages.js — touched — exports: INIT, initRules
- modules: skills/fankeel/SKILL.md — touched
- modules: docs/90-agent/reference/registry.md — touched
- modules: lib/phonetodos.js — not touched — 已經顯示持有者，live 標記不在這次範圍
- modules: docs/01-guide/design.md — not touched — 不講 TODO 入口
- modules: docs/01-guide/development.md — not touched — 不講 TODO 入口
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/scanners.md — not touched — 講 survey 掃描
- modules: skills/fankeel-survey/SKILL.md — not touched — patrol 是 survey 之後的事
- modules: agents/fankeel-brain.md — not touched — 不碰 orient
- modules: agents/fankeel-judge.md — not touched — 不碰 orient
- modules: agents/fankeel-render-reviewer.md — not touched — 不碰 TODO
- modules: agents/fankeel-todo-writer.md — not touched — 寫 entry，不 start
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/profile.md — not touched — 沒有新設定
- modules: docs/01-guide/station.md — not touched — station 不改
- modules: docs/01-guide/tailscale-setup.md — not touched — 無關
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not touched — 不 start --todo
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not touched — 無關
- modules: skills/fankeel-design/direction.md — not touched — 無關
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/carry.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/leave.js — not checked
- modules: hooks/relay-cap.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/stop-failure.js — not checked
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not checked
- modules: hooks/wake-gate.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/agentends.js — not checked
- modules: lib/bench.js — not checked
- modules: lib/clear.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/files.js — not checked
- modules: lib/foreign.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/guard.js — not checked
- modules: lib/hook.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/live.js — not touched — 只呼叫 isLive、presumedGone、runningIds，不改
- modules: lib/migrate-pack.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/peers.js — not checked
- modules: lib/phone.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/queued.js — not checked
- modules: lib/rcseen.js — not checked
- modules: lib/remote.js — not checked
- modules: lib/render.js — not checked
- modules: lib/review.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/spend.js — not checked
- modules: lib/stall.js — not checked
- modules: lib/station.js — not checked
- modules: lib/stop.js — not checked
- modules: lib/suite.js — not checked
- modules: lib/suitelock.js — not checked
- modules: lib/taskcard.js — not checked
- modules: lib/webpush.js — not checked
- modules: lib/weekly-collect.js — not checked
- modules: lib/worktree.js — not checked
- modules: scripts/archive.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/docs-audit.js — not checked
- modules: scripts/docs-check.js — not checked
- modules: scripts/docs-move.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/fanout.js — not checked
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
- modules: scripts/phone.js — not checked
- modules: scripts/plugin-prune.js — not checked
- modules: scripts/record.js — not touched — 只讀 todosOf 關 entry，不受影響
- modules: scripts/rejected.js — not checked
- modules: scripts/residue.js — not checked
- modules: scripts/sessions.js — not checked
- modules: scripts/shelf.js — not checked
- modules: scripts/skills-check.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/tmp-clean.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: scripts/todo.js — not checked
- modules: scripts/upgrade.js — not checked
- modules: scripts/upstream.js — not checked
- modules: scripts/version.js — not checked
- modules: scripts/wait.js — not checked
- modules: scripts/weekly.js — not checked
- modules: scripts/why.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: scripts/flows.js — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked

planned, not built: none
not found: `liveNeighbours`、`start--todo` 沒有同名宣告
unknown: patrol 選中時，如果 Ready 有一部分被鄰居拿走，`start` 要跳過那些 id 還是整個拒絕；目前 d6c0d3de 拿著全部 25 個 Ready id，patrol 會一個也拿不到。
skipped: 1662 個沒有宣告模式的檔（設定檔、json、md），用 grep 補讀了相關的；3 個超過大小上限的沒讀。brief 指定先讀的 docs/90-agent/plans/2026-11-26-todo-patrol-g-misc.md 只在 main checkout，內容是另一個 patrol 的 sessions-5 等工作，和這次無關。
users: none — 這是 CLI 和 skill 的改動，不畫畫面
scale: none — no screen
considerations: stops=none; away=n; neighbours=none
branch: fk/fa24b020
class: bounded — 「新開的 session 不會再拿到別人正在做的 TODO」，改的是 orient 和 `start` 兩條已經存在的流程
route: unchanged

reads:
scripts/orient.js — scan() 在 :374，todoBlock 在 :520，呼叫在 :764
scripts/task.js — collisions() 在 :391，--todo 解析在 :227，cmdStart 在 :612
lib/live.js — isLive :149、presumedGone :178、runningIds :72
lib/stages.js — INIT 規則 :159
tests/orient-todo.test.js — todo 區塊的既有測試
tests/task-todo.test.js — start --todo 的既有測試
tests/orient.test.js — :400 假 live 的寫法

```json gate
{
  "plain": {
    "done": "我讀了 orient、task.js start 和 live 判斷的程式，確認目前沒有避讓機制。",
    "result": "零件都在：orient 已有 live 名單，task.js 已有找活鄰居的函式，所以只要接起來，照 bounded 走。",
    "decide": "你要決定 patrol 遇到部分 Ready 被鄰居拿走時，是跳過那些 id，還是整個拒絕。",
    "risk": "live 判斷在讀不到時當作活著，所以設定目錄讀不到時，orient 會把所有被登記的 id 都標成別人在做。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 入口避讓，照 bounded 進 design，patrol 撞到被拿走的 id 怎麼辦？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：只改 orient 的 TODO 區塊、start --todo、INIT 規則和 skill 一句，不動 station。patrol 跳過被拿走的 id，只拿剩下的。"
        },
        {
          "label": "Stay in Survey",
          "description": "改成 patrol 只要有一個 id 被拿走就整個拒絕，或要把 station、手機 TODO 頁也加 live 標記；我重寫 survey 再問。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不改；之後回來從 design 開始。"
        }
      ]
    }
  ],
  "next": "回來後從 design 開始：orient 標出 live 鄰居拿走的 TODO，start --todo 撞到時拒絕。"
}
```
