---
status: decision
last_verified: 2026-11-16
---

# 任何 gate 暫停等鄰座都登記等待，被等的一方 land/down 時主動通知（11-16）

一句話：暫停等鄰座時 `next` 寫 `等 <id8>：<why>`，`task.js next` 認出活鄰座就印 `wait:` 行，主控照行在背景跑 `wait.js --for`；`hooks/stop.js` 在這種 `next` 下沒有 `waitingFor` 時擋一次結束回合；被等的一方 `task.js land` 與 `down --force` 對每個等待者印 `notify:` 行，主控照行送 SendMessage；`wait.js` 只把被等者（或沒有 trailer）的 commit 算成 moved；站頁畫出誰在等誰。

來由：2026-11-16 task-20261115T170642 的 build 選「暫停等 away-stuck land」，主控只結束回合沒跑 wait.js；鄰座 land 時看到 0 個等待者，也沒有通知。延續 [2026-11-13 neighbour-waiter](2026-11-13-neighbour-waiter.md)。設計在 `docs/90-agent/plans/2026-11-16-neighbour-notify-design.md`。

## 決定

- `next` 的等待寫法是 `等 <id8>：<why>`，`<id8>` 是被等 session id 的前 8 個小寫十六進位字元；`registry.neighbourIn(root, id, text, liveState)` 用 `/等\s*([0-9a-f]{8})/` 讀它，對到活著的別的 session 才回傳完整 id。
- `task.js next`（含 `--from-gate`）在 `neighbourIn` 有值時多印 `wait: run in background, then end the turn — node <plugin>/scripts/wait.js --for <full id> --why "<next text>" --session <id>`；script 不自己 spawn，因為叫醒靠的是主控 Bash 背景工作結束的通知。
- `hooks/stop.js`：條目 `active`、`next` 對到活鄰座、條目沒有 `waitingFor`、`stop_hook_active` 不是 `true` 時輸出 `decision: block`，reason 是同一行 `wait:` 指令，只擋一次。
- 規則文字：controller 的 stage-word 規則尾巴加 `` Neighbour pause: `next` `等 <id8>：<why>`; do what the `wait:` line says. ``；fankeel skill gate 表的 option 3 列寫同一件事，build 與 land skill 引它（land 紅燈的 `通知鄰座` 不再自己寫 `next`）。`ALWAYS` 不動：survey 的注入離上限只剩 11 字，`docs/02-architecture/pipeline.md` 又逐字引用它。
- `registry.waitersOn` 每筆多帶 `host`；`registry.notifyLines(waiters, holder, event)` 每個等待者一行 `notify: SendMessage to=<host> — "<holder id8>（<task>）已 <land|stand down>，你等的「<why>」可以重跑了"`，沒有 host 的印 `notify: <id8> 沒有 host — 它的 wait.js 會自己醒`。`task.js land` 與 `down --force` 印在「有 N 個 session 在等你」之下；land skill 與 fankeel skill 的 Stand down 照行送 SendMessage，失敗退回 `mcp__ccd_session_mgmt__send_message`，再不行告訴使用者，送完才問 gate。
- `wait.js --for`：HEAD 變了時讀 `head..HEAD` 每筆 commit 的 `Fankeel-Session` trailer，有一筆是被等的 session 或沒有 trailer 才算 moved；全是自己的就把 `head` 推到新 HEAD 繼續等（待辦 wait-2）。
- 站頁：`lib/station.js` 的 session 資料多帶 `waiting: { session, task, why, since } | null` 與 `waitedBy: <n>`，桌面總覽與手機首頁照 mockup 畫出（待辦 station-102）。

## 為什麼

- 等鄰座的暫停只有 land 紅燈一處寫了要跑 `wait.js --for`，其他 gate 的暫停沒有，所以等待者條目裡沒有 `waitingFor`，被等者也就看不到誰在等。把等法寫進 `next` 的固定字面，script 與 hook 都讀得到，不靠主控記得。
- 用 id8 而不是任務名：模糊比對任務名會誤認鄰座。
- 主動通知只印行、由主控送：script 沒有 SendMessage，host 由 `task.js start` 寫進條目（`live.liveHostId`），`suite.js` 的 owned by 行早就用同一個 host。

## 放棄了什麼

- `task.js next` 直接 spawn wait.js：自己 spawn 的程序結束時沒人被叫醒。
- 用任務名猜鄰座（像「away-stuck」）：見上。
- mockup 的「等待已斷」狀態：`waitersOn` 已經略過 wait.js pid 不在的等待者，斷掉的等待直接不顯示。
- 規則放進 `ALWAYS[0]`：注入上限沒有空間，見上。
