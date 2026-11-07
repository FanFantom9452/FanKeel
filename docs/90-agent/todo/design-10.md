---
label: design
title: 桌面站載入補骨架屏
description: 守則第 5 條：session-body.js talkHtml、session-talk.js、station.js detailNote 的載入狀態只有「讀取中…」文字，改成與版面同形的骨架。要動 session-body.js、session-talk.js、station.js、station.css 四個檔，超過任務三檔上限。
state: done
done:
  at: 2026-11-08
  sha: 8f9300d69
  disposition: done
  session: bae6cf91-edfe-4e07-926c-1fffcee10540
---

位置：assets/station/session-body.js:414,566-583（ses.talkLoading）、session-talk.js:25（stalk.loading）、station.js:794（det.loadingDetail）、i18n.js:110,146,312。做法比照手機頁的骨架（mobile.css 的 skeleton 規則），加測試固定載入態輸出骨架。

## 完成紀錄

桌面站讀數、對話與細節分頁在資料回來前先畫骨架，land 時渲染發現展開的階段列骨架太窄，已改成撐滿長條欄。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-bae6cf91)

- commit c0c0977ca
- commit f1c9571ee
- commit b2773d865
- commit 8f9300d69
