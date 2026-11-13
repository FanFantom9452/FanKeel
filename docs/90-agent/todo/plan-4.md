---
label: plan
title: 計畫｜缺版本章
description: 現在：計畫引用 path:line，但不記是依哪個 commit 寫的，同一個 checkout 有多個 session 在改。 缺什麼：計畫表頭沒有 **Planned at:** 版本章，brief 產生時也不比對任務檔案有沒有被改過。 不補會怎樣：動工的人照著已過時的行號做，要到出錯才發現。
state: ready
---

來源：docs/90-agent/judgements/2026-11-13-video-five-repos.md 值得拿的五件第 2 件；借自 shadcn/improve references/plan-template.md:27-30。要變成：計畫表頭（skills/fankeel-plan/SKILL.md:112-124）加 **Planned at:** <sha>；scripts/ledger.js lint 報告缺這一行的表頭；產生任務 brief 時對該任務的 Files 跑 git diff --stat <sha>..HEAD，有變動就在 brief 開頭加一行提醒。
完成條件：缺版本章時 lint 報錯，有測試；計畫寫好後該任務檔案被改過，brief 開頭多一行提醒，有測試。
