---
label: record
title: 機器層設定｜換電腦時帶不走
description: 現在：機器層 profile 不在 migrate.js 的搬家 ZIP 內。缺什麼：換電腦沒有帶走機器層設定的路。不補會怎樣：新機要手動重設一遍。
state: watch
group: home-repo
timing: if: 要換電腦或重灌，需要把這台的 fankeel 設定帶過去
stamp: 2026-11-14
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五

機器層 profile 放在 `<configDir>/fankeel/profile.json`（docs/90-agent/reference/registry.md:37）；lib/migrate-pack.js:22 的 NAMES 與 :10 顯示 pack 不帶任何一層的 profile。

使用者的限制：不想把整個 F:\ymlab 資料夾變成 repo（有私人資料），所以不建任何 repo；改搭既有的搬家 ZIP，不做匯出到資料夾、不留修改歷史。

完成條件：`migrate.js pack` 加一個旗標把機器層 profile 一起裝進 ZIP，套回時先印與新機現況的差異、使用者同意才覆寫；ZIP 不含 `peers.json`（配對 token）與 `roots.json`（舊機的絕對路徑），有測試；裝了再套回後 `task.js profile show` 輸出相同，有測試；`docs/01-guide/migrate.md` 補一段。

## 為什麼還開著

建議 watch。接在 record-3、record-4（done）之上；開工前先讀 scripts/migrate.js 確認現況。
