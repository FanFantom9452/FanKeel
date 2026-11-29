---
label: build
title: knip｜未用 export 檢查關著
description: 現在：knip（找出沒被用到的程式碼的工具）的「未用 export」這一格檢查關著，因為它認不得 CommonJS 用 namespace 取用函式的寫法；2026-11-11 用 6.45.1 重量，仍追不到 clearBadge。 缺什麼：要等 knip 出新版認得這種寫法，再把 knip.json 的這一格打開。 不補會怎樣：這格關著，真正沒用到的 export（對外匯出的函式）不會被抓出來；現在打開則會報出 500 多個、混著大量誤報，分不出真假。
state: blocked
link: docs/01-guide/development.md
group: knip 認得 CJS namespace
timing: upstream: knip 認得 CJS namespace property access
stamp: 2026-11-26
accept: 180dbbfde1cacd9b54ec65c111c8413b6f7ade052eee7528b5e58bee156a4201
---

來源：3dc97182（2026-09-13）寫下 knip.json 時，unused files 已解，剩 unused exports 一格因 knip 不認 CJS namespace 取用而關著；74e03177（2026-10-01）用 6.39.0 重測，clearBadge 仍追不到，開著回 196 個假陽性。2026-10-07 的盤點用 6.40.0 重跑 knip --trace-export clearBadge，仍是 (no imports found)。2026-10-10 的盤點用 6.41.0 重跑 npx knip@6.41.0 --trace-export clearBadge，仍是 (no imports found)。2026-10-14 的盤點查 npm view knip version，仍是 6.41.0，沒有新版可試。2026-10-19 用 6.42.0、2026-10-21 用 6.42.1、2026-10-26 用 6.43.0、2026-10-30 用 6.44.0、2026-11-01 用 6.44.1 重跑同一條 trace-export，都是 (no imports found)。2026-11-07 的盤點查 npm view knip version，最新仍是 6.44.1，與 11-01 重跑的是同一版，再用 npx knip@6.44.1 --trace-export clearBadge 量一次，仍是 (no imports found)；本條目因此是把 11-01 的結果在今天再確認一次並重蓋日期，沒有新版可試，仍關著。2026-11-08 的盤點查 npm view knip version 為 6.44.2，用 npx --yes knip@6.44.2 --trace-export clearBadge 重量，結果是 (no imports found)，仍追不到 CJS namespace 取用，因此仍關著。2026-11-11 的盤點用 npx -y knip@6.45.0 --include exports --no-progress 重量，輸出 Unused exports (508)，clearBadge 仍列在 lib/badge.js:216:75（誤報，CJS namespace 取用仍追不到），比 6.39.0 的 196 個更多，因此仍關著。2026-11-11 第五輪盤點用 npx -y knip@6.45.1 重量：--trace-export clearBadge 仍是 (no imports found)，--include exports 輸出 Unused exports (513)，clearBadge 仍在誤報清單裡，CJS namespace 取用仍追不到，因此仍關著。2026-11-19 第二輪盤點查 npm view knip version 為 6.46.1，用 npx -y knip@6.46.1 重量：--trace-export clearBadge 仍是 (no imports found)，--include exports 輸出 Unused exports (622)，clearBadge 仍列在 lib/badge.js:216:75（誤報），CJS namespace 取用仍追不到，因此仍關著並重蓋日期。

2026-11-24 第五輪盤點查 npm view knip version 為 6.48.0，用 npx -y knip@6.48.0 重量：--trace-export clearBadge 仍是 (no imports found)，--include exports 輸出 Unused exports (642)，比 6.46.1 的 622 個又多，CJS namespace 取用仍追不到，因此 exports 這一格仍關著；重蓋日期。

2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變，重新蓋日期。

## 要做的
- knip.json — 等 knip 認得 CJS namespace property access 的版本出來，拿掉 `exclude` 裡的 exports 一格；knip --trace-export clearBadge 要找得到 import，knip --include exports 只剩真的未用 export。
- docs/01-guide/development.md — 更新 knip 一節：exports 一格打開、用的是哪一版 knip。

## 驗收
- measure: count-matches exclude knip.json == 0
- measure: count-matches "The exports row is excluded" docs/01-guide/development.md == 0

## 不算完成
- touch: lib/badge.js

驗收改過：2026-11-29 改成三段驗收
