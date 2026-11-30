---
status: design-intent
last_verified: 2026-11-29
task: task-20261129T142248
---

# 盤點後交棒 — 計畫索引

**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

每組各自一份計畫、各自一本 ledger。TODO 條目的 `todo.js done` 一律留到 land 一起關（R6 落地後要附證據），組內不關條目；B 例外，它用 `todo.js amend` 把 eval 數字寫回條目。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `task.js down --reason` | F1 | F2, E | `node scripts/task.js down --session <id> --reason "<字>"` 把字串寫進 registry entry 的 `downReason`（string；沒給則不寫這個鍵） |
| `downAt` | F1 | F2, L |  `task.js down` 寫進 registry entry 的 ISO 時間字串；沒有 land 紀錄時卡片最後一站在這個時間結束 |
| `record.js` 寫卡時機 | F1 | E, F2 | `task.js down` 每次都呼叫 `scripts/record.js` 的 `fileClosing(root, sessionId, data)`（現有函式，:767），不再限 land 站；當下存在的 `land.md` 一併複製進 `docs/90-agent/records/task-<started>/` |
| `lib/redocount.js` | F3 | F2, M | `redoCount(root, data) → { n: number, by: 'stays' \| 'moves' } \| null`；路線沒有 design 回 `null`；`by: 'stays'` 是對話紀錄裡 design 站選 `Stay in Design` 的次數，`'moves'` 是 registry `moves` 退回 design 的次數 |
| card.md 卡頭 | F2 | I, E | 標題下第一行 `狀態：已收尾` \| `狀態：停在 <stage>` \| `狀態：收尾沒記錄`；不是已收尾時下一行 `停下原因：<downReason 或 沒寫原因>`，再下一行 `最後一題：<header>→<picked>` |
| card.md `## 做到了沒` | F2 | I, M | 每列 `- R<n>｜<有實跑\|只有 commit\|沒做\|劃掉>｜<承諾原文>｜<證據路徑或 sha 或劃掉原因>`；證據路徑一律 repo 相對（例 `docs/90-agent/records/task-<stamp>/verify.md`），sha 是 9 碼，從 `Covers:` 推得的加 ` (Covers)`；沒有 R 的任務整節只有一行 `這個任務沒有列出承諾` |
| card.md `## 還欠` | F2 | I | 每列 `- <你\|agent>｜<內容>｜<連結>`，連結只用四種：TODO id、`gate`（或以「關卡」結尾的字）、`[字](#/…)`、repo 相對檔案路徑，沒有就寫 `無`；沒有時一行 `沒有還欠` |
| card.md 設計重來 | F2 | I | `## 各站` 表下、收尾距離旁一行 `設計重來：<n> 次（<停留\|退回>）`；`redoCount` 回 null 時不印 |
| `todo.js done` 證據旗標 | D | land | `node scripts/todo.js done <id> --ran <檔>`（檔內是驗收指令這次的輸出）或 `--user "<原話>"`；只給 sha 時 exit 1，訊息 `todo done: <id> 只有 sha，要 --ran 或 --user` |
| `.fankeel/build/task-20261129T142248/sha-only.md` | D | land | 每列 `- <id>｜<重跑:過\|重跑:不過→reopen\|重跑:不過→reopen被擋\|沒有可重跑測試>｜<測試指令或 無>` |
| `.fankeel/build/task-20261129T142248/stalled.md` | E | land | 每列 `- task-<stamp>｜<補卡\|有未併 commit <n> 個 <branch>\|判不出>` |
| `<stage>-answer.md` 追加格式 | N | F3, land |  每題一段：`## <ISO 時間> <header>`、`question: <題目>`、`options: <label>｜<label>…`、`picked: <label>`、`by: user\|handover\|away\|preanswer`；舊的單段檔照舊讀得出 |
| `BACKGROUNDED`（`lib/handoff.js`） | N | L | N 不改這個 regex 與它比對的字；L 照現有原文抄進 Task 2 |
| `agentTranscript`（`lib/handoff.js`） | N | A | N 不改簽名與行為 |
| `dirFor`、`answeredOf`、`handoffPath`（`lib/handoff.js`） | N | G1, F2 | N 不改簽名；`answeredOf` 改讀 `readAnswer` 後回傳形狀不變 |
| `reqsOf`（`lib/plantasks.js`） | B | F2 | B 只改行號引用，不改 `reqsOf` |
| `threadOf`（`lib/thread.js`） | J2 | F2 | J2 只加缺數一致的修正，不改 `threadOf` 的簽名與回傳形狀 |
| tests/down-card.test.js 卡頭斷言 | F1 | F2 | F1 把 :54、:84 的 `/^land: not recorded$/m` 改成 `/^(land: not recorded\|狀態：收尾沒記錄)$/m`，F2 落地前後都綠 |
| `readAnswer(file)`（`lib/handoff.js`） | N | I, F3 | 回答案檔最後一個 `~~~json answer` 區塊解析出的物件；舊的整檔 JSON 照讀；沒有檔回 `null` |
| `gateHistory(root, data)`（`lib/handoff.js`） | N | I | 回 `[{ at, stage, header, question, picked, by, report }]`，新到舊；`report` 是 repo 相對路徑或 `null` |
| `docs/90-agent/reports/verify-split-eval.md` | G2 | land | 同 design-split-eval.md 的形狀，另加 `verify:` 行；inject-9 的 amend 留給 land |
| `parseCardMd`（`lib/gatepage.js`） | I | F2 | F2 不改 lib/gatepage.js；I 照本表的卡格式解析，F2 寫出的卡要對得上本表 |
| `mainRed(root)`（`lib/mainred.js`） | G2 | N | 回 `{ red, tests, at, sha, task, current } | null`（`current`：該 sha 是否仍是 HEAD，git 說不出時 `null`）；N 在 lib/station.js 的狀態 JSON 加 `mainRed` 欄（呼叫它，失敗給 `null`）；畫在 station 頁面留給 land 後另開的 station 任務 |
| `lib/taskcard.js` | F2 | E, F1 | E、F1 只呼叫 `cardMd`／`fileClosing` 現有簽名；F2 改的是卡的內容 |
| `scripts/residue.js` | G1 | E | E 只讀它的掃描結果，不改 |
| `scripts/land.js` | G1 | F1, G2 | F1、G2 只讀；G1 改 merge／release 之後照新行為 |
| `scripts/docs-check.js` | O | D | D 只讀它的檢查清單，不改 |
| `tests/land-gaps.test.js` | G2 | G1 | G1 落地後 G2 再改這個測試；G1 不碰它 |
| `tests/skill-size.test.js` | B | G2 | G2 只讀 cap；verify 拆了之後的 cap 調降在 land 做 |
| `.fankeel/render.json` | K | I, J1 | K 加 `work-card` 頁與 28901 origin；I、J1 只讀 |
| `tests/blocks.test.js` | G2 | J1 | J1 刪 cover 行後跑它；G2 才改它 |
| `station-ui/src/v3/task/GatePage.tsx` | J1 | J2 | J1 刪掉；J2 Task 3 只檢查它已不在 |
| `station-ui/src/v3/home/Home.tsx` | J1 | J2 | J1 刪掉；J2 Task 3 只檢查它已不在 |
| `docs/90-agent/reference/todo.md` | D | M | M 只讀 |
| `station-ui/src/components/GatePage.test.tsx` | J1 | N | J1 刪 v3 案；N 只讀 |
| `scripts/station.js` | G2 | N | G2 加 `main-red` 與 `history: d.history`；N 只讀 |
| `[data-block="card-status"][data-state="stopped"]`（work-card 頁的 `ready`） | K | I | I 的 TaskCard 卡頭畫 `data-block="card-status"`，停下的任務帶 `data-state="stopped"`；K 照這個選擇器寫 render.json |
| `assets/station-v3/app.js` | J2 | I | I Task 3 的 `npm --prefix station-ui run build` 會改寫它；I 用 `git checkout -- assets/station-v3` 還原、不 commit，J2 Task 3 重建後才提交 |
| `verdict:` 行（verify-split-eval.md 裡抄的那行） | G2 | B | G2 原樣抄 B 的 `verdict:` 行；B 不讀 G2 的報告 |
| `docs/90-agent/reports/design-split-eval.md` | B | G2 | frontmatter 之後兩行（用 `/^before: /m` 讀） `before: <sha> pass <n> fail <m>`、`after: <sha> pass <n> fail <m>`，第三行 `verdict: split-ok` 或 `verdict: stop` |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A guard | [2026-11-29-handoff-sweep-a-guard.md](2026-11-29-handoff-sweep-a-guard.md) | §1 R1 | `hooks/guard.js`, `tests/mockup-read-guard.test.js` | 150 | none | none |
| B eval | [2026-11-29-handoff-sweep-b-eval.md](2026-11-29-handoff-sweep-b-eval.md) | §1 R2, R3（plan 站） | `skills/fankeel-plan/`, `docs/90-agent/reports/design-split-eval.md`, `docs/90-agent/todo/inject-8.md`, `docs/90-agent/todo/inject-9.md`, `tests/skill-size.test.js`, `tests/plan-skill-caps.test.js`, `tests/planindex-fields.test.js`, `tests/plan-planner-notes.test.js`, `tests/planindex.test.js`, `tests/plan-planner.test.js`, `agents/fankeel-planner.md`, `lib/plantasks.js` | 200 | `docs/90-agent/reports/design-split-eval.md` | A |
| C segment | [2026-11-29-handoff-sweep-c-segment.md](2026-11-29-handoff-sweep-c-segment.md) | §1 R4, R5 | `lib/stages.js`, `skills/registry.json`, `tests/stages-branch.test.js`, `tests/inject-segment.test.js`, `lib/render.js`, `tests/render.test.js`, `docs/90-agent/reference/enforcement.md`, `skills/fankeel-survey/SKILL.md` | 300 | none | none |
| D todo | [2026-11-29-handoff-sweep-d-todo.md](2026-11-29-handoff-sweep-d-todo.md) | §2 R6, R7 | `scripts/todo.js`, `docs/90-agent/reference/todo.md`, `scripts/sha-only.js`, `tests/todo-done-evidence.test.js`, `tests/sha-only.test.js`, `docs/90-agent/todo/`, `tests/todo-done-verify.test.js`, `tests/todo-done-forged.test.js`, `tests/todo-files.test.js`, `lib/todolint.js` | 400 | `todo.js done` 證據旗標, `sha-only.md` | none |
| E stalled | [2026-11-29-handoff-sweep-e-stalled.md](2026-11-29-handoff-sweep-e-stalled.md) | §2 R8 | `scripts/stalled.js`, `tests/stalled.test.js` | 200 | `stalled.md` | F1, F2 |
| F1 down | [2026-11-29-handoff-sweep-f1-down.md](2026-11-29-handoff-sweep-f1-down.md) | §3 R13, R9（`--reason`）；§4 R16（foundRefusal） | `scripts/task.js`, `scripts/record.js`, `tests/down-card.test.js`, `tests/found-refusal-worktree.test.js` | 300 | `task.js down --reason`, `record.js` 寫卡時機 | none |
| F2 card | [2026-11-29-handoff-sweep-f2-card.md](2026-11-29-handoff-sweep-f2-card.md) | §3 R9（卡頭）, R10, R11, R14 | `lib/taskcard.js`, `tests/task-card-schema.test.js`, `tests/task-card-promises.test.js`, `docs/90-agent/reference/task-card.md`, `docs/02-architecture/users.md`, `tests/card-md.test.js`, `tests/card-route-e2e.test.js` | 500 | card.md 卡頭、`## 做到了沒`、`## 還欠`、設計重來 | F1, F3 |
| F3 redo | [2026-11-29-handoff-sweep-f3-redo.md](2026-11-29-handoff-sweep-f3-redo.md) | §3 R12 | `lib/redocount.js`, `tests/redocount.test.js`, `docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md` | 200 | `lib/redocount.js` | none |
| G1 land | [2026-11-29-handoff-sweep-g1-land.md](2026-11-29-handoff-sweep-g1-land.md) | §4 R16（land.js）, R17 目標 1 | `scripts/land.js`, `scripts/residue.js`, `tests/land-untracked-clash.test.js`, `tests/land-tracked-tests.test.js` | 300 | none | none |
| G2 verify | [2026-11-29-handoff-sweep-g2-verify.md](2026-11-29-handoff-sweep-g2-verify.md) | §4 R17 目標 2–4；§1 R3（verify 站） | `skills/fankeel-verify/`, `skills/fankeel-audit/SKILL.md`, `scripts/station.js`, `tests/main-red.test.js`, `docs/90-agent/records/2026-11-28-land-test-gaps.md`, `docs/90-agent/reports/verify-split-eval.md`, `lib/mainred.js`, `tests/station-detail-history.test.js`, `tests/land-gaps.test.js`, `docs/90-agent/reference/station.md`, `tests/station-doc.test.js`, `tests/mockup-match.test.js`, `tests/render-preflight.test.js`, `tests/render-quality.test.js`, `tests/render-reviewer-layout.test.js`, `tests/render-walk.test.js`, `tests/blocks.test.js`, `tests/skills.test.js`, `tests/render-json-repo.test.js` | 400 | none | B, G1 |
| I card-ui | [2026-11-29-handoff-sweep-i-card-ui.md](2026-11-29-handoff-sweep-i-card-ui.md) | §3 R15 | `station-ui/src/components/Work.tsx`, `station-ui/src/components/Session.tsx`, `lib/gatepage.js`, `tests/gatepage-records.test.js`, `docs/90-agent/records/task-20261129T142248/mockup.html`, `station-ui/src/components/Work.css`, `station-ui/src/components/Work.test.tsx`, `station-ui/src/components/Session.test.tsx`, `assets/station-v2/`, `tests/fixtures/station-card/` | 600 | none | F2, N, J1, J2 |
| J1 pm-detail | [2026-11-29-handoff-sweep-j1-pm-detail.md](2026-11-29-handoff-sweep-j1-pm-detail.md) | §5 R18（詳情頭行多分隔點＋程式跳轉捲整頁、全文沒渲染表格、舊首頁閘門頁到不了） | `station-ui/src/v3/pm/Detail.tsx`, `station-ui/src/v3/pm/shell.css`, `station-ui/src/v3/pm/Detail-head.test.tsx`, `station-ui/src/v3/pm/jump.test.tsx`, `station-ui/src/v3/pm/report-table.test.tsx`, `station-ui/src/v3/task/`, `station-ui/src/v3/home/`, `station-ui/src/v3/render-fixes2.test.tsx`, `station-ui/src/components/GatePage.test.tsx`, `tests/v3-dead-pages.test.js` | 600 | none | none |
| J2 pm-tasks | [2026-11-29-handoff-sweep-j2-pm-tasks.md](2026-11-29-handoff-sweep-j2-pm-tasks.md) | §5 R18（任務表列沒有時間、Escape 連關更多選單、缺數和詳情不同、四個分頁沒有數量） | `station-ui/src/v3/pm/Tasks.tsx`, `station-ui/src/v3/pm/Shell.tsx`, `station-ui/src/v3/pm/Tasks-age.test.tsx`, `station-ui/src/v3/pm/escape-layers.test.tsx`, `lib/station-v3-tasks.js`, `tests/station-v3-task-updated.test.js`, `lib/thread.js`, `tests/thread-gap-agree.test.js`, `assets/station-v3/` | 400 | none | none |
| K pane | [2026-11-29-handoff-sweep-k-pane.md](2026-11-29-handoff-sweep-k-pane.md) | §5 R19, R20；R18 全文沒渲染表格的 render.json 兩頁 | `scripts/ledger.js`, `hooks/pane-status.ts`, `hooks/pane.ts`, `tests/pane-build-progress.test.js`, `.fankeel/render.json`, `tests/pane-todo-press.test.js`, `tests/pm-gate-render-rows.test.js`, `agents/fankeel-render-reviewer.md` | 400 | none | none |
| L versions | [2026-11-29-handoff-sweep-l-versions.md](2026-11-29-handoff-sweep-l-versions.md) | §5 R21；registry.md 補 `downReason`、`downAt` 兩鍵 | `hooks/agent-end.js`, `hooks/title.js`, `hooks/pane-agents.ts`, `docs/90-agent/reference/registry.md`, `docs/90-agent/reference/subagents.md` | 100 | none | F1 |
| M scenes | [2026-11-29-handoff-sweep-m-scenes.md](2026-11-29-handoff-sweep-m-scenes.md) | §5 R22 | `docs/90-agent/reports/design-scene-trial.md`, `docs/90-agent/todo/design-32.md` | 100 | none | F2, F3 |
| N gates | [2026-11-29-handoff-sweep-n-gates.md](2026-11-29-handoff-sweep-n-gates.md) | §6 R23 | `lib/handoff.js`, `station-ui/src/components/GatePage.tsx`, `tests/gate-history.test.js`, `station-ui/src/components/GatePage-history.test.tsx`, `lib/station.js`, `lib/station-v3-card.js`, `tests/station-remote.test.js`, `tests/resume.test.js`, `tests/resume-board-changes.test.js` | 500 | `<stage>-answer.md` 追加格式、`readAnswer`、`gateHistory` | none |
| O comments | [2026-11-29-handoff-sweep-o-comments.md](2026-11-29-handoff-sweep-o-comments.md) | §7 R24 | `scripts/comment-refs.js`, `tests/comment-refs.test.js`, `scripts/docs-check.js`, `scripts/docs-audit.js`, `agents/fankeel-implementer.md` | 300 | none | none |

build order: A, C, D, F1, F3, G1, J1, J2, K, N, O; B 等 A, F2 等 F1 F3; G2 等 B G1, I 等 F2 N J1 J2, J2 Task 3 等 J1, K Task 3 等 I Task 3（bundle 有 `card-status` 才加 render.json 兩列）, I Task 3 第 5 步拍圖留到 verify, E 等 F2, M 等 F2 F3, L 等 F1
