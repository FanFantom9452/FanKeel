# survey — dispatch.workflow 補進 design 站第一張之後的 mockup 扇出

> map: planned, not built — 10 頁（patrol、handover-land 計畫與 improvement-brief），沒有一頁談 design 的 Workflow。

> fankeel survey — 4287 files, matching: mockup, workflow, fanout, dispatch.workflow, fanout_stages
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: lib/render.js:685 FANOUT_STAGES、lib/workflow-fanout.js:41 fanoutScript、scripts/fanout.js:21 main

結論：Workflow 可以用，但 mockup agent 不能再自己開伺服器，因為實測發現 Workflow agent 一結束，它在背景開的伺服器就跟著停了。所以 design 要改成由主對話先開一次 `tune.js serve`，mockup agent 只畫頁面、檢查這個網址。

實測做法如下。我用 `fanout.js write` 產出一支只含一個 reader 的 Workflow 腳本（`workflow-survey-1.js`），讓它在背景執行 `tune.js serve` 服務 scratch 目錄，port 7891。agent 執行期間 curl 回 200；Workflow 交回之後我再 curl 一次，連線被拒絕（curl rc=7，netstat 只剩 TIME_WAIT）。相對地，用 Agent 工具派出的 mockup 留下的伺服器能不能活，這次沒有量。

- skills/fankeel-design/SKILL.md:108-114 — 第一張之後的 mockup 寫的是「in one response」派出，沒有提到 Workflow，所以要補這一段，並寫明伺服器由主對話開。
- agents/fankeel-mockup.md:131-175 — mockup agent 會自己開 `tune.js serve` 並讓它持續執行（第 161 行的「Leave the server running」）。在 Workflow 裡這一步要改成檢查主對話給的網址。
- lib/stages.js:626 — 由站 agent 跑的 design 會把 `design.mockup` 強制設成 false，所以 mockup 只在主對話畫，不需要轉交。
- scripts/fanout.js:34-47 — `--stage design` 能通過檢查，腳本會寫進任務目錄。
- lib/workflow-fanout.js:41-52 — 每一項都必須帶 model（mockup 要明寫 `opus`），phase 預設叫 `Read`。
- lib/profile.js:42、skills/fankeel/SKILL.md:548-554、docs/01-guide/design.md:192-206 — 這三處的說明只列 survey、verify、audit 與判官，都要補上 design。

- modules: agents/fankeel-mockup.md — touched
- modules: hooks/agent-end.js — not touched — 不經過 design 的 mockup 扇出
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/carry.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: scripts/await.js — not touched — 只等站 agent，design 在主對話跑
- modules: scripts/drive.js — not checked
- modules: scripts/input-check.js — not touched — 量的是 CLAUDE.md
- modules: scripts/task.js — not touched — profile 鍵已存在
- modules: agents/fankeel-brain.md — not touched — 站 agent 不畫 mockup
- modules: agents/fankeel-fixer.md — not touched — 與扇出無關
- modules: agents/fankeel-judge.md — not touched — 判官已有自己的 workflow
- modules: agents/fankeel-mover.md — not touched — 與扇出無關
- modules: agents/fankeel-mutator.md — not touched — 與扇出無關
- modules: agents/fankeel-reader.md — not touched — 與扇出無關
- modules: agents/fankeel-reviewer.md — not touched — 與扇出無關
- modules: skills/fankeel-survey/SKILL.md — not touched — survey 已在 FANOUT_STAGES
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/render.js — not touched — design 在主對話跑，站 agent 的 brief 不變
- modules: lib/settingsuggest.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — touched
- modules: docs/01-guide/development.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — touched
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/stop.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/localdir.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/onboard.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/compact-window.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/profile-table.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/profile.md — touched
- modules: skills/fankeel-init/SKILL.md — not checked

planned, not built: none 與本題相關
not found: none
unknown: 用 Agent 工具派出的 mockup 在回傳後，它開的伺服器是否還活著，這次沒有量；目前的流程看起來可用，但沒有證據。
skipped: 1576 個沒有宣告樣式的檔案（json、md 等）沒有逐一打開，因為相關的 md 已經用 grep 找過。
users: none — 這個任務不改前端畫面
considerations: stops=none; away=n; neighbours=1f5af144（plan 站，改的是 station-react 計畫，與本題的檔案不重疊）
branch: fk/62039aea worktree，從 main e9a7cd3e7 開出
class: bounded — 結果是「`dispatch.workflow` 打開時，design 第一張之後的 mockup 一次走 Workflow，且使用者拿到的網址打得開」；這是在既有的 design 流程上做範圍明確的修改。
route: fankeel — now: survey → design → build → verify → land（跳過 plan 與 audit，因為 bounded 不寫計畫檔，而且只改文字與一支測試）

reads:
skills/fankeel-design/SKILL.md — 第 108-114 行是要補 Workflow 與伺服器規則的段落
agents/fankeel-mockup.md — 第 131-175 行是伺服器與回傳格式，要改成檢查主對話給的網址
lib/workflow-fanout.js — 腳本的形狀、model 與 phase 的規定
scripts/fanout.js — design 會用到的產生指令
lib/stages.js — 第 626 行說明站 agent 不畫 mockup
skills/fankeel/SKILL.md — 第 548-554 行是主對話開 Workflow 的條件

```json gate
{
  "plain": {
    "done": "我用一支 Workflow 腳本實測背景伺服器，發現 agent 結束後伺服器就停了。",
    "result": "Workflow 可以用，但伺服器要由主對話開，mockup agent 只畫頁面並檢查網址。",
    "decide": "你要決定是否照這個做法進 design，或是先量 Agent 工具的情況。",
    "risk": "用 Agent 工具派出的 mockup 留下的伺服器能不能活，這次沒有量，所以現行流程也可能有同樣問題。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 實測後伺服器改由主對話開，照這個做法進 design 嗎？",
      "options": [
        { "label": "Go to Design (Recommended)", "description": "照 bounded 進 design：主對話先開一次 tune.js serve，mockup 改走 Workflow，只畫頁面並檢查網址。" },
        { "label": "Stay in Survey", "description": "留在 survey，再量一次用 Agent 工具派出的 mockup，它留下的伺服器在回傳後是否還活著。" },
        { "label": "暫停", "description": "先停在這裡，任務保留在 survey，實測結果已寫進 context.md。" }
      ]
    }
  ],
  "next": "回來後從 survey 的 gate 繼續：決定是否讓主對話開伺服器並進 design。"
}
```
