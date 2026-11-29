---
label: guard
title: mktemp 變數 rm 放行
description: 讓 S=$(mktemp -d) 後 rm 該變數在 freeDelete 重新放行，五輪審查的繞法仍攔 — [lib/guard.js](lib/guard.js).
state: done
link: lib/guard.js
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: 612dd3254
  disposition: done
  session: 06b0ac9b-60f0-486b-8ecf-6024976a58bf
---

來源：away-queue 實作（2026-11-06）。freeDelete 曾有一道 `NAME=$(mktemp)` 變數放行，五輪審查每輪都找到新的繞法，最後整段拿掉；現在任何 `$VAR` 路徑的 rm（`$TMP/` 除外）都算 delete。

要做成：在 lib/guard.js 的 freeDelete 讓 `S=$(mktemp -d) && … rm -rf "$S"` 這類只刪自己 mktemp 出來的目錄的指令重新放行。

完成條件：這種指令放行，且下列每一種都仍判 delete，各有測試：
- 變數被改寫：`S=/`、`read S`、`printf -v S`、`mapfile S`、`getopts`。
- 賦值在引號內。
- `false && S=$(mktemp -d)`、`false || …`。
- 賦值在 rm 之後。
- 賦值在子 shell、管線或 `if` 裡。
- 括號內夾帶指令：`$(mktemp -d; echo /)`。
- 變數名大小寫不符：`$s`。
- `$S/$X` 與 `$S/..`。
- 用 `;` 串接時 mktemp 失敗讓 $S 為空，`$S/etc` 變成 `/etc`；所以只有 `&&` 串接或不帶後綴的寫法才安全。

## 為什麼還開著

這段放行拿掉了，不是沒做完：lib/guard.js 的 freeDelete 目前只認白名單（一般字元、`.fankeel/build|tmp/`、`/tmp/`、`$TMP/` 開頭，其餘算 delete），tests/guard-split.test.js 的 mktemp 案例都釘成 delete。要重做得先決定怎麼解析 shell 才不會再出第六個繞法（完整解析或維持攔下），未決。

## 免刪判斷仍未修的缺口

- 在 worktree 裡 `rm -rf x &` 不會被 SEGMENT 切開，單獨的 `&` 不是分隔符。
- 免刪判斷改成白名單後，帶重導的 rm（`rm -rf /tmp/x 2>/dev/null`）、帶引號的路徑（`rm -rf "$TMP/x"`、`"/tmp/x"`）、worktree 內含 `\`、`*` 的路徑一律算 delete；要放行得另外決定怎麼解析。

## 驗收證據

2026-11-30 實跑輸出（guard-8.txt，185 行，末 40 行）：

```text
  ...
# Subtest: task.js stuck carries a merge, a launch or a push in its quoted --run without hitting it
ok 25 - task.js stuck carries a merge, a launch or a push in its quoted --run without hitting it
  ---
  duration_ms: 0.3477
  type: 'test'
  ...
# Subtest: a pre-answered task changing land.integration or land.push is the rules stop
ok 26 - a pre-answered task changing land.integration or land.push is the rules stop
  ---
  duration_ms: 0.3973
  type: 'test'
  ...
# Subtest: after the handover the deny names the layer that stopped it and what lifts it
ok 27 - after the handover the deny names the layer that stopped it and what lifts it
  ---
  duration_ms: 0.4577
  type: 'test'
  ...
# Subtest: the away queue and the present-user ask keep their words
ok 28 - the away queue and the present-user ask keep their words
  ---
  duration_ms: 0.1076
  type: 'test'
  ...
# Subtest: through the hook, the handover deny reads the profile it was stopped under
ok 29 - through the hook, the handover deny reads the profile it was stopped under
  ---
  duration_ms: 287.8145
  type: 'test'
  ...
1..29
# tests 29
# suites 0
# pass 29
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 559.4596
```

## 完成紀錄

用 mktemp 建的暫存目錄、在同一行以 && 串接後 rm 掉的固定寫法重新放行，其他寫法照舊判成刪除。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-06b0ac9b)

- commit 612dd3254
