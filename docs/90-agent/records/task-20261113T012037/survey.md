# survey：gate 一次寫對

> fankeel map — 2278 markdown files, 5 planned, not built, 552 retired, 575 undeclared（HEAD a85fd6073）

> fankeel survey — 4100 files, matching: updatedinput, systemmessage, plainunprinted, waitforplain, intercepts, gateproblem
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension
> declarations: hooks/gate.js:401 waitForPlain, hooks/gate.js:415 plainUnprinted, lib/handoff.js:574 gateProblems, scripts/sessions.js:181 interceptsReport, lib/intercepts.js:12 DECISIONS, lib/station.js:518 interceptsOf

判決引用的行號在本 worktree（a85fd6073）全部仍對得上，所以 design 可以直接沿用判決的定位。下面每一行是我親自打開核對過的。

- hooks/gate.js:390 — `saidThisTurn` 只收 `type === 'text'` 的區塊（判決 B 的根據）。
- hooks/gate.js:415-430 — `plainUnprinted`，:423 同一段 plain 只退一次，:430 是退件文字（intercepts 規則 `plain-unprinted`）。
- hooks/gate.js:573 與 :680 — `plainUnprinted` 有兩個呼叫點：session 自己打的 gate，以及 controlled 站逐字相符的 gate。兩處都要改。
- hooks/gate.js:543-550 — 報告檔沒有 `json gate` 區塊就先 return；:553-561 的 gate-19 格式檢查只取第一個錯（`formatProblem`），這就是要改成一次列完的地方。
- hooks/gate.js:597-603 — controlled 站的 `gateErrors` 已經用 `Also` 一次列出全部錯，可當 (3) 的範本。
- hooks/gate.js:636-641 — 「看起來是抄 json gate 卻抄走樣」的退件（`not-word-for-word`），(2) 的代送點。
- hooks/gate.js:293-300 — 監控站代答時已經送出 `permissionDecision: 'allow'` 加 `updatedInput {answers}`；代送題目必須和它合併，不能互相蓋掉。
- hooks/gate.js:309-313 — `gate.away` 的 ask 模式早已用不帶 `permissionDecision` 的 `updatedInput` 在題目後面加一題，所以「改寫 questions」在本專案有現成用法。
- hooks/gate.js:21-27 — 註解記載先前實測「只回 updatedInput 時使用者仍能選」，替換機制在 66641c65b（2026-09-24）拿掉，理由是 controller 會自己逐字抄。
- hooks/title.js:6-8 — 2.1.284 實測不帶 `permissionDecision` 的 `updatedInput` 會生效（Agent 工具上）。
- lib/handoff.js:340 — option one 用分大小寫的 `startsWith('Go to ' + stageWord(next))` 檢查；:337-353 是 `formatProblems` 的尾段，:356 的 `formatProblem` 只回第一個。
- lib/handoff.js:259-262 — 註解說明 `MAX_LABEL_WIDTH` 是為舊的替換機制設的，已移除；恢復代送時要重新想 label 寬度。
- lib/stages.js:125 — `ALWAYS[0]` 寫 `{{NEXT}} — \`Go to\` it`，lib/render.js:167 把 `{{NEXT}}` 代成小寫 stage id；lib/render.js:719 給 stage agent 的 brief 則是字面的 `Go to Plan`。
- lib/intercepts.js:12 — `DECISIONS` 只有 deny、ask、block、queued、answered，沒有「放行」；:130-148 的 `RULES` 用退件文字比對出規則名。
- lib/intercepts.js:59-91 與 lib/station.js:518、lib/taskcard.js:13 — 監控站和任務卡都讀 `summary().total`，所以放行紀錄若直接寫進同一個日誌，攔截次數會被灌大。design 要決定放行另記一個 decision 並從 total 排除，或另開檔。
- lib/hook.js:92-116 — `intercept(rule, decision, extra)` 已經匯出，`refuse()` 用它記 deny；放行可以直接呼叫它。
- scripts/sessions.js:181-192 — `--intercepts` 依 hook 與規則分組印次數，目前算不出首次通過率。
- skills/fankeel/SKILL.md:187（option 1 列，`Go to <Next>`）與 :461（「session 先印四行」）、docs/90-agent/reference/enforcement.md:96（「同一則訊息印出，300ms 重讀」）— 三處規則文字都要跟著改。
- 相關測試：tests/gate-plain.test.js（:157 200ms 後才寫入、:200 退一次後放行）、tests/gate-format.test.js、tests/gate-problems.test.js、tests/intercepts.test.js:104、tests/sessions-intercepts.test.js:20-27、tests/away-leaving.test.js、tests/gate.test.js。

網路查證表（research-hook-capabilities.md:13）寫明 AskUserQuestion 的 `updatedInput` 官方只配 `allow` 用來代答，不帶 `permissionDecision` 時 auto 模式可能拒絕；改寫後視窗是否顯示新題目、`systemMessage` 顯示在哪裡，官方都沒寫。所以 build 第一步的實測是這個任務的關鍵前提。

