---
label: stall
title: 整機卡頓｜同步監看暫存檔
description: 現在：11-13 Trovara session 整機卡 16 分鐘，判官判定不是瀏覽器，頭號嫌疑是 Synology Drive 監看整個 F:\ymlab。 缺什麼：卡住當下的程序快照與 daemon.log；黑名單有效但只擋上傳，12.5 分鐘 703 個事件有 698 個是 .fankeel 暫存檔，最大宗是 build/timing/<date>.jsonl。 不補會怎樣：再卡時仍分不出是同步程式、fankeel 全套件 63 並行，還是別的程序。
state: watch
link: lib/timing.js
group: 整機卡頓
timing: if: 任一 session 再次整機卡頓
stamp: 2026-11-13
---

來源：docs/90-agent/judgements/2026-11-13-trovara-session-stall.md（照 pick:）；design 已核准、未實作：.fankeel/build/task-20261113T080342/design.md。

量測（daemon.log 2026-11-13 19:51–20:04）：PushEvent 703，.fankeel 698，cannot pass filter testing 518；timing jsonl 303、build/pane 43、.git 1。session 1 黑名單與 SynologyDriveClientBlacklist 一致；session 2 是 JSSC 唯讀，不管。

使用者限制：專案不能與 NAS 分開；.git 不同步是為了跨機器 git 不壞，不改。

再發生時要做：重開機前先存程序快照（Get-Process 依 CPU 排前 25 → %USERPROFILE%\stall.txt），並保留 SynologyDrive\log\daemon.log*；若快照指向 cloud-drive-daemon，就實作 design：lib/timing.js 的 dirFor 與 lib/panestate.js 改寫到 %LOCALAPPDATA%\fankeel\<專案雜湊>\。判官另三項 patch（render 審查員絕對路徑、suite 跨專案減半、hook 逾時紀錄）一併評估。

完成條件：再次卡頓時有快照與 log 可對照，並依結果實作或結案。
