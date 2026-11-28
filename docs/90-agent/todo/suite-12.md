---
label: suite
title: land 測試落差｜待盤點
description: 現在：land 跑測試常紅，verify 卻沒抓到。缺什麼：verify 與 land 跑的範圍和地方一致，main 上的紅有人負責。不補會怎樣：每個 land 都卡在別人的紅或殘留檔。
state: ready
accept: 7eddb9ca7dcbc8563030e8de3cd0259008011d586e7b9cee49c15243546971c3
---

來源：task-20261126T160536 的 land 被擋四次：Shell.test.tsx（@slow，verify 跑 --fast 沒跑到）、source 與 sources-doc（main 本來就紅）、main 資料夾 216 個沒進 git 的舊檔（release 在共用資料夾跑 tests/*.test.js）、對照組沒裝套件把跳過算通過（suite-11）。使用者說好幾個 session 都發生過不只一次。
目標：
1. release 在乾淨的 checkout 跑，或只跑 git ls-files 列出的測試；residue.js 把沒進 git 的測試檔列為缺陷。
2. verify 跑這次改動碰到的 @slow 測試，例如動了 station-ui 就跑 vitest。
3. verify 看到不是這條分支造成的紅時開 TODO 指名弄紅的 commit，station 顯示 main 目前有幾個紅。
4. audit 定期跑 test-audit.js，抽樣做突變測試，列出改壞還綠的測試給使用者決定。
5. 先盤點過去 land 失敗的紀錄，分類原因，確認 1 到 4 涵蓋得到。
2026-11-29 補（改寫三段時實查）：第 5 項的盤點已寫成 docs/90-agent/records/2026-11-28-land-test-gaps.md，原因分 A 到 E 五類；它的「落地了沒」欄（:41-44）目標 1、3、4 寫「沒有：」，目標 2 寫「一半：」，下面的驗收要把這四格改成有測試或紀錄的證明。

## 要做的
- scripts/land.js — release 在乾淨的 checkout 跑，或只跑 git ls-files 列出的測試（現在 runTests 在共用的 main 資料夾跑）
- scripts/residue.js — 把沒進 git 的測試檔列為缺陷
- skills/fankeel-verify/SKILL.md — verify 跑這次改動碰到的 @slow 測試；看到不是這條分支造成的紅時用 todo.js 開 TODO，指名弄紅的 commit
- scripts/station.js — station 顯示 main 目前有幾個紅
- skills/fankeel-audit/SKILL.md — audit 定期跑 test-audit.js，抽樣做 mutation 測試，列出改壞還綠的測試給使用者決定

## 驗收
- measure: count-matches 沒有： docs/90-agent/records/2026-11-28-land-test-gaps.md == 0
- measure: count-matches 一半： docs/90-agent/records/2026-11-28-land-test-gaps.md == 0
- measure: count-matches @slow skills/fankeel-verify/SKILL.md >= 2
- measure: count-matches todo.js skills/fankeel-verify/SKILL.md >= 1
- measure: count-matches mutation skills/fankeel-audit/SKILL.md >= 1
- user: docs/90-agent/records/2026-11-28-land-test-gaps.md 「下一個 land 沒被擋」

## 不算完成
- skip: tests/residue.test.js
- skip: tests/suite-baseline.test.js
- skip: tests/test-audit.test.js
- touch: tests/station-v2-ui.test.js

驗收改過：2026-11-29 改成三段驗收
