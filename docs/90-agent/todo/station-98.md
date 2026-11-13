---
label: station
title: Enter 選字防護｜三處缺
description: 現在：看板編輯框已有輸入法選字防護，也有測試。 缺什麼：站台主頁、日程頁、調校浮層三個文字框的 Enter 處理沒有防護。 不補會怎樣：在 macOS 或 Safari 用注音等輸入法選字按 Enter 時會提早送出；Windows Chrome 選字期間多半回報 Process，低風險。
state: done
done:
  at: 2026-11-14
  sha: 6de9ccb43
  disposition: done
  session: bcd92c3e-febb-44b6-9ab7-10719ceb032c
---

來源：docs/90-agent/judgements/2026-11-13-video-five-repos.md 值得拿的五件第 3 件；借自 meta/astryx IME_GUARD_DESIGN.md:47-52,70-71。要變成：三處都加 e.isComposing || e.keyCode === 229 就 return，比照 board-edit-client.test.js:158 補測試。若使用者從沒遇過，降為順手補強。
完成條件：三處都加 e.isComposing || e.keyCode === 229 防護並各有測試；另有掃原始碼的測試，文字框 Enter 處理少了防護就紅。

## 完成紀錄

station 與 tune 三處文字框的 Enter 在選字中不送出，另有掃原始碼的測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-bcd92c3e)

- commit 6de9ccb43