planned, not built: none（這一區沒有 design-intent 頁）
not found: 沒有既存的「放行」紀錄或首次通過率計算；試過 `pass`、`allow`、`firstTry` 的意思，intercepts 與 sessions.js 都沒有
unknown: 現行 Claude Code 上 AskUserQuestion 的 `updatedInput` 改寫後視窗顯示哪一版、`systemMessage` 的位置，要 build 第一步實測；PostToolUse 的 `tool_input` 是改寫前還是改寫後（hooks/resume.js:58 自己也標註未驗證），會影響 resume.js 記錄答案
skipped: 1552 個沒有宣告樣式的檔案多半是 json、html 與授權檔，和 hook 邏輯無關，所以沒有派 reader；1 個超過大小上限的檔案沒有打開
users: none — fankeel 是 Claude Code 外掛，監控站頁面這次不改
considerations: stops=none; away=n; neighbours=survey.js --neighbours（62 個，列在下方）
class: architectural — 這次把 hook 從「只驗不換」改回「代送」，是 controller 與 stage agent 依賴的介面；intercepts 日誌的格式也有監控站和任務卡在讀。歷史已由判決查過（66641c65b），所以我沒有另派 history reader。
route: unchanged（survey → design → plan → build → verify → audit → land）

- modules: hooks/resume.js — touched — 讀 PostToolUse 的 `tool_input.questions` 記答案，代送後要確認讀到哪一版
- modules: lib/station.js — touched — 讀 intercepts total，放行紀錄不可灌大攔截數
- modules: lib/taskcard.js — touched — 同樣讀 intercepts total
- modules: lib/plain.js — touched — `plainLines` 產生 hook 要印的四行
- modules: lib/render.js — touched — `{{NEXT}}` 代入小寫 stage id 的地方
- modules: skills/fankeel/SKILL.md — touched — :187 與 :461 的 gate 規則
- modules: docs/01-guide/what-runs.md — touched — :20 描述 gate.js 做什麼，要補「代印四行、代送題目」
- modules: hooks/gate-write.js — not touched — 只管 stage agent 寫交接檔，不參與提問
- modules: agents/fankeel-brain.md — not touched — gate 格式由 brief 帶入，本檔只寫原則
- modules: docs/01-guide/profile.md — not touched — 只引用 plain-language 頁
- modules: skills/fankeel-survey/SKILL.md — not touched — 只講 patrol 報告的退件
- modules: skills/fankeel-verify/SKILL.md — not touched — 只引用 handoff 檢查
- modules: hooks/dispatch-gate.js — not touched — 管 Agent 派送，不碰 AskUserQuestion
- modules: hooks/guard.js — not touched — 不碰 AskUserQuestion
- modules: lib/guard.js — not touched — 不碰 gate
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/inject.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/scratch.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/suite.js — not checked
- modules: lib/todo.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: scripts/flows.js — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: hooks/carry.js — not checked
- modules: hooks/leave.js — not checked
- modules: hooks/relay-cap.js — not checked
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/sensitive.js — not checked

reads:
F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-13-gate-first-try.md — 判決全文與 pick（在 main checkout，未 commit）
F:/ymlab/fankeel/.fankeel/build/task-20261113T004522/scratch/research-hook-capabilities.md — updatedInput 與 systemMessage 的官方說法和缺口
hooks/gate.js — 290-320 代答與 away 改寫，415-430 plainUnprinted，530-700 兩條 gate 路徑
lib/handoff.js — 320-360 formatProblems 與 option one 檢查
lib/intercepts.js — DECISIONS、RULES、summary 的 total
lib/hook.js — 89-118 intercept 與 refuse
scripts/sessions.js — 181-192 interceptsReport
tests/gate-plain.test.js — 現行四行退件的測試，改完要改寫

```json gate
{
  "plain": {
    "done": "我核對了判決引用的行號，也找出現有的 updatedInput 用法、intercepts 結構和相關測試。",
    "result": "判決的行號在這個 worktree 全部對得上；away 模式已經在用 updatedInput 改題目，但放行紀錄會灌大監控站的攔截數。",
    "decide": "你要決定是否照 architectural 七站走，進 design 把四件改動設計出來。",
    "risk": "改寫後視窗顯示哪一版、systemMessage 印在哪，我都沒實測，所以要等 build 第一步在 Claude Code 上試過才知道。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : gate 一次寫對，照 architectural 七站進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 分類，design 依判決設計四件改動，並把放行紀錄與攔截數分開記。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 再查一件事，例如 resume.js 收到的是改寫前還是改寫後的題目。"
        },
        {
          "label": "暫停 Survey",
          "description": "先停在這裡，next 會寫成「從 design 接手 gate 一次寫對」。"
        }
      ]
    }
  ],
  "next": "從 design 接手 gate 一次寫對：四行由 hook 印、代送題目、一次列完、記放行"
}
```
