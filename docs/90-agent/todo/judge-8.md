---
label: judge
title: 判決修正｜留記號
description: 現在：判決被後一份修正後，舊檔沒有任何記號，why.js 仍原樣列出。缺什麼：record 的 --supersedes 參數與 why.js 的記號。不補會怎樣：讀到舊判決的人會採用已被推翻的結論。
state: ready
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md。判決被修正時留記號：judge.js record 加一個參數（例 --supersedes <舊判決>），在舊檔 front matter 蓋一欄；scripts/why.js 在該列印記號（現 scripts/why.js:166 只按日期排）。實例：docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md:76 修正了 collide 判決的「升版零重複」，但舊判決讀起來仍是原結論。

完成條件：對 collide 判決跑一次帶參數的 record 後，why.js 命中 collide 的列印出「已被 overlap 修正」記號；不帶參數時舊檔 front matter 不變。
