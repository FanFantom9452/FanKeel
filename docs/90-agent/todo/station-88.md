---
label: station
title: 真頁面 305px 橫向捲動未量
description: task 17 只改 keel 頁首 padding，沒量真實頁面在 305 與 412 是否還橫向捲動。
state: ready
---

Task 17 of patrol 3 changed only the keel mast padding below 1000px. Its stand-in header fits at 305px with or without the rule, so the goal of no sideways scroll at 305px was never measured on the real pages. The render reviewer saw page and mast overflow at 305 on home, live, sessions, days, project and settings on the old server, plus live-page y at 412. Re-shoot those with a server restarted from HEAD, name the surviving overflowing block per page, and fix them.
