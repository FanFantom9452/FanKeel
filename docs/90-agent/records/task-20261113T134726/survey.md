> fankeel map — 2343 markdown files, 5 planned, not built, 567 retired, 620 undeclared (HEAD 0c0ba3379)

> fankeel survey — 4115 files, matching: waitingfor, wait.js, live.js
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension
> files whose name matches: lib/live.js, scripts/await.js, scripts/wait.js
> （`waitingFor` 零命中：registry 目前沒有任何「誰在等誰」的欄位。）

- scripts/wait.js:24-93 — 只有 `--path` 模式：每 3 秒重跑 guard 的 `blockers()`，預設 540 秒上限，exit 0 放手、1 找不到 session、3 `still held`；檔頭寫明「什麼都不寫」。
- scripts/wait.js:55-60 — `howLetGo` 已能分辨鄰座是 down、gone 或 released，`--for <id>` 可直接沿用。
- skills/fankeel-land/SKILL.md:105 — 紅燈停的 `通知鄰座` 只送訊息，`next: 等 <id8> 回覆後重跑 suite` 之後沒有任何東西叫醒等待者。
- lib/suite.js:91-115 — `redOwners` 已回傳紅燈測試的 path、行號、鄰座 sessionId 與 host，是等待目標的來源。
- skills/fankeel/SKILL.md:82-90 — 不變式 1 禁止寫別人的條目，所以 `waitingFor` 寫在等待者自己的條目，持有者讀全部條目來顯示。
- scripts/task.js:1413 — `down` 與 `land`（:1755）都不讀別人的條目；hooks/inject.js:246 每次提示都讀全部 active 條目，是持有者看見「有 N 個 session 在等你」的位置。
- tests/wait.test.js:1-30 — `seed()` 建條目再 spawn wait.js，`--for` 的測試照這個模式寫。

## 第三輪：TTL 放在哪裡

你選了仍要 TTL，所以 class 已升成 architectural，route 加上 plan 與 audit。我派了兩個 opus reader（一個看 `isLive` 的呼叫者，一個看歷史），下面每行都已親自打開確認。

結論是 TTL 要做，但不能改 `isLive` 本身，而是在 lib/live.js 新增一個獨立判斷（暫名 `presumedGone`：liveness 是 unknown，而且條目的 `updated` 超過 `registry.isStale` 的 12 小時），只讓會被殭屍卡住或只是顯示用的呼叫者採用。原因是 `isLive` 的「不明就當活著」是刻意的，而且有兩個呼叫者一旦判錯就會出事：

- lib/guard.js:120-130 — 擋檔在 liveness 不明時一律擋，這個方向由 tests/guard.test.js 的 `when liveness cannot be measured, every active claim blocks` 釘住；TTL 進 `isLive` 會讓一個閒置但活著的鄰座失去檔案保護。
- hooks/carry.js:76-81 — 不活且未過期的條目會被當孤兒提供接手；TTL 進 `isLive` 會把活著的 session 交給別人 adopt，違反不變式 1。
- lib/live.js:8-11 — commit 02ad17dfd「liveness read from the process rather than guessed from a timestamp」量過活著的 session 閒置 0.1 到 268.5 小時，時間門檻分不出死活；docs/03-decisions/fankeel-shell.md:44-47 也定了過期只能「軟化」宣告、不寫任何東西。
- docs/90-agent/judgements/2026-11-08-whole-project-migrate.md:121 — 真正的殭屍來源已知一種：條目的 configDir 在本機讀不到時 `runningIds` 回 null，`isLive` 永遠判活（本機 296 筆搬來的條目都是這種）。`presumedGone` 正好涵蓋它，因為那些條目的 `updated` 早就過了 12 小時。

採用 `presumedGone` 的呼叫者：wait.js（新的 exit 碼，例如 4 `presumed gone`，印出 `task.js clear` 指令交給 session 或使用者，不自己當成放手），以及只做顯示的 scripts/task.js:515、hooks/inject.js:258 與 scripts/task.js:389（後兩者要一起改，:378-383 的註解這樣要求）。不採用的是 lib/guard.js、hooks/carry.js 與 lib/suite.js:75（後者已經併用 isStale）。另有一條更根本的槓桿：修 `readLive` 的自檢（lib/live.js:127，例如 child-session 標記的終端找不到自己的 pid 檔），可以讓「不明」少發生；這次列為後續。

