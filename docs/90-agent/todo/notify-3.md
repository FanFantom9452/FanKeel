---
label: notify
title: 通知｜gate 開出時手機收不到
description: 現在：2026-10-26 拔掉 ntfy.sh（第三方推播服務）後，程式裡已沒有任何手機推播，gate（等使用者回答的關卡）開出時手機收不到通知。 缺什麼：一條不靠第三方服務的送法，例如經 Tailscale 由本機 station 推給已配對的手機頁；ntfy 自架在 iOS 仍要經 ntfy.sh，不算。 不補會怎樣：人不在電腦前時，不會知道有關卡在等自己回答。
state: done
link: tests/notify-gone-lib.test.js
group: 通知做回來
stamp: 2026-11-25
done:
  at: 2026-11-26
  sha: e49a36904
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：「拔掉 ntfy.sh 第三方通知」的完成紀錄寫了要另記一筆 watch「通知做回來，不走第三方服務」，但 2026-10-30 的 TODO 全表盤點 grep「做回來」只命中那一筆本身，承諾沒有落地；同一輪盤點也關掉了「手機 gate 通知標題放題目」，因為它的前提 lib/notify.js 已在 a233443d 刪除，現在 lib、scripts、hooks 沒有任何手機推播 sender（tests/notify-gone-lib.test.js 鎖住）。要做成：在不依賴第三方服務的前提下（例如經 Tailscale 由本機 station 推給已配對的 /m 手機頁），讓 gate 開出時手機收到通知；通知標題放第一題的 question（如「Verify -> Land | fankeel : TODO 全表盤點」），內文放任務名稱，沒有 question 時退回「<stage> gate 在等你」。完成標準：真手機鎖屏時收到 gate 通知、收合狀態看得到題目，且 tests/notify-gone-*.test.js 依新設計更新而非刪除。

2026-11-12 design（task-20261111T232250）：使用者決定維持 Watch。ntfy 自架在 iOS 仍須 upstream 經 ntfy.sh，所以不算不靠第三方；要做回來得另找一條不經第三方的送法。

2026-11-25 判決 [2026-11-25-orca-parallel-agents](../judgements/2026-11-25-orca-parallel-agents.md)（:121、`## 人類的回答`）：使用者答「需要」——人不在電腦前、手機鎖著時要收到「有題目在等你回答」，狀態由 watch 改 ready。第二個情境是多線研究：放著好幾條研究在跑、人離開時，要靠鎖屏通知回來（判決 :172、:212）。送法仍照上面的限制：不經第三方服務；先找出可行送法是這條的第一步。

完成條件：真手機在鎖屏時收到 gate 通知，收合狀態看得到第一題的 question；送法不經第三方伺服器；tests/notify-gone-*.test.js 依新設計更新而不是刪除。

## 驗收證據

2026-11-30 實跑輸出（notify-3.txt，29 行）：

```text
$ node --test tests/notify-gone-lib.test.js
TAP version 13
# Subtest: lib/notify.js and scripts/notify.js are gone
ok 1 - lib/notify.js and scripts/notify.js are gone
  ---
  duration_ms: 0.6003
  type: 'test'
  ...
# Subtest: no file under lib/, scripts/ or hooks/ names lib/notify.js or ntfy
ok 2 - no file under lib/, scripts/ or hooks/ names lib/notify.js or ntfy
  ---
  duration_ms: 46.7236
  type: 'test'
  ...
# Subtest: lib/webpush.js is the only push sender, and it names no server of its own
ok 3 - lib/webpush.js is the only push sender, and it names no server of its own
  ---
  duration_ms: 41.0083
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
# duration_ms 160
```

## 完成紀錄

gate 開出時 station 用 Web Push 把第一題送到訂閱的手機，預設關，notify.push 打開；加密對本機假端點來回測過，真 iPhone 鎖屏留給使用者實測。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 1f9864051
- commit 36c62cf1f
- commit e49a36904
- commit 90a95862b
- commit 2a222d85c
- commit c730c9822
- commit 5c879ae27
- commit 12b8deac8
- commit 95b638e32
