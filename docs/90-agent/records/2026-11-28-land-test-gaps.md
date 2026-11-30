---
status: current
last_verified: 2026-11-30
---

# land 測試落差盤點（suite-12）

一句話：11 份 land-log 裡有 10 次 test 步是紅的，分在 5 個任務；全部在共用的 main 資料夾 F:\ymlab\fankeel 跑。最常見的兩類是「main 本來就紅」（4 個任務都有）和「共用資料夾裡沒進 git 的檔」（4 個任務）；「verify 沒跑到的 @slow」與「對照組跳過算通過」各一次。

資料來源：`.fankeel/build/<task>/land-log.jsonl` 的 `"step":"test"` 且 `ok:false` 的行（scripts/land.js:353 寫入），原因取自同目錄的 land.md 與 suite.tap；沒有 land.md 寫明的，依失敗測試名推斷，證據欄註明。

## 原因類別

| 代號 | 類別 | 說明 |
|---|---|---|
| A | verify 沒跑到 | verify 跑 `--fast`，`@slow` 的測試到 land 才第一次跑 |
| B | main 本來就紅 | 別的 session 留在 main 的紅，不是這條分支造成 |
| C | 共用資料夾沒進 git 的檔 | land 的 test 步在 main 資料夾跑 `tests/*.test.js`，別人沒提交的測試檔與頁面一起被跑或被數到 |
| D | 對照組跳過算通過 | `--baseline` 的乾淨副本沒有 node_modules，vitest 測試在那裡被跳過，於是 main 上也紅的它被當成新紅（suite-11） |
| E | 機器負載 | 預設並行下計時或連接埠測試紅，單獨跑或降並行就綠 |

## 每次 land 的紅

| # | 任務 | test 步（時間、sha） | pass / fail | 類別 | 證據 |
|---|---|---|---|---|---|
| 1 | task-20261116T194526 | 11-16 21:39 @ 1fc2c58a | 9182 / 22 | B | land.md:9「全套在 main 上仍有其他 session 的 11 個紅」；land.md:13「`land.js release` 沒有基準比對」 |
| 2 | task-20261119T094337 | 11-19 15:59 @ 7696dc5b | 7659 / 14 | C、E、B | 依 main-suite.tap 測試名推斷：`the index says as many pages as docs/ has`、`every fact of the four TikTok rows is on seen.md, and tiktok-sources.md is gone` 是 C；`a held port rejects well inside 60s`、兩條 render `@slow` 是 E；其餘 9 條是 B |
| 3 | task-20261124T070856 | 11-24 11:26 @ f1c3608b | 7890 / 6 | C、E | land.md:26 未追蹤的 tiktok-sources.md 讓 2 個測試紅；land.md:16 預設並行下 3 個計時測試紅 |
| 4 | task-20261124T070856 | 11-24 11:48 @ f1c3608b | 7816 / 80 | E | 同一 sha 再跑，紅數跳到 80 後又回到 4，沒有程式改動；依此推斷為機器負載，land.md 沒寫這一次 |
| 5 | task-20261124T070856 | 11-24 12:00 @ f1c3608b | 7892 / 4 | E | land.md:16，最後以 `--concurrency 8` 跑綠 |
| 6 | task-20261126T170645 | 11-26 19:09 @ c28babf0 | 8400 / 220 | C、B | land.md:13「land.js release 在共用資料夾跑出 220 紅（其他 session 的 206 個未追蹤測試檔）」、「main 合併前就有 8 條紅」 |
| 7 | task-20261126T160536 | 11-27 00:03 @ 81bbf993 | 8465 / 222 | C、B、A | suite-12.md:8：main 資料夾 216 個沒進 git 的舊檔；source 與 sources-doc 在 main 本來就紅；Shell.test.tsx 是 @slow，verify 跑 --fast 沒跑到 |
| 8 | task-20261126T160536 | 11-27 00:15 @ 601379b8 | 8468 / 219 | C、B | 同上，修好一部分後再跑 |
| 9 | task-20261126T160536 | 11-27 00:26 @ 601379b8 | 8472 / 215 | C、B | 同上；land.md:20 之後把 216 個舊檔搬到 F:/ymlab/fankeel-leftovers-2026-11-27 |
| 10 | task-20261126T160536 | 11-27 00:37 @ 601379b8 | — / — | D | suite-12.md:8：對照組沒裝套件，跳過算通過，`--check` 拒絕 land（suite-11） |

