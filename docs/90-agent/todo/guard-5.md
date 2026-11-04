---
label: guard
title: 唯讀 git 被判成寫入
description: build 受控站時 controller 帶 cd 的唯讀 git（git log、merge-base --is-ancestor）被 guard 以 writes to disk 拒絕
state: decision
link: lib/guard.js
---

來源：build 受控站時，controller 執行純讀的 git 指令，例如 `git log` 與 `git merge-base --is-ancestor`，前面帶著 `cd ... &&`，結果被 lib/guard.js 以「writes to disk」拒絕；但不帶 cd 的 `git -C <path> status` 卻能通過。疑似 `cd` 或 git 本身被一律判成寫入。鄰近條目 docs/90-agent/todo/guard-3.md 是同一區（writesFiles 判斷）但不同的 bug：那條是讀 context.js 被當寫入。這一條留待之後討論，現在不實作。

要變成：先查清楚是 cd 前綴還是 git 動詞造成誤判，再讓唯讀的 git 指令（log、merge-base --is-ancestor、status 等）不論前面有沒有 cd 都不算寫入，真正會改動磁碟的 git 指令仍算。

完成條件：有測試確認 `cd <dir> && git log` 與 `cd <dir> && git merge-base --is-ancestor a b` 不算寫入，而會寫入的 git 指令仍被擋下。
