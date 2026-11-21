---
label: render
title: render 檔案格｜網址寫死路徑
description: 現在：`.fankeel/render.json` 第 3 行 files 格的 url 寫死 project=F%3A%5Cymlab%5Cfankeel。缺什麼：project 沒從執行所在的 repo 取，也沒有 render.js 填的佔位符。不補會怎樣：換到 worktree 或別的 checkout，files 格開錯專案或空頁，拍不到東西。
state: done
done:
  at: 2026-11-21
  sha: 69d67510e
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：build 階段, task-20261119T031644, `.fankeel/render.json:3`
要做成：files 格的 project 取自執行所在的 repo（或用 render.js 會填的佔位符），不再寫死磁碟路徑。
完成條件：`tests/render-json-cells.test.js` 加一條測試，render.json 任何 url 含寫死的磁碟路徑（如 F%3A）就紅，改完轉綠。
