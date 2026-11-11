---
label: away
title: 離開後自動工作流不被誤攔截
description: 盤點近 200 個 session 的 hook／mod 攔截，重設規則或改為收工後腳本佇列
state: done
done:
  at: 2026-11-12
  sha: 37bf29b2f
  disposition: done
---

使用者要判官（/fankeel-ask，深度分析）走過近 200 個 session，記錄每個被 hook 或 mod 攔截的指令（deny／block／refuse／硬停 ask），分類（真陽性或誤攔、哪個 hook、哪條規則），據此重設攔截規則：少攔，或把必須等的事改成腳本佇列（bat／sh），在使用者收工時執行，使 task.js away 之後一次誤攔不會讓整晚停擺。
相關已完成：「全部預答效果分析」（掃 6 個 session、31 次硬停、約半數誤攔、兩次約 10 小時等待）、「硬停在人不在時改為排隊」、「退回 build 的 gate 無預答」、「自訂預答攔截規則」；未完成：「確認 auto mode 硬停實測」、「外部事件叫醒、無人值守開工」；判決 docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。
完成條件：判官的判決已歸檔，含 200 個 session 的攔截清單與分類；攔截規則依判決修改或改為收工後執行的腳本佇列；一次實測離開流程整晚不因誤攔截停工。

## 完成紀錄

離開後工作流強化這次完成：攔截都記日誌並在 station 彙總，11 種誤攔已修，plan 關卡選交棒後各站走 Recommended，收不回的動作排進收工清單。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-11-d3c73efb)

- commit 37bf29b2f
- commit 22ec4e982
- commit e08fe806d
- commit 46456ae8d
- commit 319866d94
- commit ceb9b5da1
- commit ee0d4472b
- commit b86b81f0d
- commit 2b1e5babc
- commit f828ce9de
- commit 093a2c0cb
- commit 3ed84788c
- commit 25eeb7c71
- commit cb7d6240c
- commit 127059239
- commit b28bcafba
- commit 9b783abab
- commit 0d93c835c
- commit 225ff564d
- commit 1696458b8
- commit 0d604026f
- commit b8c9f49ce
- commit a4278a0c1
- commit ec665045a
- commit 222c3f082
- commit cf22cce39
- commit 989e5419b
- commit d1a1ce5dd
- commit e61e0d9f8
- commit 9b1673007
- commit 63647b792
- commit 35371d834
- commit c07bcf014
- commit b66c8ea7d
- commit 6f8c27984
- commit e334dc58d
- commit 003082dfa
- commit 951a2462e
- commit 6844255f3
- commit dc7a89a7f
- commit 065e972ea
- commit c6267d233
- commit f14bf1819
- commit c16517d49
- commit f3d3d4d54
- commit 2b8dbb938
- commit 9ef2980bc
- commit 96f7bbf80
- commit b27dc0d92
- commit d53c10285
