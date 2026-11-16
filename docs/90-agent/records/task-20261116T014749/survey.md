# Survey：fankeel 任務在 Desktop 與 CLI 都記下真正在用的帳號

> fankeel map — 2642 markdown files, 5 planned, not built, 625 retired, 803 undeclared（HEAD d4206c369）

> fankeel survey — 4252 files, matching: accountof, accountofhost, accountfor, claude_code_account_uuid, sevenresets, seenwith
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: hooks/pane-limits.ts:60 accountOf · hooks/pane.ts:167 accountFor · lib/desktop.js:77 accountOfHost · lib/live.js:214 accountOf · lib/station.js:566 accountFor

結論：你這兩次在關卡上追加的要求都接得上現有程式。5h 與 7d 的變化已經在記：`hooks/pane.ts` 的 `recordLimits` 在任務進行中每次百分比變動就寫一列，Desktop session 也會寫（本 session 的 limits 檔就有一列 7d 54%、週五重置）。缺的是帳號標記：每列只抄 `.claude.json`，不是 session 真正在用的帳號。所以 design 要做的是每列記「當前帳號」（Desktop 讀環境變數），Desktop 登入帳號與 CLI 帳號不同時兩個都記，查不到就留空；registry 也改成記當前帳號並保留換帳號歷史。花費頁本來就能依重置時間取暱稱，再把重置時間和 uuid 連起來，一次取名就全站生效。

- lib/registry.js:542 — `touch` 只在 entry 還沒有 `account` 時寫入，之後再也不看，所以 CLI 中途 `/logout` 換帳號不會留下任何紀錄。
- lib/live.js:260 — `sightOf` 的帳號查法是 Desktop 分頁查 `desktop.accountOfHost`，否則讀 `.claude.json`；沒有任何程式碼讀 `CLAUDE_CODE_ACCOUNT_UUID`（全 lib/hooks/scripts grep 為零）。
- hooks/pane.ts:186 — `recordLimits` 在任務進行中、5h 或 7d 百分比或階段變動時寫一列 `{at, five, fiveResets, seven, sevenResets, account}` 到 `.fankeel/build/limits/<session>.jsonl`，Desktop 與 CLI 都會跑。
- hooks/pane.ts:167 — `accountFor` 為 limits 列標帳號時只讀 config dir 或家目錄的 `.claude.json`，也就是這台機器 CLI 最後登入的帳號。
- lib/quota.js:164 — `accountsOf` 以 `resetKey(sevenResets)`（星期加 HH:MM）分帳號，重置時間和 uuid 不一致時以重置為準；`seenWith` 卻把所有標了 uuid 的列都算進去，標錯的也算。
- docs/90-agent/reference/registry.md:720 — 文件契約寫明 `account` 是「第一次執行時的帳號，寫一次永不取代」，改成會變動或加歷史就要改這段。
- lib/station.js:566 — 站台卡片的帳號優先取 registry 的 `data.account`（647 行），其次 Desktop 對照，再其次 `.claude.json`。
- assets/station/days-page.js:663 — 花費頁已經能在站台上依 7d 重置時間替帳號取名（`saveName` 寫進機器層 `station.accounts`），但頁面沒有顯示這個重置時間對應哪個 uuid。
- assets/station/live-page.js:134 — 進行中頁與手機的帳號標記用 uuid 前 8 碼取名，頁面上不能改，只提示去 profile 設定。
- lib/profile.js:65 — 同一個 `station.accounts` 裡有兩種互不相通的鍵：重置時間給花費頁，uuid 前 8 碼給進行中頁，所以同一個帳號要取兩次名。
- docs/01-guide/station.md:100 — `station.accounts` 已能用 uuid 前 8 碼或重置鍵取名，例如 `4 12:00=工作;1e4feb89=研究室`。

