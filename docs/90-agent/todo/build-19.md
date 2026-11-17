---
label: build
title: build 檔名｜平行計畫互蓋
description: 現在：build-g<n>.md 和 commit 檔用 newestPlan() 的檔名，不是派工 prompt 指名的計畫。 缺什麼：兩個檔名都取派工時那份計畫的 stem。 不補會怎樣：九份計畫同時跑時 commit 檔互相覆蓋，一組的工作沒提交要重派。
state: done
link: lib/handoff.js
done:
  at: 2026-11-18
  sha: d7548e544
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：bae6cf91 turn 2（I1 的 commit 檔被覆蓋、C1 的 commit 檔裝了 B 的區塊）；323df38a0 已加 stem 但仍取最新計畫。
要做成：lib/render.js:743-744、lib/handoff.js:116-121 改用 prompt 指名的計畫 stem。
完成條件：兩份計畫同時有 group 1 時，兩個 commit 檔名不同、內容各是自己的。

## 完成紀錄

平行計畫的 commit 檔改用各自的檔名，不再互蓋. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit d7548e544
