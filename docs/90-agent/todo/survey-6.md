---
label: survey
title: survey 漏模組：分析怎麼補
description: survey 盤點會漏掉既有模組（8 題比對出 3 例）；另開 session 分析要優化 map、加模組對帳或別的做法，不預設解法 — [skills/fankeel-survey/SKILL.md](skills/fankeel-survey/SKILL.md).
state: done
link: skills/fankeel-survey/SKILL.md
done:
  at: 2026-11-13
  sha: ecfa726e5
  disposition: done
---

來源：2026-11-12 判決 84（docs/90-agent/judgements/2026-11-12-design-ux-thinking-weak.md）的症狀二。使用者原話：「SURVEY 那個會漏掉模組的也記錄成 TODO 我再開新的 SESSION 去專門分析 看看要怎麼樣 才能改善 看要 優化 MAP 還是甚麼」。判決 84 的證據：搜尋詞由 brain 自選，skills/fankeel-survey/SKILL.md:361 沒有對帳步驟，gate 前沒有第二眼，後面各站也不攔；8 個任務比對出 3 例，確定的只有 1 例。

要做成：另開 session 專門分析怎麼讓 survey 不漏模組，不預設解法。候選方向至少含：優化 map（讓 .fankeel/map.md 的模組列更完整、更貼近程式）、survey 報告加 modules: 對帳列（touched／not touched／not checked）、survey.js --affected 改必做、audit 後攔 survey-miss、survey brain 升 opus；也可提出別的。

量測門檻（判決 84 的 would flip if）：對帳或 map 改善上線後，八個任務仍有兩個以上在後面的站冒出 survey 沒列的既有模組，或使用者確定漏模組從九月下旬就開始，才動 lib/stages.js:791 讓 survey 改用 opus（survey brain 花費約 ×2，佔整體多少沒量）。

完成條件：一份分析報告說明各方向的效果、花費與取捨，使用者挑定一個，並寫出怎麼驗證（沿用上面兩組數字）。

## 完成紀錄

照判決 85 上線量漏（survey.js --miss）、鄰居對帳（--neighbours 與 modules: 列）、分站裁切事實行，survey 改用 opus；之後以 8 個任務裡有幾個 survey-miss 不是 0 判斷效果。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-ae760e63)

- commit e61d8e0
- commit 1739f88
- commit 7b5b353
- commit 65c8298
- commit 3d1ce85
- commit 8bf8cb3
- commit 988ed44
- commit 91423e0
- commit a6b6ce8
- commit 67d4b04
- commit 2b15379
- commit 4b5190d
- commit b06a997
- commit 1f9a926
- commit e528ea9
- commit 468889b
- commit 1690668
- commit 9c9a4f8
- commit 5b1592b
- commit d069706
- commit 09ae540
- commit 1157369
- commit 48d7e97
- commit bd40b8e
- commit 2acdbf942
- commit ecfa726e5
