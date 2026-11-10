---
label: test
title: 抽樣突變檢驗測試是否有意義
description: 全 suite 抽樣突變，量測殺率並分類只釘文字的測試
state: done
link: lib/suite.js
done:
  at: 2026-11-10
  sha: c2646bdea
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源是使用者問「是否每個測試都是有意義的」（2026-11-09）。為什麼開：2026-10-19 判決只查 312 檔是否過期（模組、路徑還在），逐檔讀過約 15 檔，沒查程式壞了測試會不會紅；現在 tests/ 約 826 個測試檔；粗略掃描約 94 檔讀 skill 或 md 內容，有些是 audit 刻意倚賴的釘文字，不證明功能正確。與 test-17（列失效與重複測試）、verify-4（單次 verify 記殺率）不同：本條是全 suite 抽樣。做完的樣子：抽樣故意改壞程式、記錄殺率與存活的突變；把只釘文字的測試分類（刻意保留／可換成行為測試／可刪）；產出一份清單與數字，刪除與否由使用者決定。注意 verify-7 提到 worktree 裡 node --test 可能跑不起來。

2026-11-10：抽樣 30 個測試檔各改壞一行（seed 20261110），報告在 docs/90-agent/reports/2026-11-10-test-mutation-sample.md。殺率 6 of 30（20%），24 個突變存活（多半是該行沒有測試釘住，不等於測試無用；樣本全是 code 類，沒有 text-pin 可分類）。沒有刪除或修改任何測試，刪除與否等使用者決定。

2026-11-10（擴大抽樣）：另抽 30 個測試檔（seed 20261111，不與第一批共用測試檔，也不重複同一行），一次只改一個、在獨立 worktree 逐一單檔 node --test。第二批殺率 12 of 30（40%），兩批合計 18 of 60（30%）。兩批不一致，20% 不是穩定的數字。第二批有 6 個 text-pin 全部存活，只看 code 類是 12 of 24（50%）；尚未檢查哪些存活是等價突變。render-expect、render-stress 基線就紅，已丟棄。報告在 docs/90-agent/reports/2026-11-10-test-mutation-sample.md。沒有刪除或修改任何測試，刪除與否等使用者決定。

## 完成紀錄

第二批抽樣 30 檔殺了 12 個，兩批合計 18 of 60；6 個只釘文字的測試已分類，全部建議保留，刪不刪由使用者決定。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit d461a51b3
- commit ec81cf805
- commit c2646bdea
