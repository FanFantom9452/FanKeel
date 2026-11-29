---
label: inject
title: survey 讀文件句｜待改模板
description: 現在：survey 的「Read whatever documents this area; say if code differs.」只是一句提醒。缺什麼：沒有模板格子可以檢查。不補會怎樣：文件與程式不符時 survey 可能不報，到後面的站才發現。
state: watch
link: lib/stages.js
group: Watch
timing: if: 再找到一件 survey 漏報的既有文件漂移，或決定 prose-only 規則一律要可檢查
stamp: 2026-11-29
accept: f0786d89fecf944dcec1343e858952d26ae2dc82bfac387b495beb880992f65b
---

來源：task-20261129T081904 的判決 docs/90-agent/judgements/2026-11-29-inject-vague-survey-read-docs.md（pick 留，would flip if 改寫）。判決不採用「modules 行和 planned 行已經帶了文件意識」（:109）：那兩處都沒要求比對文件與程式，所以不能拿它們當載體把這句刪掉。

## 要做的

- lib/stages.js 的 survey 規則改成 `Read the docs for this area; fill `doc differs:`.`，並在 lib/stages.js 的 survey 輸出模板 `planned, not built:` 後加一行 `doc differs: <doc path:line vs code path:line, or "none">`
- tests/stages-branch.test.js 的 8 條規則原文與 prompt_bytes 跟著改，重生 skills/registry.json

## 驗收

- run: node --test tests/stages.test.js tests/stages-branch.test.js
- run: node --test tests/inject-caps.test.js

## 不算完成

- skip: 只改規則句、模板沒有 `doc differs:` 這一格
