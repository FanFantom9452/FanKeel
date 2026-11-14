---
label: why
title: 跨專案查｜一次只查一個專案
description: 現在：why.js 一次只查目前專案的 docs。缺什麼：沒有一次查多個專案的旗標。不補會怎樣：跨專案的決策要逐個專案手動查。
state: done
group: home-repo
timing: after: 專案清單｜沒有宣告的路徑地圖
stamp: 2026-11-14
done:
  at: 2026-11-14
  sha: 6844710f5
  disposition: done
  session: 27ffc78a-d0f9-4068-8502-5acb1d0995ea
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五

要做成：清單來源為目前登記簿的專案清單，排在「專案清單｜沒有宣告的路徑地圖」之後。

完成條件：`why.js <詞>` 加一個旗標後，一次列出目前登記簿的專案清單上每個有 `docs.json` 的專案的命中列，每列標出專案名，有測試；不加旗標或沒有清單時輸出不變，有測試。

## 為什麼還開著

依賴專案清單條目先完成。重複檢查無。

## 完成紀錄

why.js --projects 一次列出專案清單上每個有 docs.json 的專案的命中列，每列標出專案名。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-14-27ffc78a)

- commit 6844710f5
