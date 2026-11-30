---
label: gate
title: 閘門 plain 四行｜前綴重複
description: 現在：build 閘門的 plain 行顯示成「做了什麼：做了什麼：…」，規則要 brain 自己開頭寫前綴， 的 withPlain 又再加一次。缺什麼：兩邊只該有一邊加前綴，二選一還沒定。不補會怎樣：每個有 plain 的閘門都多一個前綴，使用者看到重複字樣。
state: decision
accept: 5ac6f7295e654040107c6a54bffb36e2bc1193facc5cfaa65633e198b2fb4336
---

來源：verify, task-20261130T131919, lib/plain.js:217 與 lib/plain.js:260；.fankeel/build/task-20261130T131919/build.md 閘門第 25-28 行、design.md 第 63-66 行，值內自帶「做了什麼：」

## 要做的
- lib/plain.js 方案 A：PLAIN_RULE（217 行）改成不要求 brain 寫前綴，並改 tests/plain-stem.test.js:58 的釘死字串
- lib/plain.js 方案 B：plainLines（260 行）遇到值已以該前綴開頭就不再加

## 驗收
- user: lib/plain.js 「選方案 A 還是 B」

## 不算完成
- touch: hooks/gate.js