## suite-12 的目標 1 到 4 接得住哪一類

| 目標 | 接住的類別 | 證明 | 落地了沒 |
|---|---|---|---|
| 1. release 在乾淨 checkout 跑或只跑 git ls-files 的測試；residue.js 把沒進 git 的測試檔列為缺陷 | C | tests/land-tracked-tests.test.js（task-20261129T142248 G1 組）：release 只跑 `git ls-files` 列出的測試，residue.js 把沒進 git 的測試檔列為缺陷；tests/land-gaps.test.js 釘 `inCleanCheckout` 與 `untrackedTests` | 有：G1 組改了 scripts/land.js 與 scripts/residue.js |
| 2. verify 跑這次改動碰到的 @slow 測試 | A | tests/main-red.test.js 釘 skills/fankeel-verify/SKILL.md 跑改動碰到的 `@slow` 測試，動到 station-ui 加跑 vitest；land 這端是 tests/suite-baseline.test.js | 有：verify 與 land 兩端都跑得到 @slow |
| 3. verify 看到不是這條分支造成的紅時開 TODO 指名 commit，station 顯示 main 的紅數 | B | tests/main-red.test.js：verify 對 ` — red as at base` 的紅用 todo.js 開 TODO，指名 `git log -1` 找到的 commit；lib/mainred.js 的 `mainRed` 從最新的 base run 數 main 的紅，`station.js main-red` 印出；tests/station-doc.test.js 釘 station.md 上的說明 | 有：數字由 `station.js main-red` 印出，`mainRed` 也供 station 狀態 JSON 取用；畫進 station 頁面是使用者 2026-11-29 選的另開任務 |
| 4. audit 定期跑 test-audit.js 並抽樣突變 | 不對應任何一次被擋 | tests/main-red.test.js 釘 skills/fankeel-audit/SKILL.md 雙週檢查裡 test-audit.js 之後的抽樣突變；tests/test-audit.test.js 釘 test-audit.js | 有：audit 的雙週檢查跑 test-audit.js，再抽三個測試交給 fankeel-mutator，改壞還綠的列給使用者 |
| suite-11（對照組接上 node_modules，接不上時列 not run at base） | D | tests/suite-baseline.test.js、tests/suite-not-run-base.test.js | 有 |

E（機器負載）不在 1 到 4 任何一條裡：第 2、3、4、5 次紅都有它。flaky-8 的 machine stall 行（scripts/suite.js:144-224）只在 ETIMEDOUT 過半時出現，計時與連接埠測試的紅不是 ETIMEDOUT，所以沒被標出來。

## 2026-11-29 複查（task-20261129T020731）

上表四格改成程式現在的樣子：目標 4 的 test-audit.js 一半已在 audit 裡，其餘三格的修正都在 scripts/land.js、scripts/residue.js、skills/fankeel-verify/SKILL.md、scripts/station.js，這次任務的 J 組不擁有這些檔，所以 suite-12 留著開。tests/land-gaps.test.js 讀這張表：「有」與「一半」要有測試檔作證明，「沒有」與「一半」要列出還要改的檔，表裡說的缺口也被釘住——補上其中一個的那次改動會讓它變紅，直到改寫那一列。

## 2026-11-29 落地（task-20261129T142248）

上表目標 1 到 4 四格改成「有」：目標 1 是 G1 組（scripts/land.js、scripts/residue.js），目標 2 到 4 是 G2 組（skills/fankeel-verify/SKILL.md、lib/mainred.js、scripts/station.js、skills/fankeel-audit/SKILL.md），證明都在 tests/main-red.test.js 與證明欄列的測試檔。tests/land-gaps.test.js 原本釘改之前的缺口，同一次改成釘修好後的樣子：第三個測試不再要求至少一列未落地，第四個測試釘 `inCleanCheckout`、`untrackedTests`、verify 的 `todo.js new --label suite`、`mainRed` 與 audit 的抽樣突變。E（機器負載）仍不在任何目標裡。
