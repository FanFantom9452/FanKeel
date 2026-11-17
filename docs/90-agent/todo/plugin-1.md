---
label: plugin
title: plugin｜更新時清舊版本
description: 現在：`~/.claude/plugins/cache/fankeel/fankeel` 累積了 172 個版本資料夾，更新流程不清。 缺什麼：更新時沒有把舊版本清到只剩目前版與還有 session 在用的版本。 不補會怎樣：遞迴搜尋與 Defender 掃描都得讀完所有舊版，機器越用越慢。
state: done
done:
  at: 2026-11-18
  sha: b0d38a241
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：[suite-speed-runtime](../judgements/2026-11-17-suite-speed-runtime.md)、[suite-speed](../judgements/2026-11-17-suite-speed.md)。證據：172 個版本堆積；Defender 錄影顯示 grep.exe 花 58.7 秒、224,756 次掃描都在讀舊版。目前活著的 session 用 0.234.0 與 0.235.0，installed_plugins 指向 0.237.0。
要做成：plugin 更新流程把 cache 裡的版本清到只剩目前版加上活 session 在用的版本；活 session 在用的版本從 .fankeel/sessions 讀。
完成條件：一個測試造出五個假版本資料夾、兩個被假的活 session 用，更新後只剩目前版與那兩個；把活 session 判斷拿掉就會失敗。

## 完成紀錄

plugin-prune.js 清掉 plugin 快取裡的舊版本。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit b0d38a241
