---
label: registry
title: spend 與 render 補架子
description: spend 的花費統計讀進架上的條目、render 的 Node 下限註解改成 22.13，等「移除 station tour」釋出這兩個檔案再做
state: done
link: lib/spend.js
done:
  at: 2026-11-03
  sha: 79601f48
  disposition: done
  session: f24ff948-4dec-44d0-b10a-03bc5e3e9f45
---

2026-11-02 shelf 任務 land 時，這兩個檔案被「移除 station tour」的 session 佔著，guard 是 deny，所以沒改。釋出後要做兩件事：lib/spend.js:120 改成 registry.readAll(root, { shelf: true })，並拿掉 tests/shelf-readers.test.js 裡 spend 那條測試的 todo；scripts/render.js:263 的「22.5 floor」改成 22.13。

## 驗收證據

2026-11-30 實跑輸出（registry-2.txt，29 行）：

```text
$ node --test tests/shelf-readers.test.js
TAP version 13
# Subtest: spend counts shelved entries
ok 1 - spend counts shelved entries
  ---
  duration_ms: 19.2502
  type: 'test'
  ...
# Subtest: show --all lists a shelved entry
ok 2 - show --all lists a shelved entry
  ---
  duration_ms: 113.9675
  type: 'test'
  ...
# Subtest: adopt restores a shelved entry before taking it
ok 3 - adopt restores a shelved entry before taking it
  ---
  duration_ms: 171.0344
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 390.3943
```

## 完成紀錄

spend 與 render 補上設定的架子。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-02-f24ff948)

- commit f69d9895
- commit 79601f48
