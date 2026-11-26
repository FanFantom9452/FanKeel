---
label: guard
title: guard｜當掉時放行還是擋下
description: 現在：plugin.json 的 command hook 都沒設 onFailure，`hooks/stop.js` 的原則是每條路都 exit 0。缺什麼：決定 guard 這類守門 hook 當掉時要放行還是擋下；2.1.329 起 `"onFailure": "block"` 可以讓 hook 失敗時拒絕工具呼叫。不補會怎樣：Code Mode 下 PreToolUse hook 出錯時工具呼叫照樣執行，guard 一當掉就等於沒有。
state: decision
---

來源：2026-11-26 判決（CC 2.1.317–332）。changelog 2.1.329 原句："Changed Code Mode so a PreToolUse hook that errors no longer refuses a script's tool call, as outside Code Mode; set `"onFailure": "block"` on a command, HTTP or MCP tool hook that must refuse"。官方文件 code-mode 頁的表：沒設時 hook 逾時→拒絕、其他失敗→繼續到權限檢查；block 兩者都拒絕；continue 兩者都繼續。
要做成：由人決定 guard.js（與其他 PreToolUse 守門 hook）設不設 onFailure: block。取捨：設了，guard 有 bug 會卡死整個 session 的所有 Bash；不設，guard 當掉時什麼都放行。
完成條件：決定寫進 docs/90-agent/reference/enforcement.md，plugin.json 照決定設；若設 block，tests 有一條確認 plugin.json 裡 guard 的項目帶 onFailure。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：2026-11-26-cc-2-1-317-332.md:33、2026-11-26-cc-2-1-317-332.md:37、2026-11-26-cc-2-1-317-332.md:39、2026-11-26-cc-2-1-317-332.md:40、2026-11-26-cc-2-1-317-332.md:42、2026-11-26-cc-2-1-317-332.md:57、2026-11-26-cc-2-1-317-332.md:58、2026-11-26-cc-2-1-317-332.md:67、2026-11-26-cc-2-1-317-332.md:70、2026-11-26-cc-2-1-317-332.md:73、2026-11-26-cc-2-1-317-332.md:82、2026-11-26-cc-2-1-317-332.md:83、2026-11-26-cc-2-1-317-332.md:84、2026-11-26-cc-2-1-317-332.md:92、2026-11-26-cc-2-1-317-332.md:105、2026-11-26-cc-2-1-317-332.md:106、2026-11-26-cc-2-1-317-332.md:115、2026-11-26-cc-2-1-317-332.md:121、2026-11-26-cc-2-1-317-332.md:148。

2026-11-26 補（冷讀 1）：判決表的出處是 changelog :546（已抽查）。command hook 的 `onFailure` 是哪一版加的、11-02 那次有沒有看過，判決沒查到，動手前先查。
