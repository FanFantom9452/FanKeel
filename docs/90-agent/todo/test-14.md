---
label: test
title: 測試｜整套才紅的兩個測試偶發
description: 現在：0.111.50 發版後整套連紅兩次，一次是 `tests/station-chartroom.test.js:114` 連不上伺服器（fetch failed），一次是 `tests/station-cli.test.js:248` 首次掃描 3377ms 超過門檻；兩個單獨跑都過，第三次整套才綠。缺什麼：只見過一次，分不出是測試寫法還是程式本身的問題，要等再紅時讀 TAP（測試的輸出紀錄）找原因。不補會怎樣：發版前整套可能又要多跑幾輪，chartroom 那條也沒有別的條目在追。
state: watch
link: tests/station-chartroom.test.js
group: 全套 suite 再紅
timing: if: 這兩個測試之一在全套 suite 再紅一次
stamp: 2026-11-07
accept: 1faddd0a64524971d3e944225db554459265c5901669068e89acd7c9d6b11999
---

來源：2026-10-21 TODO 全表盤點（session b7a7d8d4）land 站的 retro 讀完整段對話後列為 backlog，使用者在 land gate 選「全記成 TODO」。

這次發版 0.111.50 後全套 suite 連紅兩次：第一次 station-chartroom.test.js:114 fetch failed，單獨跑 7/7 通過；第二次 station-cli.test.js:248 第一次掃描花了 3377ms 超過門檻。第三次才綠（4934 pass）。兩份 TAP 留在 task 的 build 目錄。station-cli 已有 test-1 的 Watch 涵蓋，chartroom 沒有任何條目。

## 為什麼還開著

目前只見過一次，單獨跑都過，沒有足夠證據判斷是測試還是程式的問題；等它再紅時有新的 TAP 才值得動手。

## 要做的
- tests/station-chartroom.test.js — 再紅時讀 TAP 的 not ok 區塊找根因，查伺服器啟動與 fetch 的時序，根因寫進本條後修掉。
- tests/station-cli.test.js — 首次掃描那條再紅時，決定放寬門檻或改量法，根因寫進本條後修掉。

## 驗收
- run: node --test tests/station-chartroom.test.js
- run: node --test tests/station-cli.test.js
- run: node scripts/suite.js --nightly --command "npm test"
- run: node scripts/suite.js --nightly --command "npm test"
- run: node scripts/suite.js --nightly --command "npm test"

原本的完成條件是「修正後連跑全套數次都綠」，三段改寫時掉了，上面三條 run: 補回：兩個測試原本只在整套裡紅、單獨跑都過，所以單檔的兩條 run: 綠不能證明修好，要整套連跑三次都綠。--nightly 不需要 session、不寫紀錄，--command 換成整套 npm test。

## 不算完成
- skip: tests/station-chartroom.test.js
- skip: tests/station-cli.test.js

驗收改過：2026-11-29 改成三段驗收

驗收改過：2026-11-29 補回修正後連跑全套數次都綠
