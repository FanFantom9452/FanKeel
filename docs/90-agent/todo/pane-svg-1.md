---
label: pane-svg 型別診斷
title: `pane-svg.ts`｜43 個型別診斷
description: 現在：`hooks/pane-svg.ts` 在 LSP 下有 43 個 TypeScript 診斷，build 時延後處理。缺什麼：沒有人確認這些是真的型別錯還是缺型別宣告。不補會怎樣：之後改這個檔時，新的錯會藏在這 43 個裡看不出來。
state: ready
---

guard 修正（56c79cccf）沒有碰 `hooks/pane-svg.ts`，診斷是先前就有的。
完成條件：`hooks/pane-svg.ts` 的診斷歸零，或每一個都有寫明可忽略的理由。
