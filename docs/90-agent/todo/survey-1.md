---
label: survey
title: survey｜只認得內建的幾種語言
description: 現在：`scripts/survey.js`（開工前掃描專案、讀出符號和引用的腳本）只認得內建清單裡的程式語言（JS/TS、Python、Go、Rust 等），其他語言的檔案只比對檔名，列進 `skipped.noPattern`（沒有規則可讀、留給人看的清單）。缺什麼：清單以外的語言的讀法還沒寫，要等真的有專案用到才補一列。不補會怎樣：遇到那種語言的專案，它檔案裡的符號和引用都讀不到，survey 對那部分程式等於沒看。
state: watch
link: scripts/survey.js
group: 需要第十一種語言
timing: if: a repository needs an eleventh language
stamp: 2026-11-07
---

來源：c860156c（2026-08-21，close the deferred list）把這行寫進 TODO.md：survey.js 目前只認得內建清單裡的語言，其餘退回只比對檔名，等真有專案需要再加一列；2af15939 起改述為列入 `skipped.noPattern` 交人看。

要做成：某個專案帶有第十一種語言時，在 [scripts/survey.js](scripts/survey.js) 補一列該語言的 pattern，讓它不再落進 `skipped.noPattern`。

完成條件：該專案跑 survey 後，其語言檔不再出現在 `skipped.noPattern`，且符號與引用都被讀到。