- modules: assets/station/days-page.js — touched
- modules: assets/station/live-page.js — touched
- modules: lib/profile.js — touched — station.accounts 的鍵規則
- modules: lib/localdir.js — not checked
- modules: lib/onboard.js — not checked
- modules: lib/stages.js — not checked
- modules: scripts/compact-window.js — not checked
- modules: scripts/lenses.js — not checked
- modules: scripts/profile-table.js — not checked
- modules: docs/01-guide/design.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: lib/live.js — touched
- modules: lib/registry.js — touched
- modules: hooks/pane.ts — touched
- modules: lib/quota.js — touched
- modules: docs/90-agent/reference/registry.md — touched
- modules: hooks/inject.js — touched — 呼叫 `sightOf` 並把結果交給 `touch`
- modules: hooks/resume.js — not touched — 也呼叫 `touch`，介面不變即不受影響
- modules: lib/station.js — not touched — 只讀 `data.account`，保留這個欄位即可
- modules: bench/station-gather.js — not checked
- modules: hooks/carry.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/leave.js — not checked
- modules: hooks/title.js — not checked
- modules: lib/guard.js — not checked
- modules: lib/serve.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/suite.js — not checked
- modules: scripts/commit.js — not checked
- modules: scripts/conversation.js — not checked
- modules: scripts/escape-scan.js — not checked
- modules: scripts/input-check.js — not checked
- modules: scripts/memory-check.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/orient.js — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/relay-cap.js — not checked
- modules: hooks/stop-failure.js — not checked
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/agentends.js — not checked
- modules: lib/bench.js — not checked
- modules: lib/clear.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/hook.js — not checked
- modules: lib/landlog.js — not checked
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
- modules: scripts/phone.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/rejected.js — not checked
- modules: scripts/residue.js — not checked
- modules: scripts/sessions.js — not checked
- modules: scripts/shelf.js — not checked
- modules: scripts/skills-check.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/station.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/tmp-clean.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: scripts/todo.js — not checked
- modules: scripts/upgrade.js — not checked
- modules: scripts/version.js — not checked
- modules: scripts/wait.js — not checked
- modules: scripts/weekly.js — not checked
- modules: scripts/why.js — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: scripts/tune.js — not checked
- modules: scripts/uninstall.js — not checked
- modules: scripts/usage-compare.js — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: lib/docsearch.js — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked

planned, not built: 五頁都與帳號無關（patrol 兩頁、improvement-brief、bench 兩頁）。
not found: `CLAUDE_CODE_ACCOUNT_UUID`（程式碼裡沒有任何地方讀它）。
unknown: CLI 在 `/logout` 換帳號後，同一個 process 的 hook 讀到的 `.claude.json` 是否立刻變成新帳號，我沒有實測；`seenWith` 被標錯列污染到什麼程度，我沒有拿真實 limits 檔重算。
skipped: 1576 個沒有宣告樣式的檔（json、html、授權檔），帳號邏輯全在 js/ts，已由宣告與 grep 覆蓋；1 個超過大小上限的檔未開。
users: docs/02-architecture/users.md — 唯一角色 guest 不變；這次改花費頁的帳號卡（多顯示 uuid、一次取名全站生效）與進行中頁的帳號標記，design 需要畫 mockup。
considerations: stops=none; away=n; neighbours=lib/live.js
branch: fk/eba56fe9（worktree，從 main d4206c369 開出）
class: bounded — 帳號記錄、limits 標記、quota 分帳與花費頁取名四段流程都已在 repo 裡，這次改的是它們；registry 的 `account` 契約與 `station.accounts` 的鍵會變，所以 design 要先定：保留 `account` 為首見帳號另加歷史欄位，以及暱稱以重置時間還是 uuid 為主鍵。
route: unchanged

reads:
assets/station/days-page.js — 第 225-240、640-700 行，花費頁依重置時間取名
lib/registry.js — touch 第 520-555 行，帳號只寫一次的地方
lib/live.js — sightOf 與 accountOf，第 205-275 行
hooks/pane.ts — accountFor 與 recordLimits，第 160-200 行
lib/quota.js — accountsOf 與 resetKey，第 145-195 行
docs/90-agent/reference/registry.md — 第 714-724 行的 account 契約
tests/hook-sight.test.js — 現有 sight 測試，新測試的起點

```json gate
{
  "plain": {
    "done": "我核對了 5h 與 7d 紀錄、registry 帳號、quota 分帳和花費頁取名這整條路。",
    "result": "5h 與 7d 的變化已經每列都記，但帳號只抄 .claude.json，Desktop 和 CLI 帳號不同時會標錯。",
    "decide": "你要決定是否帶著三項要求進入 design：每列記當前帳號、兩邊不同就兩個都記、在站台依重置時間取一次暱稱。",
    "risk": "我沒有實測 CLI 登出後同一個 process 讀到的帳號會不會立刻變，所以 design 要把這點列為待驗。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : fankeel 任務在 Desktop 與 CLI 都記下真正在用的帳號，帶著三項追加要求進入 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 定案 5h/7d 每列記當前帳號、Desktop 與 CLI 不同就兩個都記、查不到留空，並畫花費頁取暱稱 mockup。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，先實測 CLI 登出再登入後 hook 讀到的帳號，或用真實 limits 檔重算標錯的比例。"
        },
        {
          "label": "改為 architectural",
          "description": "改動 registry 契約、limits 列格式與 station.accounts 的鍵，多一個 plan 階段，較慢但每步有書面計畫。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告與 context 已存好，之後從 design 接著做。"
        }
      ]
    }
  ],
  "next": "接著進 design：定 limits 列與 registry 的帳號欄位、暱稱主鍵，畫花費頁 mockup，CLI 登出後帳號是否改變列為待驗。"
}
```
