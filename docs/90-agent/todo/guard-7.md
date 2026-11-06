---
label: guard
title: launch 硬停補上直接呼叫 .exe
description: 直接執行 WINWORD.EXE 之類的 GUI 程式未被 launch 硬停分類，補上並測試
state: done
link: lib/guard.js
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: 1235bd4b2
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。lib/guard.js:403 的 launch 規則只認 start／Start-Process 等寫法，直接呼叫 .exe 會漏過。

要做：把直接呼叫 GUI .exe（如 WINWORD.EXE）納入 launch 分類。

涉及檔案：lib/guard.js 與其測試。

完成條件：直接 .exe 啟動 GUI 程式被分類為 launch；有測試，拿掉規則測試會紅。

## 完成紀錄

預答期間直接呼叫 .exe 也會停在核准提示. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 1235bd4b2
