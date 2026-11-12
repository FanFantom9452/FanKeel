---
label: ledger
title: brief prefix 印到別組內容
description: 多組共用一個 build 目錄時，brief --group --prefix 印出別組的內容，task 簡報檔也沒生成
state: done
link: scripts/ledger.js
done:
  at: 2026-11-13
  sha: f1b20c9af0639ee4f1ade6a0d47516eb88a42a9d
  disposition: done
---

來源：F 組報告（build-g6）：ledger.js brief --group 的 prefix 印出的是別組（flows）的內容，task-2-brief.md 也未生成，實作者只好直接讀計畫。本批 N 組的 prefix 也不是 N 組自己的前言。尚未確認原因（可能是共用 build 目錄的快取）。

要做成：找出 prefix 取內容的來源並讓它只讀 --plan 指向的計畫。

完成條件：兩份不同計畫先後跑 brief --group --prefix，各自印自己的內容，並有一條測試在取錯時變紅。
