> fankeel map — 2688 markdown files, 5 planned, not built, 632 retired, 826 undeclared (HEAD 5f8b4397f)

> fankeel survey — 4275 files, matching: workflow, inflight, dispatch.workflow
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: lib/plantasks.js:540 workflowScript, scripts/ledger.js:771 workflowFile, lib/handoff.js:773 workflowOf, lib/profile.js:325 parseInflight, :333 inflightOf（另 13 筆未列）
> documentation: docs/01-guide/design.md:192 多個 Agent 與 Workflow 的差別

結論先說：`dispatch.workflow` 這個 profile 鍵本身打不開 Workflow，因為宿主只認五種開法，而且只有主對話能呼叫它。所以開關要做的事，是讓 skill 文字在開關打開時叫主對話跑 Workflow，brain 則寫好 script 交給主對話跑，像 build 現在的做法。

- docs/90-agent/reference/subagents.md:243 — Workflow 只在五種情況下開：prompt 有 `ultracode`、session 開了 ultracode、使用者親口要求、使用者叫起的 skill 文字要求、或指名已存的 workflow。profile 鍵不在其中。
- lib/render.js:738 — brain 的 brief 寫死「You cannot run Workflow」，並且只用 `dispatch.inflight` 限制一次回應派出幾個 Agent。
- lib/plantasks.js:530 — 產生的 workflow script 只有 `pipeline(TASKS, implement, review)` 一處扇出，沒有同時數上限；要套用 `dispatch.inflight`，script 得自己分批。
- scripts/ledger.js:304 — brain 跑 build 時，`groups` 把 `workflow` 降成 `agents`（1b091fed7）；之後 `workflow --group` 改由主對話跑（`scripts/await.js:175`、`lib/handoff.js:773`）。這是 workflow-1 的結論：沒有拿掉 Workflow，而是交給主對話跑。
- hooks/dispatch-gate.js:185 — 這個 hook 讀 `dispatch.inflight`，只數一次回應裡的 Agent 呼叫，超過就問使用者，不擋；Workflow 裡跑的 agent 它數不到。
- skills/fankeel-survey/SKILL.md:215、skills/fankeel-verify/SKILL.md:221、skills/fankeel-audit/SKILL.md:250 — 這三份 skill 早就寫「one workflow」或「where the host opens it, the chain is one workflow」，只是沒有東西真的打開 Workflow。
- 適合一次跑完再回報的扇出：survey 的 reader 扇出、verify 的 verifier 與 adversary、audit 的 reader 與 reviewer、judge 的 reader、design 第一張之後的 mockup。不適合的是 build 的實作加每個 task 的 commit、plan 的寫手接審查，因為派出的人要逐一回應每個結果。
- lib/profile.js:122 — 布林鍵的寫法跟 `init.skip` 一樣；docs/01-guide/profile.md 由 `scripts/profile-table.js` 產生，`tests/profile-table.test.js:13` 會檢查兩者一致。

- modules: lib/stages.js — touched — 注入 survey 與 verify 的「one workflow」規則
- modules: scripts/await.js — touched — 主對話開 Workflow 的那一行
- modules: hooks/brief.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not touched — 只讀 preanswer.rules
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/stop.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/localdir.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/onboard.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/station.js — not touched — 它的 inflightOf 讀的是 registry，不是 profile
- modules: scripts/commit.js — not checked
- modules: scripts/compact-window.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-audit/SKILL.md — touched — 第 250 行寫 one workflow
- modules: skills/fankeel-build/SKILL.md — touched — 第 322-335 行是 workflow 組的流程
- modules: skills/fankeel/SKILL.md — touched — 第 546 行指向 Workflow 的開法
- modules: hooks/agent-end.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/carry.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: scripts/task.js — not checked
- modules: agents/fankeel-brain.md — touched — 第 134 與 165 行說 brain 不能叫 Workflow
- modules: agents/fankeel-fixer.md — not checked
- modules: agents/fankeel-judge.md — touched — 第 31 行的 reader 扇出
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-reader.md — not checked
- modules: agents/fankeel-reviewer.md — not checked
- modules: lib/planindex.js — not checked
- modules: scripts/suite.js — not checked
- modules: docs/01-guide/design.md — touched — 第 192 行講 Agent 與 Workflow 的差別
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-planner.md — not checked
- modules: skills/fankeel-verify/SKILL.md — touched — 第 221 行寫 one workflow
- modules: docs/01-guide/what-runs.md — not checked
- modules: scripts/land.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/profile-table.js — not touched — 只是產生表格
- modules: scripts/station.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/profile.md — touched — 由 profile-table.js 重新產生
- modules: skills/fankeel-init/SKILL.md — not checked

planned, not built: 有 5 頁，沒有一頁和這件事有關
not found: 整個 repo 都找不到 `dispatch.workflow`，也沒有任何 TODO 批次扇出的程式（沒有 skills/fankeel-todo）
unknown: 「使用者叫起的 skill 文字依 profile 叫它跑 Workflow」算不算宿主的第四種開法，讀文件判斷不了，要在 design 實測
skipped: 1576 個檔的副檔名沒有宣告樣式（json、html、yml 這類），掃描器不會打開，所以 Workflow 宣告式的 schema 也沒讀到；有 1 個檔超過大小上限
users: none — 改的是派工規則，不是畫面
considerations: stops=none; away=n; neighbours=192385dd（另一個 session 正在處理 profile-priority 判決，會碰到 hook 讀 profile 的優先順序）
branch: main，沒有領先也沒有落後
class: architectural — 改的是 brain 與主對話之間的交接介面，加上產生 script 的格式，所以落在 architectural
route: unchanged

reads:
docs/90-agent/reference/subagents.md — 第 243 行列出 Workflow 的五種開法，第 370-395 行講 plan 的 workflow 組
lib/render.js — 第 738 行是 brain brief 裡 Workflow 與 inflight 那一句
lib/plantasks.js — 第 500-545 行是 buildRun 與 workflowScript，上限要加在這裡
scripts/ledger.js — 第 285-305 行，brain 跑 build 時 groups 怎麼降級
lib/handoff.js — 第 773 行 workflowOf，brain 交出 script 的路徑
scripts/await.js — 第 175 行，主對話開 Workflow 並把結果傳回 brain
lib/profile.js — 第 37 與 122 行，新鍵照這兩行的格式加
docs/90-agent/todo/workflow-2.md — 這件事的完成條件

```json gate
{
  "plain": {
    "done": "我派三個 reader 讀了 Workflow 的開法、dispatch.inflight 的讀取處和各 stage 的扇出，每一行引用都親自打開核對過。",
    "result": "profile 鍵本身打不開 Workflow，因為只有主對話能叫它，所以 brain 要寫 script 交給主對話跑；script 也得自己分批，才守得住 dispatch.inflight。",
    "decide": "要不要以 architectural 類進 design，在那裡實測宿主認不認「skill 文字依 profile 叫它跑」。",
    "risk": "宿主可能不把 profile 驅動的 skill 文字當成開法；Workflow 的宣告式 schema 沒讀到，所以分批寫法還沒確認。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : dispatch.workflow 開關，以 architectural 類進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 類與六站路線。design 先實測宿主認不認 profile 觸發的 skill 文字，再定哪些扇出改走 Workflow、怎麼分批。"
        },
        {
          "label": "Stay in Survey",
          "description": "類別或範圍要改時選這個，例如只做主對話自己的扇出、先不管 brain 交 script。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，報告留著，回來之後從 design 接著做。"
        }
      ]
    }
  ],
  "next": "回來後選 Go to Design，先實測宿主是否接受 profile 觸發的 Workflow。"
}
```
