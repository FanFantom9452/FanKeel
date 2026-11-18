---
label: suite
title: suite 鎖｜EPERM 直接丟出
description: 現在：搶 suite 鎖時寫檔遇到 EEXIST 以外的錯誤就直接丟出。 缺什麼：Windows 上防毒或另一行程開著檔時會回 EPERM。 不補會怎樣：整套測試偶爾在起跑前就崩掉。
state: done
done:
  at: 2026-11-18
  sha: f79823e13
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-18 TODO 全表盤點 J 組記下的原因（J 只改測試，不改原始碼）；lib/suitelock.js 的 acquire 迴圈 if (e.code !== 'EEXIST') throw e，同類的還有 lib/agentends.js 的 LOCK_MS 與 lib/registry.js 的 renameRetrying。
要做成：EPERM、EBUSY、EACCES 視為暫時失敗，重試幾次再放棄。
完成條件：測試讓寫檔先丟兩次 EPERM 再成功，斷言鎖拿到；拿掉重試就失敗。

## 完成紀錄

suite 鎖遇到 EPERM、EBUSY、EACCES 會重試，不再直接丟出。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit f79823e13
