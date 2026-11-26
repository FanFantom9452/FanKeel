---
label: audit
title: Trovara 文件｜等新機器再搬
description: 現在：Trovara 這個專案的文件還放在舊的 preset（文件分類範本）裡；搬移工具 `docs-move.js` 已經寫好，能先列出搬移表，核可後再照表搬。 缺什麼：要在新機器的 Trovara 上實際跑一次搬移，再分批跑 `/fankeel-audit`（文件審查），確認沒有斷掉的引用。 不補會怎樣：Trovara 的 `.fankeel/docs.json`（記錄文件放在哪的設定檔）一直指向舊 preset，文件停在舊的分類；這是使用者決定延後的，等他換到新機器測試時才動。
state: blocked
link: scripts/docs-move.js
group: fankeel 功能全部完成
timing: after: fankeel 其餘功能都落地、使用者換到新機器測試
stamp: 2026-11-26
---

來源：c8f9c55e（2026-09-26）「Ready 五條 lands」收尾審查，把 audit 條目縮到只剩 Trovara 這一個專案；31395ab8（2026-10-01）重讀過時機，仍等新機器。

要做成：在新機器的 Trovara 先跑 `docs-move.js plan` 出搬移表，使用者核可後 `apply`，把它的 docs 從舊 preset 搬進新 preset 的 bucket，再分批跑一次 `/fankeel-audit`。

完成條件：Trovara 的 `.fankeel/docs.json` 指向新 preset、docs-check 通過，分批 audit 沒有新的 dead reference。

## 為什麼還開著

動手時在這個 repo 跑 `node scripts/docs-move.js plan --to <preset> --out moves.tsv --root <Trovara 的路徑>`，核可後 `apply` 同一個 `--root`；搬完 `node scripts/docs-check.js --root <Trovara 的路徑>` 沒有 dead reference，才算 `.fankeel/docs.json` 換好。卡住的不是程式也不是權限：499df36f（2026-09-26）加了 `scripts/docs-move.js` 後沒人改它；等的是使用者的決定，記在 docs/99-archive/2026-09-27-todo-clear-design.md:8，Trovara 的搬移照他的話延後，等他在另一台電腦測。

2026-11-19 第二輪盤點：沒有換機器的紀錄，Trovara 的文件搬移仍等新機器；重蓋日期。

2026-11-24 第五輪盤點：仍沒有換機器的紀錄，Trovara 的文件搬移照使用者的決定繼續等新機器；條件沒變，重蓋日期。

2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變，重新蓋日期。
