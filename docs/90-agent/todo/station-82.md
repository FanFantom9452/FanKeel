---
label: station
title: cards/ 加進 .gitignore
description: lib/taskcard.js 寫出的 cards 檔既未追蹤也未被 ignore，git status 一直顯示 ??，並留有 .json.<pid>.tmp 殘檔
state: ready
link: docs/90-agent/judgements/2026-11-08-whole-project-migrate.md
---

來源：docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §一盤點表（另見 docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md §四「不借」段）。缺口：lib/taskcard.js:98-104 的 cardFile 寫 .fankeel/cards/<sessionId>.json，.fankeel/.gitignore 現有 sessions/、map.md、build/、index.html、station/、worktrees/、sensitive.txt、station.bat、station.sh、bundles/、imports/、tmp/，沒有 cards/；git status 顯示 ?? .fankeel/cards/，本機 79 檔 281K，含 .json.<pid>.tmp 殘檔。第一刀：在 .fankeel/.gitignore 加一行 cards/。也順便查殘檔 .json.<pid>.tmp 是寫入中斷還是 rename 失敗留下（lib/taskcard.js:98 附近），有成因再另開條目。完成條件：git status 不再列 .fankeel/cards/；git check-ignore .fankeel/cards/x.json 回 0。
