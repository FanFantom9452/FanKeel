---
label: test
title: 測試｜三個失敗原因未查明
description: 現在：兩組完整測試同時跑會用光 Windows 的認可量（系統能承諾的虛擬記憶體總量），崩潰特徵 `VirtualAlloc failed`、0xC0000409、0xC000012D 已寫進 `docs/01-guide/development.md` 與 `docs/01-guide/troubleshooting.md`。缺什麼：另有三項失敗沒留下錯誤輸出（stderr），在 docs-audit、render-cli、tracked 三個測試檔，多半也是記憶體不足，但沒證實。不補會怎樣：這三項之後單跑整套時再紅，分不出是記憶體還是程式真的有錯。
state: watch
link: docs/01-guide/development.md
group: 認可量耗盡再發生
timing: if: 整套測試再出現 VirtualAlloc failed、0xC0000409 或 0xC000012D
stamp: 2026-11-07
accept: 61755a728281b735afeae7a965e5a91f56369cc8516a72f3afe85063a8fe2861
---

來源：2026-10-16 同時啟動兩組 `node --test` 完整測試（FANKEEL_BROWSER 設為 Chrome 完整路徑），分別失敗 17 與 13 項；同一個 commit b4281f84 單跑 `scripts/suite.js` 為 4397 通過、0 失敗。紀錄：C:\Users\user\AppData\Roaming\Claude\side-session-notes\local_b1fea4fc-ed8a-4178-900b-a3fe8095588a\runA.txt 與 runB.txt。

30 項失敗的分類：24 項是記憶體不足崩潰（19 項 `VirtualAlloc failed` / exit 0xC0000409，1 項 0xC000012D STATUS_COMMITMENT_LIMIT，3 項 git/sh `Out of memory` 或 cygheap 複製失敗，1 項 spawnSync UNKNOWN）；3 項沒有 stderr（tests/docs-audit.test.js:123 的 git exit 128、tests/render-cli.test.js:151 的 Chrome exit 1、tests/tracked.test.js:63『fanout is the same answer whatever the width』的 git fallback），多半也是記憶體，但未證實；1 項是 station 首次掃描預算（tests/station-cli.test.js:248），README.md:260 已列。兩次執行之間沒有找到共用狀態。

原因：機器認可上限 222 GB，vmmemWSL 占約 158 GB，閒置時只剩 0.7 GB。不是 fankeel 程式的錯。

2026-10-18：vmmemWSL 已從約 158 GB 降到 70.7 GB，可用虛擬記憶體約 85 GB；README.md 的 `## Development` 已寫明 VirtualAlloc failed、0xC0000409、0xC000012D 是 Windows 認可量耗盡，不是測試的錯，所以不再重跑兩組並行測試。

未證實的三項（沒有 stderr，多半也是記憶體）：tests/docs-audit.test.js:123 的 git exit 128、tests/render-cli.test.js:151 的 Chrome exit 1、tests/tracked.test.js:63『fanout is the same answer whatever the width』的 git fallback。

## 要做的
- tests/docs-audit.test.js — 第 123 行的 git exit 128 在整套測試單跑時再失敗，就查原因並修掉。
- tests/render-cli.test.js — 第 151 行的 Chrome exit 1 在整套測試單跑時再失敗，就查原因並修掉。
- tests/tracked.test.js — 第 63 行『fanout is the same answer whatever the width』的 git fallback 在整套測試單跑時再失敗，就查原因並修掉。
- docs/01-guide/development.md — 三項各自查出的原因在這裡點名，和已點名的認可量耗盡特徵放在一起；確認不再出現就關掉此條。

## 驗收
- run: node --test tests/docs-audit.test.js
- run: node --test tests/render-cli.test.js
- run: node --test tests/tracked.test.js
- measure: count-matches docs-audit.test.js docs/01-guide/development.md >= 1
- measure: count-matches render-cli.test.js docs/01-guide/development.md >= 1
- measure: count-matches tracked.test.js docs/01-guide/development.md >= 1

## 不算完成
- skip: tests/docs-audit.test.js
- skip: tests/render-cli.test.js
- skip: tests/tracked.test.js

驗收改過：2026-11-29 改成三段驗收
