---
label: audit
title: gatereport、erd 缺 spy
description: 沒有測試證明這兩個模組不開網路連線
state: done
link: lib/erd.js
done:
  at: 2026-11-13
  sha: a7b76e430
  disposition: done
---

來源：2026-11-12 TODO 大批次的 audit（session 605f7e5a）。其他純函式模組有 socket spy 測試證明執行時不開連線，lib/gatereport.js 與 lib/erd.js 沒有，之後有人加網路呼叫也不會紅。要做：各補一個。
完成條件：兩個模組各有一個 socket spy 測試，執行時 net 連線次數為 0，且把 spy 的註冊拿掉時測試不會假綠。

## 完成紀錄

兩個模組各有一個測試證明執行時不開網路連線。把其中一個監聽註冊拿掉時，兩個測試都會轉紅。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-dc55dfdb)

- commit a7b76e430
