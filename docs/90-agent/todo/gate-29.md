---
label: gate
title: 預答與 gate 要程式強制
description: 預答題問錯時機、preanswer 與 away 範圍不清、gate.js 讀不到同則訊息的 plain 四行；換站順序要寫成規則並由程式強制，規則需與使用者設計。
state: decision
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
