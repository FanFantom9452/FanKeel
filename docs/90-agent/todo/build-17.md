---
label: build
title: knip unused exports 未開
description: knip 的 unused exports 一格關著：6.45.1 仍認不得 CJS namespace 取用（clearBadge 追不到，11-11 重跑），開著回 196 個假陽性（6.39.0，10-01） — [docs/development.md](docs/01-guide/development.md).
state: blocked
link: docs/01-guide/development.md
group: knip 認得 CJS namespace
timing: upstream: knip 認得 CJS namespace property access
stamp: 2026-11-11
---

來源：3dc97182（2026-09-13）寫下 knip.json 時，unused files 已解，剩 unused exports 一格因 knip 不認 CJS namespace 取用而關著；74e03177（2026-10-01）用 6.39.0 重測，clearBadge 仍追不到，開著回 196 個假陽性。2026-10-07 的盤點用 6.40.0 重跑 knip --trace-export clearBadge，仍是 (no imports found)。2026-10-10 的盤點用 6.41.0 重跑 npx knip@6.41.0 --trace-export clearBadge，仍是 (no imports found)。2026-10-14 的盤點查 npm view knip version，仍是 6.41.0，沒有新版可試。2026-10-19 用 6.42.0、2026-10-21 用 6.42.1、2026-10-26 用 6.43.0、2026-10-30 用 6.44.0、2026-11-01 用 6.44.1 重跑同一條 trace-export，都是 (no imports found)。2026-11-07 的盤點查 npm view knip version，最新仍是 6.44.1，與 11-01 重跑的是同一版，再用 npx knip@6.44.1 --trace-export clearBadge 量一次，仍是 (no imports found)；本條目因此是把 11-01 的結果在今天再確認一次並重蓋日期，沒有新版可試，仍關著。2026-11-08 的盤點查 npm view knip version 為 6.44.2，用 npx --yes knip@6.44.2 --trace-export clearBadge 重量，結果是 (no imports found)，仍追不到 CJS namespace 取用，因此仍關著。2026-11-11 的盤點用 npx -y knip@6.45.0 --include exports --no-progress 重量，輸出 Unused exports (508)，clearBadge 仍列在 lib/badge.js:216:75（誤報，CJS namespace 取用仍追不到），比 6.39.0 的 196 個更多，因此仍關著。2026-11-11 第五輪盤點用 npx -y knip@6.45.1 重量：--trace-export clearBadge 仍是 (no imports found)，--include exports 輸出 Unused exports (513)，clearBadge 仍在誤報清單裡，CJS namespace 取用仍追不到，因此仍關著。

要做成：等 knip 認得 CJS namespace property access 的版本出來，把 knip.json 的 exports 一格打開。

完成條件：knip --trace-export clearBadge 找得到 import，knip --include exports 只剩真的未用 export，並更新 docs/01-guide/development.md 的 knip 一節。
