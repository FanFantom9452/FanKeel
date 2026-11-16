---
status: design-intent
last_verified: 2026-11-16
---

# 鄰座等待與通知 — plan 索引

**Goal:** 任何 gate 暫停等鄰座時都登記 `waitingFor`，被等的一方 land 或 stand down 時印出 `notify:` 行讓主控送 SendMessage，`wait.js` 只認被等者的 commit，站頁畫出誰在等誰。
**Spec:** [2026-11-16-neighbour-notify-design.md](2026-11-16-neighbour-notify-design.md)
**Planned at:** c513917a9

設計的四塊（A 暫停登記、B 主動通知、C wait.js 認 commit、D 站頁）只有 A 與 B 共用 `lib/registry.js`，所以 A、B 的程式放在同一組 `reg`。A、B 的規則文字（`lib/stages.js` 與三個 skill）和最後的決策頁、版本號放在 `rules` 組，因為 `scripts/version.js` 會改寫每個 `skills/**/SKILL.md` 的 `version:` 行，這一組必須最後跑。設計要求的完成測試（A 暫停等 B、A 有 `waitingFor`、B 的 `task.js land` 印出給 A 的 host 的 `notify:` 行）是 `reg` 組的一個任務。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `next` 的等待寫法 | reg | rules | `等 <id8>：<why>`，`<id8>` 是被等 session id 的前 8 個小寫十六進位字元；`registry.neighbourIn` 用 `/等\s*([0-9a-f]{8})/` 讀它 |
| `registry.neighbourIn` | reg | rules（規則文字引用其行為） | `neighbourIn(root, id, text, liveState) → string \| null`：`text` 裡的 id8 對到一個活著、不是 `id` 的 session 時回傳它的完整 id，否則 `null` |
| `task.js next` 的 `wait:` 行 | reg | rules | `node <plugin>/scripts/task.js next "<text>" --session <id>`（含 `--from-gate`）在 `neighbourIn` 有值時多印一行：`wait: run in background, then end the turn — node <plugin>/scripts/wait.js --for <full id> --why "<next text>" --session <id>` |
| `task.js land`／`down --force` 的 `notify:` 行 | reg | rules | 每個等待者一行，印在 `waitersLine` 之下：`notify: SendMessage to=<host> — "<holder id8>（<task>）已 <land\|stand down>，你等的「<why>」可以重跑了"`；等待者沒有 `host` 時印 `notify: <id8> 沒有 host — 它的 wait.js 會自己醒` |
| `registry.notifyLines` | reg | rules（規則文字引用其行為） | `notifyLines(waiters, holder, event) → string[]`，`holder` 是 `{ sessionId, task }`，`event` 是 `'land'` 或 `'stand down'`，每個等待者回一個上面那種 `notify:` 字串 |
| `registry.waitersOn` | reg | station | `waitersOn(projectRoot, sessionId, liveState, now) → Array<{ sessionId, task, why, since, host }>`，`host` 是等待者條目的 `host` 字串，沒有就 `null`；其餘四欄照 `lib/registry.js:1216` 現狀 |
| 條目欄位 `waitingFor` | wait-commit（`scripts/wait.js`，形狀不變） | station | 註冊表條目的 `waitingFor: { session: <full id>, why: string, since: <ISO string>, pid: number }`，`wait.js --for` 寫入、退出時清掉（`scripts/wait.js:187`） |
| `hooks/stop.js` 的擋下 | reg | rules（規則文字引用其行為） | 條目 `active`、`registry.neighbourIn(root, id, data.next, liveState)` 有值、條目沒有 `waitingFor`、`stop_hook_active` 不是 `true` 時輸出 `{"decision":"block","reason":"<同一行 wait: 指令>"}`，只擋一次 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| reg 等待登記與通知（程式） | [2026-11-16-neighbour-notify-reg.md](2026-11-16-neighbour-notify-reg.md) | §A 前三條、§B 前三條、§證明做完的 A+B 與 stop 兩條 | `lib/registry.js`, `scripts/task.js`, `hooks/stop.js`, `lib/stop.js`, `tests/neighbour-notify-lib.test.js`, `tests/neighbour-notify.test.js`, `tests/stop-neighbour.test.js`, `tests/task-waiters.test.js` | 500 | `registry.neighbourIn`、`registry.notifyLines`、`registry.waitersOn` 帶 `host`、`wait:` 行、`notify:` 行、stop 擋下 | none |
| wait-commit wait.js 認 commit | [2026-11-16-neighbour-notify-commit.md](2026-11-16-neighbour-notify-commit.md) | §C、§證明做完的 C 條（待辦 wait-2） | `scripts/wait.js`, `tests/wait-trailer.test.js` | 150 | `wait.js --for` 只在 `head..HEAD` 有被等者的（或沒有 trailer 的）commit 時以 exit 0 醒來 | none |
| station 站頁顯示誰在等誰 | [2026-11-16-neighbour-notify-station.md](2026-11-16-neighbour-notify-station.md) | §Use、§D、§證明做完的 D 條（待辦 station-102） | `lib/station.js`, `assets/station/live-page.js`, `assets/station/live-page.css`, `assets/station/mobile.js`, `assets/station/mobile.css`, `lib/mobile.js`, `tests/station-waiting-data.test.js`, `tests/station-waiting-desktop.test.js`, `tests/station-waiting-mobile.test.js` | 450 | session 資料多帶 `waiting: { session, task, why, since } \| null` 與 `waitedBy: <n>` | reg |
| rules 規則文字與收尾 | [2026-11-16-neighbour-notify-rules.md](2026-11-16-neighbour-notify-rules.md) | §A 第四條、§B 第四條、§決策 | `lib/stages.js`, `skills/`, `docs/03-decisions/2026-11-16-neighbour-notify.md`, `docs/03-decisions/2026-11-13-neighbour-waiter.md`, `package.json`, `.claude-plugin/plugin.json`, `tests/neighbour-rules.test.js` | 250 | 規則：暫停等鄰座時 `next` 寫 `等 <id8>：<why>`，照 `wait:` 行背景跑；land 與 stand down 照每行 `notify:` 送 SendMessage；版本升 minor | reg, wait-commit, station |

build order: reg 與 wait-commit 同時跑；station 等 reg；rules 等 reg、wait-commit、station 全部完成。

rules 組的最後一個任務寫決策頁 `docs/03-decisions/2026-11-16-neighbour-notify.md`（在 2026-11-13-neighbour-waiter.md 加一行指過去），並從原始碼 repo 跑 `node scripts/version.js` 升 minor：它改寫 `package.json`、`.claude-plugin/plugin.json` 與每個 `skills/**/SKILL.md` 的 `version:` 行，所以必須排在全部任務之後。
