---
label: pane
title: Pane｜Agents 樹不能逐層收合
description: 現在：Agents 樹只有整塊標題列一個收合鈕，而且只畫一層子節點。缺什麼：每個有子節點的節點沒有自己的收合開關，孫節點完全不顯示。不補會怎樣：agent 一多就只能整塊收或整塊展開，看不到深層 agent，也無法只收掉某一支。
state: done
done:
  at: 2026-11-18
  sha: 2c75b05f2
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：同一個 session、2026-11-17，使用者希望 Agents 樹能逐個父節點收合與展開子節點。

現況：唯一的收合是整個區塊的標題列（`hooks/pane-status.ts:559`，`head()` 在 :199，press 為 'fold'）。`hooks/pane-status.ts:565` 只畫 n.kids 一層，所以孫節點不會出現，雖然計數有算進去。樹由 `hooks/pane-agents.ts:210` 的 agentTree 建立，子節點依 parentAgentId 在 :225-228 掛上。

應變成：每個有子節點的節點有自己的收合開關，可畫任意深度，收合狀態像區塊收合一樣被保存。

完成條件：三層樹的測試中，切換某節點只隱藏與顯示它自己的後代，展開時孫節點會畫出來。

## 完成紀錄

代理樹可以逐層收合，收起時標出子樹花費合計。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 1e2cec6d8
- commit 60ab24106
- commit 2c75b05f2
