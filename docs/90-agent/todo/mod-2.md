---
label: mod
title: mod｜strict 型別警告
description: 現在：2026-11-26 在 2.1.332 跑 `claude plugin validate . --strict` 失敗，hooks 的 TypeScript 模組共 116 條型別警告。缺什麼：把型別修乾淨，開發文件才能改成帶 --strict。不補會怎樣：Claude Code 改了 mod 介面時，型別檢查淹在 116 條舊警告裡，看不出新壞的是哪條。
state: decision
accept: fd4c2c52e5bfda3bceb026413315643a851558f39c22a3f2b53ee3e4b8899b44
---

來源：2026-11-26 判決（CC 2.1.317–332，docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md）的第 2 件；判決寫「validate --strict 報出 mod 型別錯誤 → 第 2 件升為修碼任務」。changelog 2.1.323 原句："Added type checking of a plugin's TypeScript hooks module to `claude plugin validate`; each finding is a warning, and `--strict` fails on it"。
分布：TS2532 41（可能是 undefined）、TS2322 25、TS5097 22（import 路徑以 .ts 結尾，validator 的 tsconfig 沒開 allowImportingTsExtensions；引擎本身吃 .ts，所以不能直接拿掉副檔名，先查 validator 能不能設）、TS2345 15、TS18048 9、TS2488 2、TS2774 1（hooks/pane.ts:1469 的 got.Svg 是刻意的執行期檢查）、TS2538 1。抽查 mod.ts:72、pane-bar.ts:88、pane.ts:1469 都不是執行期 bug。另外 --strict 還報 LICENSE 缺、icon 缺（plugin 目錄的檢查，不影響結果）。未追蹤的 hooks/pane-band.ts（5ce39390e 已刪）也被掃到。
要做成：修掉型別警告，TS5097 找出正確設法；乾淨後把 docs/01-guide/development.md:15 改成 `claude plugin validate . --strict`，並考慮放進 suite。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md 的 2026-11-26-cc-2-1-317-332.md:33、2026-11-26-cc-2-1-317-332.md:37、2026-11-26-cc-2-1-317-332.md:39、2026-11-26-cc-2-1-317-332.md:40、2026-11-26-cc-2-1-317-332.md:42、2026-11-26-cc-2-1-317-332.md:57、2026-11-26-cc-2-1-317-332.md:58、2026-11-26-cc-2-1-317-332.md:67、2026-11-26-cc-2-1-317-332.md:70、2026-11-26-cc-2-1-317-332.md:73、2026-11-26-cc-2-1-317-332.md:82、2026-11-26-cc-2-1-317-332.md:83、2026-11-26-cc-2-1-317-332.md:84、2026-11-26-cc-2-1-317-332.md:92、2026-11-26-cc-2-1-317-332.md:105、2026-11-26-cc-2-1-317-332.md:106、2026-11-26-cc-2-1-317-332.md:115、2026-11-26-cc-2-1-317-332.md:121、2026-11-26-cc-2-1-317-332.md:148。

2026-11-26 補（冷讀 1）：mod 由 hooks/hooks.json:2 宣告、入口 hooks/mod.ts:1；跑 validate 前要先清掉 CLAUDE_CODE_CHILD_SESSION。判決（docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md）reader 回報這段 mod 介面至少改 6 條（2.1.332 :78、:123；2.1.328 :656；2.1.323 :1424、:1628；2.1.321 :1804；2.1.318 :1982、:2039），scripts/ 沒有別的型別檢查。判決以為 hooks/pane-band.ts 沒被 mod.ts 引入、不會被掃到，實跑時 validate 有掃它。validate 跑完 git status 沒有多出檔，不寫型別檔。判決寫這種情況「升為修碼任務並排第一」：這次只開 TODO，因為 116 條都不是執行期 bug。

2026-11-29 補（改寫三段時實跑）：在 25f314669、Claude Code 2.1.332，清掉 CLAUDE_CODE_CHILD_SESSION 後跑 `claude plugin validate . --strict`，exit 0、印 ✔ Validation passed，輸出沒有任何 TS 型別警告；型別由 6d1b75abc、3834f92d1、d2101ac05、8077a1b77 修掉。docs/01-guide/development.md:15 已經是 `claude plugin validate . --strict`（8077a1b77）。舊完成條件的兩個子句都已經成立，寫不出現在紅的驗收；剩下的只有舊「要做成」裡「考慮放進 suite」：tests/plugin-validate.test.js:12 跑 validate 沒帶 --strict。所以改 decision，由使用者決定直接結案，還是讓 suite 帶 --strict。

## 要做的
- tests/plugin-validate.test.js — 使用者要放進 suite 時，:12 的 validate 加上 `--strict`，型別警告會讓 suite 紅
- docs/01-guide/development.md — :15 已帶 `--strict`，只在 suite 也帶時核對說法一致

## 驗收
- user: docs/90-agent/todo/mod-2.md 「mod｜strict 型別警告」

## 不算完成
- touch: hooks/hooks.json
- skip: tests/plugin-validate.test.js

驗收改過：2026-11-29 改成三段驗收；validate --strict 已綠，寫不出紅的驗收，改 decision 讓使用者決定

驗收改過：2026-11-29 validate --strict 的行號更正為 development.md:15
