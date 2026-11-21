---
label: station-ui
title: app.css｜重建與提交不一致
description: 現在：`npm --prefix station-ui run build` 重建的 `assets/station-v2/app.css` 是 174,604 B，提交的是 169,839 B，多 56 條 utility 規則；其他 bundle 一致。缺什麼：Tailwind 掃描範圍沒限在 `station-ui/src`，疑似掃到沒追蹤的 `station-ui/.fankeel/`（成因未證實）。不補會怎樣：乾淨樹與髒樹建出不同的 app.css，提交的 bundle 不能重現。
state: done
done:
  at: 2026-11-21
  sha: 4c3997917
  disposition: done
  session: 0b3f8979-0abd-47d1-b345-0796e082ab2c
---

來源：build 階段, task-20261119T031644, station-ui/vite.config.ts 與 Tailwind source globs
要做成：把 Tailwind 掃描限在 station-ui/src（或忽略 station-ui/.fankeel/），先確認成因
完成條件：乾淨樹與髒樹各建一次，app.css 逐位元組相同，且與提交的檔一致

來源補記：task-20261119T031644（TODO 全表盤點 + station 版面重新設計）的 build 階段，交接紀錄在 .fankeel/build/task-20261119T031644/relay-b10.md。

## 完成紀錄

app.css 早在 8c44f9d48 把掃描限在 src；這次在乾淨樹和工作樹各重建一次，兩份 app.css 與 repo 逐位元組相同。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-0b3f8979)

- commit 8c44f9d48
- commit 4c3997917
