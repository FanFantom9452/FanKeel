---
label: pane
title: Pane shell｜重載後清空
description: 現在：背景 shell 只在 `hooks/pane.ts` 的 tool.call 觀察器記進記憶體的 state.shells，mod 重載後清單是空的，重載前啟動的 shell 不會再被找回；Pane shell 分頁在跑 suite 時什麼都沒顯示。 缺什麼：成因還沒確認（重載，或 Desktop 的工具結果根本沒帶 backgroundTaskId），也沒有載入時從 tasks/*.output 重建清單的路。 不補會怎樣：別的 session 發版更新 plugin 時，這個 session 正在跑的背景 suite 在 Pane 上看不到，使用者以為沒跑。
state: decision
accept: 23b126f1d6f7d9649d096f9cc74768b3f16c5eb0e9e0a5f2a84e0203f2b16ab1
---

來源：session ba97e2ca, task-20261130T125112, `hooks/pane.ts`:1500-1510 與 `hooks/pane.ts`:1350

## 要做的
- hooks/pane.ts 先確認成因：查 pane 記錄 22:50 有無重載，及 Desktop 的 Bash 結果有無 backgroundTaskId；若是重載，載入時把 shellDirOf 找到的 tasks/*.output 中沒有結束行的檔重建成 state.shells

## 驗收
- user: hooks/pane-status.ts 「背景 suite 跑到一半重載 mod 後，Pane shell 分頁仍列出它」

## 不算完成
- touch: hooks/pane-status.ts
