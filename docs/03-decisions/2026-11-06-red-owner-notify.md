---
status: decision
last_verified: 2026-11-06
---

# suite 紅在鄰座的檔：認出主人、通知鄰座（11-06）

一句話：`scripts/suite.js` 跑紅時，`lib/suite.js` 的 `redOwners` 掃 `suite.tap` 每個失敗區塊裡的路徑，對到其他活 session 的 claims，在結果行之前印 `suite: red at <path>:<line> — owned by <id8> (<task>) @ <stage> — host local_…`；land 與 verify 的紅燈 gate 看到這一行，第四個選項就是「通知鄰座」。

來由：task-20261105T193750。使用者在另一個任務的 land 站被鄰座剛 commit 的檔弄紅，只能自己去轉告對方。

## 決定

- registry entry 多一個 `host` 欄位：`lib/live.js` 的 `liveHostId()` 讀 `CLAUDE_CODE_HOST_SESSION_ID`，必須以 `local_` 開頭。寫入點有三個，`hooks/inject.js` 建 entry、`task.js start`、`task.js adopt`，都和 `configDir` 並排寫。
- `redOwners` 整個失敗區塊都掃，不只看 stack：斷言類失敗時，被測的檔只出現在 `error:` 的差異行與 `actual:` 區塊，stack 裡只有測試檔和 `node:` 框架。Windows 絕對路徑、`file:///` 路徑都正規化成 claims 的形狀。自己、stale 的、行程已死的 entry 不算。
- owner 行接在結果行之前，最後一行維持原狀，因為 verify 引用的是最後一行。
- 「通知鄰座」只送一則 SendMessage，`to` 就是 owner 行的 host；內容是測試名稱、path:line 和錯誤訊息。沒有 host 時用 `list_sessions` 依 cwd 或 title 找，找不到就請使用者轉告。`next` 設成 `等 <id8>（wait.js --for 已在背景）後重跑 suite`，並在背景跑 `wait.js --for <id8>`，它的退出就是叫醒（docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §5）。invariant 1 不變：絕不替鄰座改它的檔。（11-16 起 `next` 改寫 `等 <id8>：<why>`，見 [neighbour-notify](2026-11-16-neighbour-notify.md)）

## 為什麼

- registry id（`CLAUDE_CODE_SESSION_ID`）和桌面 app 的 SendMessage 位址（`local_…`）是兩個不同的 id，`list_sessions` 也不回 CLI 的 id，所以推不出來，只能在寫 entry 的那一刻把 env 記下來。
- claims 是唯一記錄「誰編輯過這個檔」的地方，所以拿 claims 對主人；git 指不出寫入者。

## 放棄了什麼

- 用 git log 的作者找主人：最近 400 筆 commit 的作者都是同一人，訊息裡只有模型名，沒有 session id。
- 把規則放進 `lib/stages.js` 的 land 提示：land 只剩 89 bytes 預算，所以只寫在 skill 文字。為此把 `tests/skill-size.test.js` 裡 land 的上限調到 25500、verify 調到 18700。

## 還沒驗的

- hook 子行程是否繼承 `CLAUDE_CODE_HOST_SESSION_ID`。Bash 有繼承，`task.js start` 從 Bash 跑，所以 start 一定會寫；inject.js 那個寫入點沒實測。
- 「通知鄰座」的 SendMessage 端到端流程，要等下一次真的紅在鄰座的檔才會走到。
