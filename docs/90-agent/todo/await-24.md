---
label: await
title: await 的 PAGE_TAB 缺 verify
description: 等待指令的頁面對照表缺 verify 與 audit，等待時不印這兩關的頁面連結
state: done
done:
  at: 2026-11-10
  sha: 03852c128
  disposition: done
---

來源：2026-11-10 TODO 全表盤點的 build 收尾，整枝審查與各組報告留下的遺留項。 scripts/await.js 第 197 至 201 行 PAGE_TAB 沒有 verify 與 audit，plan 也指向舊的 plan 分頁而非新的 gate 分頁，註解仍寫 gate 分頁只含 survey、design、build、land。完成條件：verify、audit、plan 的 gate 等待時印出指向新 gate 頁的 page 行，並有測試在移除對應項目時轉紅。
