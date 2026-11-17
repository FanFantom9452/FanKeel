---
label: station
title: station v2｜全套功能還沒移植
description: 現在：station 前端 v2（React）只做了外殼、⌘K、首頁和 gate 抽屜，其餘頁面都連回舊的 vanilla 頁，Pane 的 Open station 也開舊頁，要等 9.6 MB 的資料每次重算，慢 1 到 1.8 秒。 缺什麼：舊頁每個功能搬到 /v2 做到完全對等，資料改成一頁只載入自己要顯示的部分。 不補會怎樣：舊頁永遠退不了場，Open station 一直慢，兩套前端要一起維護。
state: done
link: station-ui/src/components/Home.tsx
done:
  at: 2026-11-18
  sha: bcf54f834
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：docs/03-decisions/2026-11-12-station-react-v2.md 說 v2 第一段只出外殼、⌘K、首頁和 gate 抽屜，其餘頁面「each later」，目前仍連回舊頁 /（station-ui/src/components/Home.tsx:92），沒有任何開著的 TODO 追這件事。Pane 的 Open station 按鈕開舊頁 #/s/<id>（hooks/pane-status.ts:371），慢的原因是 assets/station/index.html:33 卡在 9.6 MB 的 station/station-data.js，scripts/station.js:645-654 每次請求都重算（1 到 1.8 秒），快取只有 2 秒（:473）。調查紀錄見 docs/90-agent/records/task-20261115T061851/survey.md。使用者 2026-11-15 明說：要全部移植、所有 station 功能、不可以做簡單遷移、要全套。

要變成什麼：v2 與舊頁完全對等。實作者先從 assets/station/ 盤點每一個舊頁面與功能（session 頁、gate 頁與看板編輯、TODO 面板、weekly、ERD、tour、手機 /m 等，以盤點為準），盤點清單就是檢查表，逐項搬到 /v2。資料路徑一併拆開：一頁只載入自己顯示的資料，不再整包 9.6 MB。Pane 的 Open station 改開 v2 的 session 頁。等對等驗過之後才退役舊的 /，不先退。

完成條件：盤點清單上每一項功能都在真實瀏覽器的 /v2 上能用，Open station 落在 v2 session 頁，首次繪製量測低於寫明的目標值（對照現在 1 到 1.8 秒的基線），舊的 vanilla 頁已退役。

## 完成紀錄

station 的 / 與 /m 改由 React 版供應，11 頁搬完，舊頁已刪. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit c27819601
- commit 49441c4f9
- commit 7c9fafed6
- commit f0354b7b7
- commit bcf54f834
- commit a76361f4f
