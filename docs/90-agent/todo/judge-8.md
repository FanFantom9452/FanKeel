---
label: judge
title: 判決修正｜留記號
description: 現在：判決被後一份修正後，舊檔沒有任何記號，why.js 仍原樣列出。缺什麼：record 的 --supersedes 參數與 why.js 的記號。不補會怎樣：讀到舊判決的人會採用已被推翻的結論。
state: done
done:
  at: 2026-11-14
  sha: 8c1dd9ac1
  disposition: done
  session: bcd92c3e-febb-44b6-9ab7-10719ceb032c
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md。判決被修正時留記號：judge.js record 加一個參數（例 --supersedes <舊判決>），在舊檔 front matter 蓋一欄；scripts/why.js 在該列印記號（現 scripts/why.js:166 只按日期排）。實例：docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md:76 修正了 collide 判決的「升版零重複」，但舊判決讀起來仍是原結論。

完成條件：對 collide 判決跑一次帶參數的 record 後，why.js 命中 collide 的列印出「已被 overlap 修正」記號；不帶參數時舊檔 front matter 不變。

## 完成紀錄

judge.js record --supersedes 在舊判決蓋上修正記號，why.js 命中時印出已被修正。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-bcd92c3e)

- commit 7e9b719a7
- commit 523bdba29
- commit 8c1dd9ac1
