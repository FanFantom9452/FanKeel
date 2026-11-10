---
label: why
title: why.js 沒有 docs 樹時不說
description: 沒有 docs 樹時 pagesOf 回空，why.js 只印沒有命中，不說頁面根本沒掃
state: done
done:
  at: 2026-11-10
  sha: 2ae6cca49
  disposition: done
---

來源：任務 task-20261110T021506（why.js 與分支外追問）的 verify，adversary 指出。lib/docsearch.js 的 pagesOf 在專案沒有 docs 樹時回空陣列，scripts/why.js 因此只印「沒有命中」，看不出是沒掃還是沒找到。
完成條件：在沒有 docs/ 的暫存 repo 跑 why.js <詞>，輸出有一行「沒掃的：」點名沒有 docs 樹，並有測試釘住。
