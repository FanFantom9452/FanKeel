---
label: away
title: away｜拒絕後繼續 hook
description: 現在：人離開時，會跳權限詢問的工具呼叫停在詢問等人按。缺什麼：一支 PermissionRequest hook，只在這個 session 標成離開、人還沒開口時回 deny（interrupt:false）並記進收工清單。不補會怎樣：人不在時 session 卡在詢問，回來才發現什麼都沒做。
state: ready
accept: d6df3cbca8a75b5ba1b8eafd0e0558607b1d1c910a5db03921d3ff32ef53f977
---

來源：[2026-11-26-away-deny-instead-of-prompting.md](../judgements/2026-11-26-away-deny-instead-of-prompting.md)（pick: D）；決定題 away-15。判決全路徑 docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md。
原本要做成：在 .claude-plugin/plugin.json 註冊 PermissionRequest hook；awayInForce 成立且 spokeAt 不晚於 handoverAt 時回 deny（interrupt:false），subagent 跟 childAway；被拒的呼叫排進收工清單並記一筆攔截。不用 permissions.denyInsteadOfPrompting：它只收 user/managed/--settings、整台機器生效、還會拿掉 AskUserQuestion。
docs/90-agent/reference/away-stops.md 在 :37 後加一列、:45 加一行未解。
動工先實測：Desktop 上這個 hook 會不會觸發、deny 後這一輪是否繼續；任一不成立就改走 A（只在 away-stops.md 記缺口）。
判決的邊界（不動、不重判，照判決 docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md 不在本條重開）：2026-11-26-away-deny-instead-of-prompting.md:25、2026-11-26-away-deny-instead-of-prompting.md:35、2026-11-26-away-deny-instead-of-prompting.md:74、2026-11-26-away-deny-instead-of-prompting.md:76、2026-11-26-away-deny-instead-of-prompting.md:77、2026-11-26-away-deny-instead-of-prompting.md:85、2026-11-26-away-deny-instead-of-prompting.md:138、2026-11-26-away-deny-instead-of-prompting.md:144、2026-11-26-away-deny-instead-of-prompting.md:173。

2026-11-27 設計細節（照判決 docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md :59-:66、:155-:190，冷讀 1 補）： - 為什麼不用那個設定：它只收 user、managed、--settings，repository 不能設；B 點名的 settings.local.json 不在範圍內。改寫使用者層會整台機器生效，而離開是每個 session 各自的紀錄，人在場的鄰居 session 會被拒。開著時 AskUserQuestion 被拿掉，交棒後自動走 Recommended 靠這個工具作答（away-stops.md:30-31）。C 只碰得到 fankeel 自己啟動的 -p session，碰不到 Desktop 主 session 與子 agent。A 的前提不成立：hooks/guard.js:289 只在硬停命中時輸出，plugin.json 沒有 PermissionRequest。 - 何時 deny：awayInForce 為真，且使用者自離開記號之後沒再開口。leavingAt 那條路一開口就被 hooks/inject.js:411 清掉；handoverAt 那條路不會被清，hook 要另外比 spokeAt > handoverAt（hooks/gate.js:297-299），成立就不出聲。 - 預設輸出為空；讀紀錄出錯也輸出空，寧可照常跳詢問。只讀這個 session 自己的紀錄。子 agent 沿用 childAway（hooks/guard.js:122-128），到 task.js down 或新任務為止。 - deny 的形狀：{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":"…","interrupt":false}}}；訊息附理由，沿用排隊句型（lib/guard.js:1131-1133）；照 hooks/guard.js:291-297 寫一列攔截日誌並以 queued: true 記進收工清單。 - away-stops.md :37 後那一列：| cc | Claude Code 自己的權限詢問（allow 清單外的呼叫） | — | — | 2026-11-27 判決（away-15）：交棒/away 中由 PermissionRequest hook 回 deny（不 interrupt）、附理由並排進收工清單；人在場或人已開口時 hook 不出聲，照常跳詢問。不採用 permissions.denyInsteadOfPrompting（CC 2.1.319）：它只能設在使用者層、managed 或 --settings，一開整台機器每個 session 都生效，而且會拿掉 AskUserQuestion，交棒的自動作答就沒了 | - away-stops.md :45「未解」那一行（實測通過後刪）：- PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發，官方文件沒明講，只有 issue #99887 的使用者回報；以攔截日誌第一次真的離開後的列數為準。 - 測試斷言：開啟時輸出是 deny、沒有 interrupt: true，並留下排隊紀錄與攔截列；一次使用者輸入後主線同一呼叫輸出為空；task.js down 之後子 agent 的呼叫輸出也為空；從沒離開的 session、交棒後開過口的主線都輸出為空。 - 翻轉：Desktop 主 session 或子 agent 不觸發，或 deny 結束這一輪 → 退回 A，缺口寫進 away-stops.md 的「未解」，設定仍不採用。Claude Code 之後讓設定能按 session 即時開關、而且不拿掉 AskUserQuestion → 重看 B。 - 相關：away-14（MCP 伺服器詢問）不被這支 hook 涵蓋，維持 watch；away-5（auto mode 硬停）不受影響。

2026-11-29 重寫三段時的現況：hook 本體已在 0681a232b、a697e6482（task-20261127T172551，commit 標 partial）落地——.claude-plugin/plugin.json 註冊了 PermissionRequest，hooks/away-deny.js 回 deny（interrupt:false）並排進收工清單，tests/away-deny.test.js 10 條綠，涵蓋離開時拒絕、人開口後照常詢問、人在場時不生效；away-stops.md 的 cc 列與「未解」那一行也已寫上。還沒做的是 eval.js -p 實跑一次與 Desktop 實測，兩者的結果都還沒寫進 away-stops.md。

## 要做的
- docs/90-agent/reference/away-stops.md — cc 列寫上 Desktop 實測結果（以「實測：」起頭，說主 session 與子 agent 是否觸發、deny 後這一輪是否繼續）與 eval.js -p 實跑的結果；實測通過就刪「未解」裡 issue #99887 那一行，不通過就照翻轉退回 A、缺口留在「未解」
- hooks/away-deny.js — 實測不通過時照翻轉退回 A：拆掉這支 hook 與 plugin.json 的註冊；通過則不動
- evals/away-deny（新檔） — eval.js -p 實跑用的 case，照 evals/replay-guard-always-true 的形狀：交棒中跑一個 allow 清單外的呼叫，看到 deny 且這一輪繼續

## 驗收
- measure: count-matches 實測： docs/90-agent/reference/away-stops.md >= 1
- measure: count-matches eval.js docs/90-agent/reference/away-stops.md >= 1
- user: docs/90-agent/reference/away-stops.md 「Desktop 實測看過了」

## 不算完成
- skip: tests/away-deny.test.js

驗收改過：2026-11-29 改成三段驗收；hook 已落地，剩 eval.js -p 與 Desktop 實測
