---
label: station
title: gate 頁的英文字面沒進字串表
description: gate-tab.js 的 held、task、lint 等標籤在中文介面仍是英文
state: done
done:
  at: 2026-11-10
  sha: ed7aa416a
  disposition: done
---

來源：2026-11-10 TODO 全表盤點的 build 收尾。 assets/station/gate-tab.js 的 gateVerify 與 gatePlan 內 held、did not hold、task、constraints、lint、reviewer、docs、fixed here、adversary、routed、clean 等標籤直接寫成英文，沒有走 loc() 與 i18n.js，中文介面會看到英文。完成條件：這些字串都進 i18n 表，中文介面下頁面截圖不再出現英文標籤。
