---
status: planned
last_verified: 2026-11-16
---

# 鄰座等待：任何暫停都登記等待，被等的一方 land/down 時主動通知（design）

一句話：`task.js next` 在 `next` 寫著 `等 <id8>` 且 id8 是活鄰座時印出背景要跑的 `wait.js --for` 行，`hooks/stop.js` 在這種 `next` 下沒有 `waitingFor` 時擋一次結束回合；`waitersOn` 帶出 `host`，`task.js land` 與 `down --force` 對每個等待者印 `notify:` 行，主控照行送 SendMessage；`wait.js` 只把被等的 session 的 commit 算成 moved（wait-2）；站頁總覽與手機首頁畫出誰在等誰（station-102）。

來由：2026-11-16 task-20261115T170642 的 build 選「暫停等 away-stuck land」，主控只結束回合沒跑 wait.js；鄰座 land 時看到 0 個等待者，也沒通知。延續 [2026-11-13 neighbour-waiter](../../03-decisions/2026-11-13-neighbour-waiter.md)。

## Use

- When 一個 session 停下來等鄰座，使用者 wants to 在站頁總覽看出誰在等誰，so that 停著的 session 不被當成卡死。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | 使用者（assumed） | 看哪個 session 在等誰 | 1 | 站頁總覽、手機首頁 | 總覽「正在跑」卡（既有）、手機首頁卡（既有） | session 列 | 等待者列下顯示「等 <對方任務>（<why>，<HH:MM> 起）」，被等的一方顯示「有 N 個 session 在等你」；點等待標示跳到對方那列（`data-action="jump-waited"`） |

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 對方任務名 | 參照 Lauren Tan〈All Code Is Slop〉演講 | 120 字任務行，一行省略 | — |
| why | 修 suite 紅燈 tests/x.test.js | 300 字含長路徑，手機夾兩行 | 空：不印括號裡的 why |
| 等待者數 | 1 | 4 | 0：不畫標示 |

Scale: refine。mockup：`.fankeel/build/2026-11-16-neighbour-notify/mockup.html`（`wait-mark`、`waited-mark` 兩個 block）。mockup 畫的「等待已斷」錯誤狀態不做：`waitersOn` 已經略過 wait.js pid 不在的等待者，所以斷掉的等待直接不顯示。

## 做法

### A. 暫停就登記等待（lib/registry.js、scripts/task.js、hooks/stop.js、lib/stages.js、skills）

- `registry.neighbourIn(root, id, text, liveState)`：`text` 裡 `等\s*([0-9a-f]{8})` 對到一個活著的別的 session，就回傳它的完整 id，否則 null。
- `task.js next`（含 `--from-gate`）：`neighbourIn` 有值時多印一行 `wait: run in background, then end the turn — node <plugin>/scripts/wait.js --for <full> --why "<next>" --session <id>`。
- `hooks/stop.js`：條目 `active`、`next` 的 `neighbourIn` 有值、條目沒有 `waitingFor`、`stop_hook_active` 不是 true → `decision: block`，reason 是同一行 wait 指令。只擋一次。
- 規則文字：`lib/stages.js` 的 gate 規則（`ALWAYS` 的 pause 那條，或 controller 的 `Any other answer` 前）加一句：暫停等鄰座時 `next` 寫 `等 <id8>：<why>`，照 `task.js next` 印的 `wait:` 行在背景跑再結束回合。`skills/fankeel/SKILL.md` 的 gate 表、`skills/fankeel-build/SKILL.md` 的 build gate 暫停、`skills/fankeel-land/SKILL.md:105` 改成引同一條規則。

### B. 被等的一方主動通知（lib/registry.js、scripts/task.js、skills）

- `waitersOn` 每筆多帶 `host`（條目的 `host`，沒有就 null）。
- `registry.notifyLines(waiters, holder, event)`：每個等待者一行 `notify: SendMessage to=<host> — "<holder id8>（<task>）已 <land|stand down>，你等的「<why>」可以重跑了"`；沒有 `host` 的印 `notify: <id8> 沒有 host — 它的 wait.js 會自己醒`。
- `task.js land` 在 `waitersLine` 下印 `notifyLines(..., 'land')`；`task.js down --force` 有等待者時同樣印（`'stand down'`）。沒加 `--force` 的拒絕照舊。
- `skills/fankeel-land/SKILL.md` 與 `skills/fankeel/SKILL.md` 的 Stand down：每行 `notify:` 照行送 SendMessage（失敗退回 `mcp__ccd_session_mgmt__send_message`，再不行告訴使用者），送完才問 gate。

### C. wait.js 分得出誰的 commit（scripts/wait.js，待辦 wait-2）

- HEAD 變了：讀 `head..moved` 每筆 commit 的 `Fankeel-Session` trailer。有一筆是被等的 session（或沒有 trailer）→ moved，exit 0；全是 `--session` 自己的 → `head = moved`，繼續等。

### D. 站頁顯示誰在等誰（lib/station.js、站頁、手機頁，待辦 station-102）

- `lib/station.js` 的 session 資料多帶 `waiting: { session, task, why, since } | null` 與 `waitedBy: n`（用 `waitersOn`）。
- 桌面總覽：照 mockup 在列下 `.sx-wsubs` 一行；手機首頁：`.st.away` chip 與 `.cr-more` 頂的 `.sm-away` 行。

## 證明做完

- A+B（使用者給的完成條件）：測試在暫存 registry 放活 session A、B（A 帶 `host`），A 跑 `task.js next "等 <B8>：B land"` 印出 wait 行；照行起 `wait.js --for B --session A`，A 的條目出現 `waitingFor`；B 跑 `task.js land`，輸出含 `notify: SendMessage to=<A 的 host>`。現在第二、三步都會失敗。
- stop：同樣狀態但沒有 `waitingFor`，`hooks/stop.js` 輸出 `decision: block` 帶 wait 行；有 `waitingFor` 時不擋。
- C：待辦 wait-2 的完成條件（自己的 commit 不醒、被等的 commit 醒）。
- D：待辦 station-102 的完成條件（兩列各帶標示，`waitingFor` 清掉後消失）＋ render 檢查對 mockup。

## 放棄了什麼

- `task.js next` 直接 spawn wait.js：叫醒靠的是主控 Bash 背景工作結束的通知，自己 spawn 的程序結束時沒人被叫醒。
- 用任務名猜鄰座（像「away-stuck」）：模糊比對會誤認；改要求 `next` 寫 id8。
- mockup 的「等待已斷」狀態：見上。

## 決策

收工時寫 `docs/03-decisions/2026-11-16-neighbour-notify.md`，接在 2026-11-13-neighbour-waiter.md 之後，並在那頁加一行指過去。
