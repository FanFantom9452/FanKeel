---
label: design
title: 桌面站載入補骨架屏
description: 守則第 5 條：session-body.js talkHtml、session-talk.js、station.js detailNote 的載入狀態只有「讀取中…」文字，改成與版面同形的骨架。要動 session-body.js、session-talk.js、station.js、station.css 四個檔，超過任務三檔上限。
state: ready
---

位置：assets/station/session-body.js:414,566-583（ses.talkLoading）、session-talk.js:25（stalk.loading）、station.js:794（det.loadingDetail）、i18n.js:110,146,312。做法比照手機頁的骨架（mobile.css 的 skeleton 規則），加測試固定載入態輸出骨架。
