---
label: test
title: 測試｜整套太慢，等閒時重量
description: 現在：整套測試已照 CPU 數並行（63 個 worker，同時跑測試的行程），單跑超過 90 秒的檔也拆過；11-08 連量三次是 711 到 841 秒，但當時機器上另有 39 到 86 個 node 行程。缺什麼：目標是 4 分鐘以下、連三次全綠，要在主目錄、機器上沒有別的 session 時重量，還沒量到。不補會怎樣：拆檔到底有沒有讓整套變快一直不知道，這條也結不了案。
state: blocked
link: tests/bench-projects.test.js
group: 整套變快
timing: after: 機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次
stamp: 2026-11-26
accept: 91cc7c065c3e39b51a57d9bb9293a77dd11814be3265bb61a39ba76194581678
---

來源：docs/90-agent/judgements/2026-11-03-suite-parallel.md （[2026-11-03-suite-parallel](../judgements/2026-11-03-suite-parallel.md)）
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：docs/90-agent/judgements/2026-11-03-suite-parallel.md:39 docs/90-agent/judgements/2026-11-03-suite-parallel.md:63 docs/90-agent/judgements/2026-11-03-suite-parallel.md:104。

來源：2026-11-04 使用者問整套能不能依 CPU 數並行。沒有人傳 --test-concurrency，Node 24 預設就是 availableParallelism()-1 = 63 個 worker、一個測試檔一個行程，所以「依 CPU 數並行」已經在跑。2026-11-02 紅跑 TAP：6291 條測試合計 7032 秒，除以 63 只要 112 秒，牆鐘卻 407 秒；最長的檔 tests/bench-projects.test.js 約 364 秒，commit 282、sensitive 237、ledger 198、orient 181、drift 162（單一測試 158 秒），超過 60 秒的檔有 37 個，平均只用到 17 個 worker。牆鐘等於最長檔，不是總量除以 worker。ab-build-verify 單跑約 25 秒、整套裡 143 秒，沒給 timeout 的 execFileSync('bash') 撞到 tests/subprocess-timeout.js 的 120 秒逾時。test:fast 跳過 @slow 也沒比較快（324–550 秒 vs 全套 424–498 秒）。
要做：(1) 量：bench-projects、commit、sensitive、ledger、orient、drift 六檔單跑幾秒、整套裡幾秒，算負載膨脹倍數；再用 --test-concurrency=16、32、63 各跑一次整套記牆鐘（suite.js 加 --concurrency 或讀 profile key，預設不變）。(2) 改：超過 100 秒的檔拆成數個檔（bench-projects 一個 bench 一檔；commit、sensitive 按主題拆）；drift 那條 158 秒的測試考慮改成只在 land 跑。(3) 若 16 或 32 個 worker 牆鐘更短，就固定成 availableParallelism() 的比例，不寫死。(4) suite.js 綠的時候也留一份 TAP，slow-tag.js 才有料可標。
2026-11-08 拆檔：tests/bench-projects.test.js 拆成 bench-projects（專案檢查 12 條）、bench-role-reader、bench-role-mover、bench-role-mutator、bench-role-implementer（各 13 條）、bench-roles（3 條），共用的 judge、repo 放 tests/bench-judge.js，六檔加總 67 條，與拆前相同。單跑秒數：bench-projects 7、bench-role-reader 46、bench-role-mover 62、bench-role-mutator 48、bench-role-implementer 63、bench-roles 1。
2026-11-08 verify 量拆檔後整套全跑三次：359、526、502 秒（第一次與 docs-check 並行，其他 session 的負載沒有排除）。三次 G 那三檔都沒紅，但都不是全綠：docs 索引頁數一條（land 已修），serve.test.js 的 3 秒計時測試在第二、三次負載下紅（3456 ms），單跑綠。
2026-11-08 E 拆檔（只拆單跑超過 90 秒的：bench-role-* 四檔分片、task-render-gate 拆兩檔）後整套連跑三次，9dfbb2640，開跑時機器上另有 node 行程 39、63、86 個：711、841、810 秒；三次都紅，7315/5、7315/5、7314/6，沒有 retried；最長檔 sensitive-path 587 秒、commit-worktree 591 秒、bench-role-reader-2 689 秒；超過 90 秒：40、55、59 檔；ab-build-verify 50、76、133 秒。bench-role-* 的 filetimes 全記在定義測試的 tests/bench-judge.js（2743、4281、5437 秒），各分片秒數由 TAP 逐條加總：implementer-1 391/549/664、implementer-2 388/547/668、reader-1 274/450/583、reader-2 396/551/689、mover-1 221/385/491、mover-2 260/425/524、mover-3 266/434/523、mutator-1 180/304/426、mutator-2 179/310/423、mutator-3 189/325/446。超過 90 秒且 E 不拆的：tests/gate.test.js 123、132、151 秒（A 的檔，E 不拆）；tests/docs-audit.test.js 137、165 秒（第二、三次，第一次未過 90，C 錨定 SKILL.md 的檔，E 不拆）；tests/route.test.js 92 秒（第三次，C 錨定 SKILL.md 的檔，E 不拆）。
2026-11-08 紅的原因：tests/brief.test.js:1086、1107、1136 三條三次都紅（各 9503、9503、9531 字，上限 9500），量到 9503 那份裡 worktree 路徑出現 7 次，這三次跑在 .claude/worktrees/agent-… 下，路徑多 42 字；沒有在主目錄 F:/ymlab/fankeel 重跑確認。其餘每次不同，單跑全綠，判為負載：第一次 tests/sensitive-add.test.js:96、tests/station-board-edit.test.js:84（fetch failed）；第二次 tests/resume.test.js:479、tests/sensitive-path.test.js:184；第三次 tests/away-queue.test.js:89、tests/dirty-timeout.test.js:54、tests/sensitive-add.test.js:86（away-queue 與 sensitive-add:86 的訊息是 git would not say what this commit carries）。
2026-11-08 只在整套裡超過 90 秒的檔沒拆，是負載造成（量測時機器上另有 79 個 node 行程），整套／單跑秒數取自 e-measure.md：commit-worktree 599/79、sensitive-path 577/70、commit 533/44、task-control 387/51、weekly 382/29、todo-check 374/19、suite 370/27、ledger-render 359/23、sensitive-add 338/38、survey 326/41、task 316/70、commit-mode 282/43、residue 267/23、ledger-ranges 243/22、sensitive 236/21、orient-todo 233/17、land 230/15、weekly-git 230/22、residue-sweep 211/16、reviewcheck 199/13、tune 189/20、bench-projects 180/11、profile 171/10、bench-selftest-review-planted 168/16、bench 166/13、tracked 157/13、commit-format 156/12、orient 153/16、task-worktree 151/15、suite-owner 148/17、orient-todo-order 147/8、inject 125/23、docs-move 122/15、weekly-cost 121/10、docs-audit 116/6、brief 115/17、gate 112/18、suite-release 111/5、taskcard 111/6、bench-selftest-add-feature 107/6、map-behind 103/6、todo-check-folder 102/5、record-export 100/18、guard 98/13、weekly-collect 95/6、ab-build-verify 91/14。無法再拆：task-render-gate-review 裡那條 @slow 的 1 MB 測試單跑 100 秒。
剩下的：驗收三次都沒達到。牆鐘 711 到 841 秒（機器同時有 39 到 86 個其他 node 行程），4 分鐘以下要在無其他 session 的機器上才量得出來，這三次沒有量到；連續三次全綠沒有，brief.test.js 三條在 worktree 路徑下必紅，另有每次不同的負載紅；最長檔是 E 的 sensitive-path、commit-worktree 與 bench-role-reader-2；ab-build-verify 第二、三次超過 60 秒。下一步在主目錄、機器閒時重量一次，並決定 brief 上限要不要扣掉路徑長度。並行數上輪量過沒有收穫，不再做。
2026-11-09 重新擋住：bench-projects 仍在，單跑 5.6 秒（12 條）；tests/brief.test.js 在主目錄單跑 83 條全綠，三條紅只在 .claude/worktrees 路徑下出現，BRIEF_MAX（lib/render.js:840）要不要扣路徑長度是待決定，不是待實作；整套牆鐘 4 分鐘以下與連續三次全綠都要在無其他 session 的機器上量，今天機器上有 20 個 node 行程，上三次是 39、63、86 個。等機器閒了在主目錄跑 npm test 三次記牆鐘再結案。

