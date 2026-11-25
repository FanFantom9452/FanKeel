---
label: stall
title: 遠端桌面｜卡頓三因待處理
description: 現在：長時間 build 與驗證時遠端桌面特別卡；11-25 的卡頓報告指出三個原因：網路延遲、session 自身負載、Defender 掃描。 缺什麼：卡頓監看程式沒裝所以沒有平靜時的對照基準；Chrome 遠端桌面一直走中繼而非直連；Defender 沒有排除專案資料夾。 不補會怎樣：每次長 session 遠端桌面都會卡，仍分不出該改網路、降負載還是加排除。
state: done
done:
  at: 2026-11-26
  sha: b1e690f50
  disposition: abandoned
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：2026-11-25 跑 /fankeel-stall，報告 C:\Users\user\.claude\fankeel\stall\report-20261124T174109Z.md。使用者說長時間 fankeel build 與 verify 時遠端桌面特別卡。

三個可能原因：
1. 網路延遲：連 1.1.1.1:443 花 2031 ms，基準是 40 ms；Chrome 遠端桌面（chromoting）每張快照都是 connection: relay，從沒直連。
2. session 自身負載：CPU 衝到 76.6%（headless Chrome 渲染與 node 測試套件）；git 一次花 9048 ms，平靜時 153 到 192 ms；當時有 3 個 agent worktree 與另外 29 個程序；取樣程式自己也逾時（powershell ETIMEDOUT）。
3. Defender 的 MsMpEng.exe 在多數快照是 CPU 最高的程序（最高 9%，記憶體 1.3 到 2 GB），在掃這些大量檔案變動。另記：tsserver.js 佔 4.45 GB，vmmemWSL 佔 4.56 GB。

卡頓監看程式（stall watchdog）當時沒裝，所以沒有平靜基準。使用者開了 Windows 安全性但沒改任何設定。

下次要決定：
- 裝監看程式：node scripts/stall.js watch install。
- 查 chromoting 為何走中繼不走直連（3478/UDP、NAT、防火牆）。
- 是否替 F:\ymlab\fankeel 或其 worktree 加 Defender 排除。
- 是否在長 session 限制同時進行的渲染與測試，或清掉殘留 worktree。

完成條件：監看程式已安裝，且有平靜基準的卡頓報告顯示 chromoting 直連（非 relay）、build 時網路延遲接近基準；或使用者對上述每一項明確決定。

2026-11-25 2026-11-25 補記：11-24 這份報告列的三個原因都不是元兇。真正拖慢機器的是孤兒 `find / …`：11-24 17:41Z 的快照裡已經有 3 支，parent 都是 null，每支 CPU 只有 1.5%，報告只按 CPU 排序所以沒列出。11-25 結束其中一支（PID 52488，跑了 2 小時 40 分）後，整機 CPU 從約 10–12% 降到 0.1%，遠端桌面恢復順暢。後續分成三筆：「guard｜find -name 放行全碟」擋下這種搜尋、「stall 報告｜漏看孤兒程序」讓報告先列孤兒、「land｜自己開的程序沒收」讓收工時收掉自己開的程序。另外 dllhost.exe（PID 10508）從 11-15 跑到現在，累積約 76 萬秒 CPU，原因未查，重開機可清掉。

## 完成紀錄

原本的完成條件（裝卡頓監看程式、遠端桌面改走直連）沒有達成，而是被取代：11-25 查出真正拖慢機器的是孤兒的全碟搜尋程序，已拆成 guard、stall、land 三條處理。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit b1e690f50
