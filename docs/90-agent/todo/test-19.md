---
label: test
title: 整套：拆最長檔，再量並行數
description: 整套已照 CPU 數並行（Node 預設 63 個 worker）；7 分鐘是被最長的單一測試檔卡住，不是 worker 不夠
state: ready
link: tests/bench-projects.test.js
group: 整套變快
timing: if: 下次 land 前，或有人再抱怨整套太慢
---

來源：[docs/90-agent/judgements/2026-11-03-suite-parallel.md](../judgements/2026-11-03-suite-parallel.md)

來源：2026-11-04 使用者問整套能不能依 CPU 數並行。沒有人傳 --test-concurrency，Node 24 預設就是 availableParallelism()-1 = 63 個 worker、一個測試檔一個行程，所以「依 CPU 數並行」已經在跑。2026-11-02 紅跑 TAP：6291 條測試合計 7032 秒，除以 63 只要 112 秒，牆鐘卻 407 秒；最長的檔 tests/bench-projects.test.js 約 364 秒，commit 282、sensitive 237、ledger 198、orient 181、drift 162（單一測試 158 秒），超過 60 秒的檔有 37 個，平均只用到 17 個 worker。牆鐘等於最長檔，不是總量除以 worker。ab-build-verify 單跑約 25 秒、整套裡 143 秒，沒給 timeout 的 execFileSync('bash') 撞到 tests/subprocess-timeout.js 的 120 秒逾時。test:fast 跳過 @slow 也沒比較快（324–550 秒 vs 全套 424–498 秒）。
要做：(1) 量：bench-projects、commit、sensitive、ledger、orient、drift 六檔單跑幾秒、整套裡幾秒，算負載膨脹倍數；再用 --test-concurrency=16、32、63 各跑一次整套記牆鐘（suite.js 加 --concurrency 或讀 profile key，預設不變）。(2) 改：超過 100 秒的檔拆成數個檔（bench-projects 一個 bench 一檔；commit、sensitive 按主題拆）；drift 那條 158 秒的測試考慮改成只在 land 跑。(3) 若 16 或 32 個 worker 牆鐘更短，就固定成 availableParallelism() 的比例，不寫死。(4) suite.js 綠的時候也留一份 TAP，slow-tag.js 才有料可標。
完成條件：整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠；沒有單一測試檔超過 90 秒；ab-build-verify 在整套裡不再超過 60 秒。
2026-11-08 拆檔：tests/bench-projects.test.js 拆成 bench-projects（專案檢查 12 條）、bench-role-reader、bench-role-mover、bench-role-mutator、bench-role-implementer（各 13 條）、bench-roles（3 條），共用的 judge、repo 放 tests/bench-judge.js，六檔加總 67 條，與拆前相同。單跑秒數：bench-projects 7、bench-role-reader 46、bench-role-mover 62、bench-role-mutator 48、bench-role-implementer 63、bench-roles 1。
2026-11-08 verify 量拆檔後整套全跑三次：359、526、502 秒（第一次與 docs-check 並行，其他 session 的負載沒有排除）。三次 G 那三檔都沒紅，但都不是全綠：docs 索引頁數一條（land 已修），serve.test.js 的 3 秒計時測試在第二、三次負載下紅（3456 ms），單跑綠。
剩下的：牆鐘還在 6 到 9 分鐘，沒達到 4 分鐘以下；連續三次全綠還沒有；ab-build-verify 在整套裡的秒數沒量。下一步要找拆檔後新的最長檔，以及負載下的計時測試。並行數上輪量過沒有收穫，不再做。
