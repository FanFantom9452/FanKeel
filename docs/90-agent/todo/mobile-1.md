---
label: mobile
title: 範圍面板｜點擊間距 2px
description: 現在：/m 範圍面板（m-scope-sheet）的搜尋輸入 `.m-own`（`station-ui/src/components/Mobile.css:47`）與相鄰 a.m-btn 只隔 2px。缺什麼：設計規則要求點擊目標至少相隔 8px。不補會怎樣：手機上容易點錯，render 審查每次都報同一個 finding。
state: ready
---

來源：verify render review, task-20261121T201432, station-ui/src/components/Mobile.css:47（0.252.0, 146991d1d）
要做成：把範圍面板內 .m-own 與相鄰 a.m-btn 的間距加到至少 8px。
完成條件：412×900 下範圍面板的點擊目標相隔至少 8px，並由 station-ui/src/components/MobileCss.test.tsx 的測試守住。
