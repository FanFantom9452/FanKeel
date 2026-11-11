---
label: away
title: 離開後自動工作流不被誤攔截
description: 盤點近 200 個 session 的 hook／mod 攔截，重設規則或改為收工後腳本佇列
state: ready
---

使用者要判官（/fankeel-ask，深度分析）走過近 200 個 session，記錄每個被 hook 或 mod 攔截的指令（deny／block／refuse／硬停 ask），分類（真陽性或誤攔、哪個 hook、哪條規則），據此重設攔截規則：少攔，或把必須等的事改成腳本佇列（bat／sh），在使用者收工時執行，使 task.js away 之後一次誤攔不會讓整晚停擺。
相關已完成：「全部預答效果分析」（掃 6 個 session、31 次硬停、約半數誤攔、兩次約 10 小時等待）、「硬停在人不在時改為排隊」、「退回 build 的 gate 無預答」、「自訂預答攔截規則」；未完成：「確認 auto mode 硬停實測」、「外部事件叫醒、無人值守開工」；判決 docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。
完成條件：判官的判決已歸檔，含 200 個 session 的攔截清單與分類；攔截規則依判決修改或改為收工後執行的腳本佇列；一次實測離開流程整晚不因誤攔截停工。
