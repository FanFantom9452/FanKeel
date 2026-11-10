---
label: station
title: 真頁面 305px 橫向捲動未量
description: task 17 只改 keel 頁首 padding，沒量真實頁面在 305 與 412 是否還橫向捲動。
state: done
done:
  at: 2026-11-10
  sha: 6f77641fb
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

Task 17 of patrol 3 changed only the keel mast padding below 1000px. Its stand-in header fits at 305px with or without the rule, so the goal of no sideways scroll at 305px was never measured on the real pages. The render reviewer saw page and mast overflow at 305 on home, live, sessions, days, project and settings on the old server, plus live-page y at 412. Re-shoot those with a server restarted from HEAD, name the surviving overflowing block per page, and fix them.

## 完成紀錄

305px 的真頁面測試改用 a11y 的 reflow 量法，每條路由都量橫向捲動。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit 95147aceb
- commit 6f77641fb
