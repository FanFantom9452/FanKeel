---
label: 帳號
title: limits login 欄位｜沒人讀
description: 現在：hook 每次記錄用量讀數時會寫下 login（CLI 登入的帳號，與環境帳號不同時才有），但沒有任何頁面或程式讀它。 缺什麼：決定要顯示它，還是把它當死欄位刪掉。 不補會怎樣：每筆讀數多寫一個沒人看的欄位，同一個工作階段登入帳號與環境帳號不同時，使用者也看不出來。
state: done
done:
  at: 2026-11-18
  sha: 820dec47d
  disposition: done
  session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
---

來源：task-20261116T014749 的整支分支審查。hooks/pane.ts:182-195 的 recordLimits 會寫 login（.claude.json 的登入帳號與環境帳號不同時），lib/live.js:279 的 sightOf().login 也有這個欄位，但 lib/quota.js:133 只解析 account，registry touch 從不讀 login，沒有任何頁面顯示它。
應改成二選一：(a) 顯示——花費頁在某個工作階段的 CLI 登入帳號與環境帳號不同時加一行註記；(b) 把 login 當死欄位從 hooks/pane.ts 與 lib/live.js 拿掉。
完成條件：選 (a) 時花費頁有測試斷言兩帳號不同才出現註記；選 (b) 時 grep login 在這三個檔案不再出現，且測試全綠。

## 完成紀錄

選了不寫 login：limits 列與 sightOf 不再帶 login，相關文件一併更新，測試全綠。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit cb5e7df72
- commit 4889d169e
- commit 820dec47d
