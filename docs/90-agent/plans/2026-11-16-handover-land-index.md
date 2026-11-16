---
status: design-intent
last_verified: 2026-11-16
---

# 交棒任務在 profile 下自己走完 land — plan 索引

**Spec:** [../../../.fankeel/build/task-20261116T080406/design.md](../../../.fankeel/build/task-20261116T080406/design.md)
**Planned at:** 5f8b4397f

三份判決（`docs/90-agent/judgements/2026-11-16-handover-land-stall.md` 的 C、`2026-11-16-handover-profile-priority.md` 的 A、`2026-11-16-handover-cleanup-lookback.md` 的 A）合成的做法，拆成三組，各組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。

定性問題先答了一半：`suite.js --session <id> --tree <main>` 對紀錄上有 worktree 的 session 會被拒絕（`scripts/suite.js:533`，`tests/suite.test.js:248` 已釘住 "has its own worktree"），所以 A 組 Task 1 先寫定性測試把這件事釘在主線路徑上，然後走判決三 `would flip if` 的替代做法：合併後的綠燈由 `land.js release` 跑主線的測試並寫成 land-log 的 `test` 行，clean 的自證讀這一行，不讀 `suite.json`。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/guard.js` | B | A, C | A 只呼叫既有的 `awayInForce(data) → boolean`（`lib/guard.js:971`，已匯出），B 不改它的行為；C 的決策頁只引用 B 改完的行號 |
| `landAllows(kind, data, extra)` | B | C | `lib/guard.js`；`kind` 是 `'merge'` 或 `'delete'`，`extra = { values: object\|null, sessionId: string\|null }`，回 `RegExp[]`。merge：`extra.values['land.integration'] === 'merge'` 且 `data.stage === 'land'` 時回兩條，放行 `node <路徑>/land.js merge …` 與 `git [-C <dir>] merge … main\|master`；delete：再加 `awayInForce(data)`、`data.land && data.land.integration === 'merge'`、`worktreeOf(data) !== null`，回一條 `^node\s+\S*land\.js\s+clean\s+--session\s+<跳脫後的 sessionId>\s*$`；其餘回 `[]` |
| `PROFILE_KEY` | B | C | `lib/guard.js:560` 的樣式多認 `land.integration` 與 `land.push`，所以交棒中 `task.js profile set land.integration merge` 判 `'rules'` |
| `scripts/task.js` | C | A | A 的測試只以子行程跑既有的 `task.js start --session <id>` 開第二個 session 與 worktree；C 只改 :2154-2158 的說明文字，`start` 的行為不變，所以 A 和 C 可以同時做 |
| `land.js release` | A | C | `node <plugin>/scripts/land.js release --session <id> [--root <dir>] [--command "<cmd>"]`：land-log 的 merge 必須是 done；在主 checkout 跑測試（`--command`，否則 `.fankeel/suite.json` 的 daily，否則 package.json 的 `test`），寫 `test` 行，綠就放 `.fankeel/land.lock`。綠印 `land.js: released land.lock — suite green at <sha8> in <main>`，exit 0；紅印 `land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`，exit 1；沒有 merge done 印 `land.js: no merge done in the land-log — nothing to release`，exit 1；沒有測試命令印 `land.js: no test command in <tree> — pass --command "<cmd>" — land.lock kept`，exit 1 |
| land-log `test` 行 | A | C | `.fankeel/build/task-<started>/land-log.jsonl` 的一行 `{"step":"test","phase":"done","at":"<iso>","data":{"sha":"<40 hex>","tree":"<主 checkout 絕對路徑>","ok":true|false,"pass":<n|null>,"fail":<n|null>}}`（每次 release 都寫一行，紅也寫；`pass`/`fail` 是 runSuite 的值，非 node --test 的命令為 null；clean 自證只認 `ok === true` 的那一行）；`lib/landlog.js` 的 `STEPS` 多一個 `'test'` |
| land 鎖的等待行 | A | C | `land.js merge` 被別的活著的 session 擋時，取代 "— not waiting" 的結尾：`land.js: <持有者 id8> (<task>, <stage>) holds .fankeel/land.lock — wait: node <plugin>/scripts/wait.js --for <持有者 id8> --session <id>, then run the same land.js merge again`，exit 1；`scripts/version.js` 升版時不再放鎖 |
| clean 交棒中的拒絕與自證行 | A | C | `awayInForce(data)` 且有 worktree 時，四項任一不成立就不動手，記 `registry.setStopped(root, sessionId, 'delete', '<命令>', { queued: true, why: 'not cleaning while away — <項>' })`，印 `land.js: not cleaning while away — <項>`，exit 1；`<項>` 是 `merge not done`、`<branch> is not in <base>`、`no green test line on <main> after the merge`、`<worktree> has uncommitted files` 之一。全成立照舊清除，並多印 `proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`；clean 成功也放一次鎖 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A land | [2026-11-16-handover-land-a-land.md](2026-11-16-handover-land-a-land.md) | 檔案表 `scripts/land.js`、`scripts/version.js` 兩列，`tests/land.test.js`；unverified 那一行 | `scripts/land.js`, `scripts/version.js`, `lib/landlog.js`, `tests/land.test.js`, `tests/landlog.test.js`, `tests/suite-tree-main.test.js`, `tests/land-release.test.js` | 550 | `land.js release`、land-log `test` 行、land 鎖的等待行、clean 交棒中的拒絕與自證行 | none |
| B guard | [2026-11-16-handover-land-b-guard.md](2026-11-16-handover-land-b-guard.md) | 檔案表 `lib/guard.js`、`hooks/guard.js` 兩列，`tests/guard-preanswer.test.js`、`tests/guard-split.test.js`；合併時定下的前三個寫法 | `lib/guard.js`, `hooks/guard.js`, `tests/guard-preanswer.test.js`, `tests/guard-split.test.js` | 450 | `landAllows(kind, data, extra)`、`PROFILE_KEY` | A |
| C text | [2026-11-16-handover-land-c-text.md](2026-11-16-handover-land-c-text.md) | 檔案表 `hooks/wrap-up.js, hooks/gate.js`、`scripts/task.js, lib/stages.js`、`skills/fankeel-land/SKILL.md`、決策頁四列 | `hooks/wrap-up.js`, `hooks/gate.js`, `scripts/task.js`, `lib/stages.js`, `skills/fankeel-land/SKILL.md`, `docs/03-decisions/2026-11-16-handover-profile-order.md`, `docs/03-decisions/2026-11-11-plan-handover.md`, `tests/wrap-up-spoke.test.js`, `tests/land-skill-handover.test.js`, `tests/decision-handover-order.test.js`, `tests/skill-size.test.js`, `docs/README.md` | 300 | 說明文字與決策頁 | none |
| D guide | [2026-11-16-handover-land-d-guide.md](2026-11-16-handover-land-d-guide.md) | 檔案表 `skills/fankeel-land/SKILL.md` 列延伸到說明頁：合併後的順序 | `docs/01-guide/development.md`, `tests/guide-land-order.test.js` | 60 | 說明頁的 land 順序 | C |

build order: A 和 C 同時開始；D 等 C 做完，因為說明頁要照 C 改好的 skill 順序寫；B 等 A 做完，因為 A 的 clean 自證要讀 `lib/guard.js` 的 `awayInForce`，B 會改同一個檔。

升版（minor）在 land 時於 main 合併後做，不是任何一組的任務。
