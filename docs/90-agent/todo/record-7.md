---
label: record
title: 機器層設定｜換電腦時帶不走
description: 現在：機器層 profile 不在 migrate.js 的搬家 ZIP 內。缺什麼：換電腦沒有帶走機器層設定的路。不補會怎樣：新機要手動重設一遍。
state: watch
group: home-repo
timing: if: 要換電腦或重灌，需要把這台的 fankeel 設定帶過去
stamp: 2026-11-14
accept: fe9e3d3ffb47d1b5c3122d03eed7fe2de46bab79b1fbac757ca339029261fcbd
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）（`docs/90-agent/judgements/2026-11-13-home-repo-pattern.md`、`docs/90-agent/judgements/2026-11-13-home-repo-followup.md`）：2026-11-13-home-repo-pattern.md:11、2026-11-13-home-repo-pattern.md:15、2026-11-13-home-repo-pattern.md:67、2026-11-13-home-repo-pattern.md:98、2026-11-13-home-repo-pattern.md:100、2026-11-13-home-repo-pattern.md:101、2026-11-13-home-repo-pattern.md:109、2026-11-13-home-repo-pattern.md:111、2026-11-13-home-repo-pattern.md:112、2026-11-13-home-repo-pattern.md:179、2026-11-13-home-repo-pattern.md:221、2026-11-13-home-repo-followup.md:40、2026-11-13-home-repo-followup.md:41、2026-11-13-home-repo-followup.md:42、2026-11-13-home-repo-followup.md:43、2026-11-13-home-repo-followup.md:71、2026-11-13-home-repo-followup.md:109、2026-11-13-home-repo-followup.md:111、2026-11-13-home-repo-followup.md:141、2026-11-13-home-repo-followup.md:153、2026-11-13-home-repo-followup.md:155、2026-11-13-home-repo-followup.md:187、2026-11-13-home-repo-followup.md:190、2026-11-13-home-repo-followup.md:219、2026-11-13-home-repo-followup.md:221。

機器層 profile 放在 `<configDir>/fankeel/profile.json`（docs/90-agent/reference/registry.md:37）；lib/migrate-pack.js:22 的 NAMES 與 :10 顯示 pack 不帶任何一層的 profile。

使用者的限制：不想把整個 F:\ymlab 資料夾變成 repo（有私人資料），所以不建任何 repo；改搭既有的搬家 ZIP，不做匯出到資料夾、不留修改歷史。

## 為什麼還開著

建議 watch。接在 record-3、record-4（done）之上；開工前先讀 scripts/migrate.js 確認現況。

## 要做的
- scripts/migrate.js — `migrate.js pack` 加一個旗標，把機器層 profile 一起裝進 ZIP；套回時先印與新機現況的差異，使用者同意才覆寫。
- lib/migrate-pack.js — NAMES 收進機器層 profile.json；ZIP 照舊不含 `peers.json`（配對 token）與 `roots.json`（舊機的絕對路徑）。
- tests/migrate-pack.test.js — 加例：ZIP 帶機器層 profile、不含 peers.json 與 roots.json；裝了再套回後 `task.js profile show` 輸出相同。
- docs/01-guide/migrate.md — 補一段：怎麼把機器層設定帶到新電腦。

## 驗收
- measure: count-matches profile lib/migrate-pack.js >= 1
- measure: count-matches 機器層 docs/01-guide/migrate.md >= 1

## 不算完成
- skip: tests/migrate-pack.test.js
- skip: tests/migrate-cli.test.js
- touch: docs/90-agent/judgements/2026-11-13-home-repo-followup.md

驗收改過：2026-11-29 改成三段驗收