- modules: docs/01-guide/development.md — not touched — 只把 wait.js 列在腳本清單，新模式在 design 決定是否補一行
- modules: bench/station-gather.js — not checked
- modules: lib/drift.js — not checked
- modules: docs/01-guide/migrate.md — not checked
- modules: hooks/carry.js — not touched — 刻意不採用 presumedGone，避免把活著的 session 交給 adopt
- modules: hooks/guard.js — not touched — 擋檔方向由 lib/guard.js 決定，不改
- modules: hooks/inject.js — touched
- modules: hooks/leave.js — not checked
- modules: hooks/resume.js — not checked
- modules: hooks/title.js — not checked
- modules: lib/guard.js — not touched — wait.js reuses blockers() as is, and unknown keeps blocking
- modules: lib/serve.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/conversation.js — not checked
- modules: scripts/escape-scan.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/memory-check.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/orient.js — not checked
- modules: scripts/phone.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/tmp-clean.js — not checked
- modules: scripts/tune.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/usage-compare.js — not checked
- modules: scripts/weekly.js — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/relay-cap.js — not checked
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/agentends.js — not checked
- modules: lib/bench.js — not checked
- modules: lib/clear.js — not touched — 仍以 12 小時加 --force 為清除門檻，presumedGone 只印指令
- modules: lib/detail.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/hook.js — not checked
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
- modules: lib/suitelock.js — not checked
- modules: lib/taskcard.js — not checked
- modules: lib/weekly-collect.js — not checked
- modules: scripts/archive.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/docs-audit.js — not checked
- modules: scripts/docs-check.js — not checked
- modules: scripts/docs-move.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/gate-check.js — not checked
- modules: scripts/judge.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/limits-series.js — not checked
- modules: scripts/map.js — not checked
- modules: scripts/onboard.js — not checked
- modules: scripts/residue.js — not checked
- modules: scripts/sessions.js — not checked
- modules: scripts/shelf.js — not checked
- modules: scripts/skills-check.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: scripts/todo.js — not checked
- modules: scripts/upgrade.js — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked

planned, not built: none（五頁 design-intent 與鄰座等待無關）
not found: waitingFor、until-green（suite.js 無此旗標）、任何提出又否決 live.js TTL 的 commit 或文件
unknown: `--until-green` 怎麼判斷 main 轉綠（重跑 suite 太貴，可能改等 main 的 HEAD 前進或等持有者 land），交給 design；今天的殭屍是否也來自 pid 重用（commit 4e53289c4 提到，未讀）；Desktop 刪 session 後行程是否還活著，沒人量過（docs/90-agent/judgements/2026-10-12-deleted-desktop-session.md:100）；tests/guard.test.js 該測試的本體沒有打開。
skipped: 1552 個無宣告樣式的檔案多為 json、html 與授權檔，和本題無關，只報數不派讀者。
users: none — 這是 CLI 外掛，等待器不碰前端
considerations: stops=none; away=n; neighbours=none
class: architectural — 「等鄰座的 session 在鄰座放手或修好紅燈時自己醒來，殭屍鄰座不會讓它永遠等，持有者也看得到有人在等」；lib/live.js 新增的判斷有多個呼叫者，屬於別處依賴的介面。
route: fankeel — route: survey → design → build → verify → land / now: survey → design → plan → build → verify → audit → land

reads:
scripts/wait.js — 要加 `--for`／`--until-green` 與 presumed gone 退出的腳本
lib/live.js:127 — readLive 與 isLive（:139-159），presumedGone 要放在旁邊
lib/guard.js:120 — 為什麼擋檔在不明時要擋，不能動
hooks/carry.js:76 — 為什麼 adopt 不能採用 TTL
scripts/task.js:378 — collisions 與 inject.js:258 必須一起改的理由
lib/suite.js:70 — aliveOthers 與 redOwners，等待目標的來源
skills/fankeel-land/SKILL.md:105 — 紅燈停的 `通知鄰座` 要接上等待器
tests/wait.test.js — 測試寫法

```json gate
{
  "plain": {
    "done": "我照你的選擇把任務升成 architectural，並派兩個 opus reader 查 isLive 的七個呼叫者和它的歷史。",
    "result": "TTL 要做，但我建議做成 live.js 裡獨立的 presumedGone 判斷，因為直接改 isLive 會讓 guard 不再保護閒置的鄰座、讓 carry 把活著的 session 交給別人接手。",
    "decide": "你要決定是否接受 presumedGone 只給 wait.js 和顯示用的呼叫者，guard 與 carry 保持原樣。",
    "risk": "我沒查今天的殭屍是否也來自 pid 重用，也沒量過 Desktop 刪 session 後行程是否還活著，所以 presumedGone 可能漏掉這兩種。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : neighbour waiter，TTL 做成獨立的 presumedGone、guard 與 carry 不動，進 design？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural：presumedGone 只給 wait.js 與顯示用的呼叫者，guard 擋檔和 carry 接手的行為不變。"
        },
        {
          "label": "Stay in Survey",
          "description": "先查 pid 重用與 readLive 自檢失敗多常發生，再決定 TTL 的條件；會多花一輪 reader。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，報告與新 route 都已寫好，下次從這份報告接著進 design。"
        }
      ]
    }
  ],
  "next": "回來後確認 presumedGone 範圍，進 design 定 wait.js --for/--until-green 與 waitingFor"
}
```
