---
label: away
title: auto mode 硬停｜沒實測紀錄
description: 現在：在 auto mode（不必每步確認的自動模式）下，`lib/guard.js` 的 decider（決定要不要硬停、等人回答的判斷）有沒有真的實測過，目前不確定；使用者已決定不主動去跑。 缺什麼：一份實測紀錄，可能在 task-20261104T200130 的紀錄或 away-1 那張條目裡，找不到就要實跑一次。 不補會怎樣：沒辦法確定真實 auto mode 下硬停會照設計發生；等有人真的遇到硬停，再拿那次紀錄對照 decider。
state: watch
link: lib/guard.js
group: auto mode 硬停
timing: if: 有人在真實 auto mode 遇到硬停
stamp: 2026-11-08
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md；docs/90-agent/judgements/2026-11-05-recent-optimizations-review.md:58 的選項，使用者在 …-rejudge.md:139 說現在就做。不確定實測是否做過：要查 docs/90-agent/records/task-20261104T200130 與 away-1 這張 TODO。

要做：先找實測紀錄；找不到就在真實 auto mode 下跑一次硬停，觀察 decider 的行為。

涉及檔案：lib/guard.js、hooks/guard.js（只讀，視結果）、records/task-20261104T200130、結果寫入的 record。

完成條件：實測紀錄已找到，或已實跑，且結果記錄在案。

11-08：task-20261107T230812 的 survey gate 上，使用者決定由 Ready 降為 Watch，不主動實跑；等有人在真實 auto mode 遇到硬停，再拿那次的紀錄對照 lib/guard.js 的 decider。
