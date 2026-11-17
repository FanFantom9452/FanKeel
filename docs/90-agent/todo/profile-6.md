---
label: profile
title: profile｜`land.push` 仍擋
description: 現在：交棒或 task.js away 之後，guard 對 push 一律擋下，profile 的 `land.push` 為 true 也一樣，deny 說 no profile key lets a push run after the handover。 缺什麼：使用者判定 `land.push` 為 true 時 land 站自己的 push 放不放行，放行就改 `lib/guard.js` 的 landAllows。 不補會怎樣：profile 說要 push，交棒後的 land 仍停下排隊，profile 被 hook 預設蓋掉，「profile 高於 hook 預設」守不住。
state: decision
link: lib/guard.js
---

來源：profile-5 的鍵對規則對照表（docs/90-agent/reference/profile-keys.md 的 land.push 列，2026-11-18 TODO 全表盤點）。證據：lib/guard.js 的 landAllows 對 kind push 回空陣列（約 989 行），stopLayer 在 land.push 不是 false 時印 Stopped by the handover: no profile key lets a push run after the handover（約 1067 行）。lib/guard.js 這次屬 B 組，所以 profile-5 只記判決、不改檔。
要做成：使用者決定 land.push 為 true 時，交棒後 land 站自己的 push 放不放行；放行就在 landAllows 加 push 一支，只認推目前分支到它的上游。
完成條件：tests/hook-reads-profile.test.js 多一條測試：land.push 為 true、stage 為 land、交棒後，preanswerHit 對 git push 回 null，land.push 為 false 時仍回 push；或使用者判維持現況，profile-keys.md 的 land.push 列改成一致並寫明理由。
