---
label: station
title: Enter 選字防護｜三處缺
description: 現在：assets/station/board-edit.js:719-720 已有輸入法選字防護，測試在 tests/board-edit-client.test.js:158。 缺什麼：assets/station/station.js:1687、assets/station/days-page.js:718、assets/tune/overlay.js:1109 三個文字框的 Enter 處理沒有防護。 不補會怎樣：在 macOS 或 Safari 用注音等輸入法選字按 Enter 時會提早送出；Windows Chrome 選字期間多半回報 Process，低風險。
state: ready
---

來源：docs/90-agent/judgements/2026-11-13-video-five-repos.md 值得拿的五件第 3 件；借自 meta/astryx IME_GUARD_DESIGN.md:47-52,70-71。要變成：三處都加 e.isComposing || e.keyCode === 229 就 return，比照 board-edit-client.test.js:158 補測試。若使用者從沒遇過，降為順手補強。
完成條件：三處都加 e.isComposing || e.keyCode === 229 防護並各有測試；另有掃原始碼的測試，文字框 Enter 處理少了防護就紅。
