---
label: pane
title: station 看得到 Pane 完整資訊
description: 點 Pane 底部 This session on station 要看到當前 Pane 的完整內容，含 away 時授權與攔截的指令；現在 station 只有攔截卡
state: done
link: hooks/pane.ts:388
done:
  at: 2026-11-13
  sha: 964a64e88
  disposition: done
---

來源：2026-11-12 使用者在 TODO 大批次任務中問：away 時 terminal 右側 Pane 列出授權了哪些指令，希望 station 也看得到，且點 This session on station 能看到 Pane 完整資訊。
現況：assets/station/session-page.js:589 已有攔截卡（lib/intercepts.js）；hooks/pane.ts:388 stationOf 只產連結，Pane 內容沒有落盤，station 讀不到。
要做：Pane 每次更新時把畫面資料寫到 .fankeel/pane/<session>.json；station session 頁加 Pane 分頁讀它，把授權／放行清單與攔截卡併在一起。
完成條件：away 期間 Pane 列出的每條授權指令，在 station 該 session 的 Pane 分頁都看得到且內容一致，並有一條測試比對兩邊資料。
