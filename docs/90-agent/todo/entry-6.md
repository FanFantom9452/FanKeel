---
title: 任務交件聯鎖｜五處防護缺口
description: 現在：task 層檢查可用，但 --task-baseline 可重跑、complete 不比對 run 屬於哪個任務、--plan 解析基準不同、兩支腳本讀工作樹的 suite.json、檢查不核對 HEAD 等於 sha。 缺什麼：五條各一個防護與測試。 不補會怎樣：中途重跑基準或改 suite.json 會讓紅看起來是綠，別的任務或別的樹的紀錄能放行這個任務。
state: done
done:
  at: 2026-11-18
  sha: 76c2897ee
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：task-20261115T200411 build 的整支分支 review 找到前三條，verify 的對手審查找到後兩條。五條都沒修：
(1) scripts/suite.js 的 --task-baseline 沒有擋第二次執行，順序只靠 skill 文字；verify 冒煙測試確認跑兩次都結束碼 0，第二次覆寫基準。
(2) scripts/ledger.js complete 只比 head sha 與 ok，不比 run.n 與 range 起點。
(3) scripts/suite.js 的 --plan 以 cwd 解析而 ledger.js 以 --root 解析。
(4) scripts/suite.js 的 task 層讀取與 scripts/ledger.js 的 complete 拒絕都讀工作樹的 suite.json：任務提交若刪掉 task 陣列，--task 印 no task tier 並以 0 結束，complete 不拒絕；suite.json 壞掉時 suite.js 結束碼 2，ledger.js 卻當作沒有 tier。
(5) scripts/suite.js 的 --task 在工作樹跑檢查，沒有核對 HEAD 等於 range 尾端的 sha、也沒核對樹是乾淨的，結果卻記在那個 sha 底下，complete 就信它。
完成條件：每條各有一個測試在拿掉防護時變紅；--task-baseline 在已有 runs 時拒絕或明說；complete 比對 run.n 與 range；兩支腳本對同一個 --plan 字串得到同一個 task-check.json；suite.json 從 range 起點的 commit 讀，或壞掉時兩邊同樣拒絕；--task 在 HEAD 不是 sha 或樹不乾淨時拒絕。

## 完成紀錄

五處防護都補上：基準不重跑、complete 比對 run 與範圍起點、從起點讀 tier、--task 核對 HEAD 與乾淨的樹。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 19cf4bdaf
- commit 12d5e6e0e
- commit 04541a019
- commit 1daadff90
- commit 76c2897ee
