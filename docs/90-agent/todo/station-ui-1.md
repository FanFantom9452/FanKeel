---
label: station-ui
title: 按鈕搜尋框｜點擊區焦點環缺
description: 現在：`station-ui/src/components/ui/button.tsx:23` 的 Button default 為 h-9、sm 為 h-8，只有 pointer-coarse 才升到 h-11；`station-ui/src/components/Docs.tsx:415` 的 input#dk-q 沒有自己的 focus-visible 樣式。缺什麼：非 coarse 指標下 tap target 低於 44×44，搜尋框缺可見 focus ring。不補會怎樣：觸控與鍵盤使用者難以點中、看不到焦點位置。
state: done
done:
  at: 2026-11-19
  sha: bc5571bac
  disposition: done
  session: 9ee11437-c379-4d13-928a-afa21ed78420
---

來源：audit, task-20261118T051205, `station-ui/src/components/ui/button.tsx:23`、`station-ui/src/components/Docs.tsx:415`
要做成：Button 各 size 的可點區達 44×44（或加擴張的點擊區），input#dk-q 與其他缺漏元件補 focus-visible ring。
完成條件：測試斷言 Button 最小尺寸與 input#dk-q 的 focus-visible 樣式，station-ui 測試與 suite 通過。

## 完成紀錄

Button 最小尺寸與 Docs 搜尋框 input#dk-q 的 focus-visible 都有測試斷言. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-9ee11437)

- commit bc5571bac
