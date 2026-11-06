---
label: suite
title: FANKEEL_BROWSER 未設時要提示
description: suite.js 在 FANKEEL_BROWSER 沒設或不是可執行檔路徑時不出聲，render 測試失敗被當成環境問題
state: done
done:
  at: 2026-11-07
  sha: 5e6856123
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

a9d1cac3 的 build close 與 build-2 都在沒設 FANKEEL_BROWSER 的情況下跑快速套件，兩個截圖失敗被說成「環境問題」；直到 verify 第二輪主控者轉達提示才全綠。subagent 看不到這台機器的記憶筆記，所以只能由 scripts/suite.js 自己檢查：變數沒設或不是指向可執行檔時，拒絕或印出醒目的一行。

要做成：判官決定是拒絕還是警告、是否只在有 render 測試時檢查；完成條件是沒設瀏覽器路徑時 suite 的輸出一眼看得出來，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

suite 檢查 FANKEEL_BROWSER. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 5e6856123
