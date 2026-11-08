---
status: decision
last_verified: 2026-11-06
---

# await 等 brain 交回才交接，同一 agent 不開第二個 await（11-06）

一句話：`hooks/guard.js` 在同一 agent 已有存活的 `.await` 時，於起跑前擋掉第二個 `await.js --session`；`scripts/await.js` 改成等 brain 的 `SubagentHandback` 成功之後才印 handoff，並用 `hooks/gate.js` 同一套規則（`lib/stagegate.js` 的 `stageGate`）讀檔案現在的 gate。

來由：task-20261106T043643。判決 docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md 的 G1 群組。收掉四則 TODO：已有 await 時別再開一個、await 安靜掛上既有等待、await 等 gate 過檢查才交接、照檔案最後的 gate 問而非副本。

## 決定

- guard 的 shell 分支認出 `await.js --session`（`AWAIT_CMD`，可以有引號包住含空白的路徑、node 旗標、反斜線換行），用 `lib/handoff.js` 的 `liveAwait` 掃 build 目錄。找到同一 agent、pid 還活著的 `.await`，就拒絕並回「already awaiting <id> — end your turn」。await.js 自己的 already-awaiting 檢查保留，當後備。
- `lib/handoff.js` 新增 `handedBack(file, since)`：它在 agent transcript 裡找 `SubagentHandback` 的 tool_result `success:true`，而且 timestamp 要晚於 since。`awaitState` 在下列情況才回 `handoff`：已交回、workflow 交接、agent 沒有活動，或閒置滿 idleMs。since 會排除上一輪的交回。
- `stageGate` 放在新檔 `lib/stagegate.js`，包住 readGate 的 next、route、pause、floor、ids、patrol；gate.js、gate-check.js、await.js 三處共用。hook 不收的 gate，await 印 `no questions:` 和原因。
- `lib/handoff.js` 的 `pidAlive` 取代對 suitelock 的 require，`alive` 不再匯出。

## 為什麼

- 背景 Bash 結束時一定會喚醒 session，所以第二個 await 跑起來以後再「安靜退出」也沒用，只能在 PreToolUse 就擋掉。
- brain 寫完報告後還會再改 gate，改完才交回。等到交回才報 handoff，印出來的就是最後一版 gate。
- survey 實測 inflight 不能當交回訊號，SubagentHandback 的 tool_result 帶 timestamp，可以分出是不是這一輪。

## 放棄了什麼

- 只改 AWAIT_RULE 的規則文字：每輪都要注入，而且擋不住背景 Bash 結束時的喚醒。
- 把 `stageGate` 放進 `lib/handoff.js`：會造成循環 require，所以另開新檔。
- 用 inflight 判斷是否交回：survey 實測不可靠。

## 還沒驗的

- 每個 brain 的結束路徑都會經過 SubagentHandback：本 session 的 brain 都有。不經過的，會在閒置滿 180 秒後照舊報 handoff。
- adversary 提了一個低風險誤判：把 await 指令當引數寫時（例如 `say node a/await.js --session x`），會被認成 await；只有在已有存活 holder 時，才會造成誤拒。沒加引號又含空白的路徑也認不出來。
