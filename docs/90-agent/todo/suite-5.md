---
label: suite
title: 別人在跑時 suite 減半 worker
description: 5 個 land 同時跑全套時 63 個 worker 佔滿機器；偵測到其他活躍 session 就把 worker 減半
state: ready
link: docs/90-agent/judgements/2026-11-09-parallel-session-contention.md
---

來源：判決 2026-11-09-parallel-session-contention 的第三題，使用者答「有跑完整測試套件，而且不只一個」，pick 因此加上前置：lib/suite.js 偵測到其他活躍 session 時把 worker 數減半。判決 2026-11-09-neighbour-wait-no-wake 把它排在 wait.js 與 land 背景 suite 之後。要做成：suite.js 起跑前讀 registry 的 active 條目（去掉自己），有其他活躍 session 時 --test-concurrency 取原值的一半。完成標準：一個測試在有兩個假 active 條目時斷言 worker 數減半，沒有時不變。
