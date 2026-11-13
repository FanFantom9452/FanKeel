---
label: station
title: 監控站｜清單專案的鍵
description: 現在：session 的頁面鍵仍是 root + '/' + project（lib/station.js:896、1176、1379），清單上資料夾以外的專案頁鍵已是絕對路徑。缺什麼：session 列沒用 pkeyFor，且 task.js start 存的是清單名字不是路徑。不補會怎樣：該專案的 session 對不上它的頁，station.hide 也藏不到它的 session。
state: ready
---

來源：todo-sweep 組 B 的 Task 3 審查（record-6 完成後發現）。要做成：session 的頁鍵經 pkeyFor，並先用清單把名字解析成路徑。
完成條件：清單上資料夾以外的專案，其 session 與 docs、todos 同一把鍵，station.hide 能藏它的 session，有測試。
