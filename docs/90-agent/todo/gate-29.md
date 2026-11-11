---
label: gate
title: 預答與 gate 要程式強制
description: 預答題問錯時機、preanswer 與 away 範圍不清、gate.js 讀不到同則訊息的 plain 四行；換站順序要寫成規則並由程式強制，規則需與使用者設計。
state: done
done:
  at: 2026-11-12
  sha: 37bf29b2f
  disposition: done
---

來源：2026-11-11 task-20261111T101035（TODO 全表盤點）。使用者要求：「那個預答還有這些 GATE 流程到時候要強制規定並且設計規則」。這次實際出的錯：
1. 預答題問錯時機。「先問完、剩下自己跑」（gate-22，已完成）定的是 plan／design 關卡核可後、`task.js stage` 前才問；`task.js stage plan` 印出的 preanswer 段也這樣寫。主控卻在剛進 plan 時就問，接著才問 Plan→Build 關卡，使用者以為同一件事被問了兩次。規則只寫在注入的文字裡，沒有程式擋。
2. 預答範圍不清楚：使用者以為選了全部預答（或 away）就不會再有關卡，但 plan 自己的關卡、build 的「hands」站內題（任務 5 要使用者打 /fankeel-ask）照樣會問。preanswer 和 `task.js away` 的差別，沒有地方對使用者講清楚。
3. gate 的 plain 四行：hooks/gate.js 兩次拒絕 AskUserQuestion（survey、plan 關卡），即使同一則訊息已經印出那四行；第二次是一字不差地印出的。看起來 hook 讀不到同一則訊息裡、tool call 之前的文字，只有單獨印一次再問才會通過。
4. 主控在換站時漏步驟（預答、plain、hands 題的先後），全靠模型自己記。

要變成：
- 一份規則（docs/90-agent/reference 下的頁或 stages 規則），寫明一站結束到下一站開始的固定順序：plain 四行 → 關卡 → （該站若是 plan/design）預答題 → hands 題 → `task.js stage`；也寫明 preanswer 涵蓋哪些關卡、站內題為什麼不預答、和 away 的差別。
- 由程式強制：例如 `task.js stage build` 在預答題還沒答時拒絕，或 gate.js 在關卡答完後直接帶出預答題；plain 檢查改成同一則訊息印出的也算。
- 要使用者決定：plan 關卡要不要也能預答；預答題要不要併進 plan 關卡本身（多一題），而不是另外一題。

完成條件：照錯的順序換站（例如沒答預答題就 `task.js stage build`）時，會被程式拒絕，並由測試證明；規則頁寫明上面的順序和 preanswer／away 的範圍；同一則訊息先印 plain 再問關卡，第一次就通過。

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
