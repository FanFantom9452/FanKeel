---
status: decision
last_verified: 2026-11-16
---

# 等鄰座的 session 由 wait.js --for 叫醒，殭屍只在等待與顯示端判定（11-13）

一句話：等鄰座的 session 在背景跑 `scripts/wait.js --for <id>`，鄰座 stand down、行程消失或 main 的 HEAD 前進時退出叫醒它；等待寫在等待者自己的 `waitingFor`，持有者讀全部條目看到誰在等；`lib/live.js` 新增 `presumedGone`（量不到死活且超過 12 小時），只給 wait.js 與三個顯示端用，`isLive` 不加 TTL。

來由：2026-11-09 到 11-13 有六個 session 停在 land，`next` 寫著等鄰座，之後沒有任何東西叫醒它們（[2026-11-09 判決](../90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md) 只做了 `wait.js --path`）。設計與計畫在 task-20261113T134726 的紀錄裡。

## 決定

- `wait.js --for <session> [--why <text>] [--branch <name>]`：exit 0 是 `down`、`gone` 或 `moved`（分支 HEAD 變了），3 是 `still held`（超過 `--max`，再跑一次），4 是 `presumed gone`（印出 `task.js clear --force`，不當成放手），1 是找不到 session。
- 等待者在自己的條目寫 `waitingFor: { session, why, since, pid }`，退出時清掉；持有者由 `registry.waitersOn` 讀出，`hooks/inject.js`、`task.js land` 與 `task.js down` 都會印「有 N 個 session 在等你」，有人在等時 `down` 要加 `--force`。
- `live.presumedGone`：只有在死活量不到（`readLive` 的 `known: false`，或對方 config dir 讀不到），而且 `registry.isStale`（12 小時）時才成立。採用它的是 wait.js、`task.js` 的 collisions 與 show、`hooks/inject.js`；`lib/guard.js`、`hooks/carry.js`、`lib/suite.js` 不用。
- land 紅燈停選了 `通知鄰座` 之後，在背景跑 `wait.js --for` 再結束回合。

## 為什麼

- 等 main 轉綠不重跑 suite：鄰座的修正只能以 commit 進 main，所以等 HEAD 前進就夠，醒來後再跑一次 suite。
- 不寫持有者的條目：不變式 1 禁止寫別人的條目，所以標記放在等待者自己身上，由持有者讀。
- TTL 不進 `isLive`：commit 02ad17dfd 量過活著的 session 閒置 0.1 到 268.5 小時，時間門檻分不出死活；改 `isLive` 會讓 guard 不再保護閒置的鄰座，也會讓 carry 把活著的 session 交給別人 adopt。

## 放棄了什麼

- 在 `isLive` 加 TTL：照使用者在 survey 的要求重看過，因為上面兩個風險而沒做。
- `--until-green` 旗標：被 `moved` 取代。
- 讓 `readLive` 的自檢少失敗（`lib/live.js:127`，child-session 標記的終端找不到自己的 pid 檔）才是殭屍最常見的來源，留作後續。

後續：[2026-11-16 neighbour-notify](2026-11-16-neighbour-notify.md) — 任何 gate 暫停等鄰座都登記 `waitingFor`，被等的一方 land 或 stand down 時印 `notify:` 行主動通知，`wait.js` 只認被等者的 commit。