2026-11-17 S5 重量：機器不閒，開跑前 node.exe 20 個（門檻個位數），沒有量。等 node.exe 降到 9 以下再在主目錄跑 npm test 三次。

2026-11-19 第二輪盤點：開跑前 node.exe 14 個，條目要降到 9 以下，機器不閒，沒有量；重蓋日期，等機器閒時在主目錄跑 npm test 三次。

2026-11-24 第五輪盤點：tasklist 數到 node.exe 9 個，條目要降到 9 以下，機器不閒，沒有量；重蓋日期，等機器閒時在主目錄跑 npm test 三次。

2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變，重新蓋日期。

## 要做的
- scripts/suite.js — 機器上 node.exe 數量降到 9 以下時，在主目錄 F:/ymlab/fankeel 跑整套三次，記每次牆鐘、最長檔與超過 90 秒的檔，寫進本條。
- lib/render.js — 決定 BRIEF_MAX（:840）要不要扣掉 worktree 路徑長度；扣的話 tests/brief.test.js:1086、1107、1136 三條在 .claude/worktrees 下也綠。
- tests/brief.test.js — 跟著上一項的決定改。
- scripts/suite.js — --nightly 的摘要行結尾印出整套牆鐘秒數，另各印一行最長測試檔秒數與 ab-build-verify 秒數，讓下面三條門檻能用 todo.js rewrite 改寫成 measure:（今天的摘要行最後一個數字是 sha 裡的數字，measure: 會讀錯）。

## 驗收
- user: docs/90-agent/todo/test-19.md 「測試｜整套太慢，等閒時重量」
- run: node scripts/suite.js --nightly --command "npm test"
- run: node scripts/suite.js --nightly --command "npm test"
- run: node scripts/suite.js --nightly --command "npm test"
- user: docs/90-agent/todo/test-19.md 「整套 4 分鐘內、單檔 90 秒內、ab-build-verify 60 秒內」

原本的門檻（三段改寫時掉了，這裡補回）：整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠；沒有單一測試檔超過 90 秒；ab-build-verify 在整套裡不再超過 60 秒。上面三條 run: 是連三次全綠：--nightly 不需要 session、不寫紀錄，--command 換成整套 npm test；驗收的指令逾時是 300 秒，所以每次也要在 5 分鐘內跑完。4 分鐘、90 秒、60 秒今天沒有工具印得出來，先用最後一條 user: 由使用者看過量測數字後確認，suite.js 印出秒數後改成 measure:。

## 不算完成
- limit: tests/subprocess-timeout.js
- skip: tests/brief.test.js
- skip: tests/serve.test.js
- skip: tests/bench-projects.test.js

驗收改過：2026-11-29 改成三段驗收

驗收改過：2026-11-29 補回舊門檻：整套 4 分鐘內連三次綠、單檔 90 秒內、ab-build-verify 60 秒內
