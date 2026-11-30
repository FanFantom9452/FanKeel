---
label: pane
title: Desktop 分頁｜標籤是 Plugin
description: 現在：Claude 桌面版右側面板分頁寫通用的「Plugin」配檔案圖示，`hooks/pane.ts:1519` 已傳 title fankeel 仍沒用。 缺什麼：plugin API 型別的 PaneOpenArgs 只有 id、title、focus、closeOnEscape、size，沒有 icon，title 只在開多個 pane 時畫成分頁，Desktop 分頁不看它。 不補會怎樣：使用者在桌面版永遠看到 Plugin，認不出這是 fankeel。
state: watch
group: Desktop 分頁標籤與圖示
timing: if: Claude Code 或 Desktop 發行說明、plugin API 型別新增讓 pane 設 Desktop 分頁標籤或圖示的方式（例如 $.ui.open 的 icon 欄位，或 Desktop 開始採用 title）
stamp: 2026-11-30
accept: 3595eaaff4df4b456cdbc33446b5c1539dbf3dc14e1f8c2f3b831ed4200e9b1e
---

來源：session dcde5e34 於 2026-11-30 使用者看到分頁寫 Plugin 而問；bundled-skills 2.1.330 plugin-authoring types/claude-code.d.ts 的 PaneOpenArgs，hooks/pane.ts:1519

## 要做的
- hooks/pane.ts 在 $.ui.open 把標籤與圖示一併傳過去，讓 Desktop 分頁讀作 fankeel 並配合適的圖示

## 驗收
- user: hooks/pane.ts 「Desktop 右側面板分頁顯示 fankeel 與圖示，不再是 Plugin」

## 不算完成
- skip: tests/pane.test.js
