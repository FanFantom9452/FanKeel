---
label: suite
title: land 測試落差｜待盤點
description: 現在：land 跑測試常紅，verify 卻沒抓到。缺什麼：verify 與 land 跑的範圍和地方一致，main 上的紅有人負責。不補會怎樣：每個 land 都卡在別人的紅或殘留檔。
state: ready
---

來源：task-20261126T160536 的 land 被擋四次：Shell.test.tsx（@slow，verify 跑 --fast 沒跑到）、source 與 sources-doc（main 本來就紅）、main 資料夾 216 個沒進 git 的舊檔（release 在共用資料夾跑 tests/*.test.js）、對照組沒裝套件把跳過算通過（suite-11）。使用者說好幾個 session 都發生過不只一次。
目標：
1. release 在乾淨的 checkout 跑，或只跑 git ls-files 列出的測試；residue.js 把沒進 git 的測試檔列為缺陷。
2. verify 跑這次改動碰到的 @slow 測試，例如動了 station-ui 就跑 vitest。
3. verify 看到不是這條分支造成的紅時開 TODO 指名弄紅的 commit，station 顯示 main 目前有幾個紅。
4. audit 定期跑 test-audit.js，抽樣做突變測試，列出改壞還綠的測試給使用者決定。
5. 先盤點過去 land 失敗的紀錄，分類原因，確認 1 到 4 涵蓋得到。
完成條件：盤點表列出過去每次 land 失敗與原因類別；1 到 4 各有測試或紀錄證明落地；下一個 land 不再因 verify 沒跑到的測試或沒進 git 的檔案而被擋。
