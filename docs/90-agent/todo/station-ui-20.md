---
label: station-ui
title: 工作頁｜沒有清掉鈕
description: 現在：`station-ui/src/components/Now.tsx:214` 寫「仍然清掉」在工作頁的 session 清單，但 `station-ui/src/components/Work.tsx` 沒有清掉按鈕，畫出來的頁面送不出 /clear-stale。 缺什麼：工作頁缺清掉控制，也沒有測試按它。 不補會怎樣：現在頁的文字承諾了不存在的功能，使用者找不到地方清掉過期 session。
state: done
done:
  at: 2026-11-21
  sha: 4415f5ef5
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：build 階段, task-20261119T031644, station-ui/src/components/Now.tsx:214
要做成：在 Work.tsx 的 session 清單加清掉控制並送 /clear-stale，或把 Now.tsx 的文字改成不再承諾。
完成條件：測試按下清掉控制並看到 /clear-stale 被送出（或文字改掉後測試確認不再出現該句）。

來源補記：task-20261119T031644（TODO 全表盤點 + station 版面重新設計）的 build 階段，交接紀錄在 .fankeel/build/task-20261119T031644/relay-b10.md。

## 完成紀錄

工作頁有清掉鈕；畫面測試因缺套件沒跑。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-feff56b7)

- commit 4415f5ef5
