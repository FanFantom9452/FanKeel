---
label: test
title: 測試｜擺場景改行程內呼叫
description: 現在：取樣的行程啟動裡 60 到 65% 只是為了擺場景（起 script 來造資料），不是被測的行為。 缺什麼：這些 script 沒有改成在行程內直接呼叫 lib。 不補會怎樣：每個測試白付一次 node 啟動，整套的行程數降不下來。
state: done
done:
  at: 2026-11-18
  sha: b3f2fa8cb
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：[suite-speed-runtime](../judgements/2026-11-17-suite-speed-runtime.md)（§五、§六）、[suite-speed](../judgements/2026-11-17-suite-speed.md)（路線第 5 步）。證據：取樣的行程啟動中 60 到 65% 只用來擺場景。
要做成：只用來擺場景的 script 啟動，改成行程內呼叫 lib；每支 CLI 留幾個真的起行程的契約測試，確保進入點仍然可用。
完成條件：取樣的測試檔行程啟動數少於改前的一半（前後各量一次），且每支 CLI 仍至少有一個真起行程的測試；某支 CLI 的契約測試被改成行程內呼叫時，有檢查會失敗。

## 完成紀錄

tune、why、wait、drift 的場景改在行程內擺，起行程數從 270 降到 127。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 411a20fa5
- commit 95ecf65ce
- commit b3f2fa8cb
- commit e39a4a886
