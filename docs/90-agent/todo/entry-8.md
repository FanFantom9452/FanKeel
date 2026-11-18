---
label: 帳號
title: 進行中帳號｜與花費頁不同
description: 現在：進行中卡片與手機徽章的帳號只讀 Desktop 資料夾與設定目錄的登入帳號，已停止的工作階段拿到的是登記表第一次記的帳號。 缺什麼：沒有讓 hook 每次 touch 把目前帳號記進登記表，accountFor 也沒去讀。 不補會怎樣：進行中卡片、用量列與花費頁可能顯示不同帳號，使用者會以為帳號對錯了。
state: done
done:
  at: 2026-11-18
  sha: 5a854fc72
  disposition: done
  session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
---

來源：task-20261116T014749 的整支分支審查；docs/90-agent/reference/station.md:1010。lib/station.js 的 accountFor（約 566-570，用在約 648 與 835）先讀 Desktop 資料夾再讀設定目錄登入帳號，從不讀 CLAUDE_CODE_ACCOUNT_UUID（station 程序看不到工作階段的環境變數），也不讀登記表的 accounts 歷史；已停止的工作階段拿到 registry.account（最早那個），不是 accounts 最新一筆。
應改成：hook 每次 touch 把目前帳號記在登記表的該項目上，accountFor 讀它。
完成條件：測試斷言同一個工作階段的進行中卡片、手機徽章、用量列與花費頁顯示同一個帳號，停止後也取最新一筆；node scripts/todo-check.js 與全套測試全綠。

## 完成紀錄

工作階段的帳號一律取 accounts 裡最新的一筆，進行中、手機、用量與花費頁顯示同一個帳號。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit 5a854fc72
- commit c62693f79
