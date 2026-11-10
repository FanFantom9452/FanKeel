---
label: task
title: intends 只收一份 plan
description: task.js intends 只接受一份 plan，拆成七份的 patrol 要逐一跑
state: done
done:
  at: 2026-11-10
  sha: 5812de300
  disposition: done
---

來源：2026-11-10 TODO 全表盤點的 build 收尾，整枝審查與各組報告留下的遺留項，尚未處理，也不阻擋這次交付。 計畫被拆成多份 group plan 時，task.js intends 只接受一份 plan 檔，無法一次記錄整批的 intends 與鄰居警示，七份 plan 要跑七次。完成條件：intends 接受多個 plan 路徑並合併記錄，有測試證明兩份 plan 的檔案都被記進去。
