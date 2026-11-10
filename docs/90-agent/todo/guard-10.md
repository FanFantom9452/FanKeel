---
label: guard
title: 自訂預答攔截規則
description: 預答時哪些指令要停下來等人，目前寫死在程式裡，使用者無法自己加白名單或加攔截規則
state: done
link: lib/guard.js
done:
  at: 2026-11-10
  sha: df5b68102
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源：使用者 2026-11-10 在手機 Remote Control 看到 Trovara session（NSN 料編單 AI 建議草圖）跳出「允許 Claude 執行嗎？」，指令是 .venv-uv/Scripts/ruff.exe check。查 transcript 確認這不是 Claude Code 自己的權限，而是 fankeel 的 PreToolUse hook 回 ask：任務開了預答，lib/guard.js 的 HARD_STOPS.launch 把任何直接呼叫、又不在 node、git、python 等白名單裡的 .exe 都當成「啟動 GUI 程式」，hooks/mod.ts 再把它標成要人回答。ruff.exe 只是命令列 linter，卻讓 reviewer 停了 193 秒。使用者要的是：之後要能自己定義攔截規則。要做成：在 profile 或 .fankeel 底下的設定檔，讓使用者對 push、delete、merge、launch 四類加 allow（例如 ruff.exe、docker run --rm、git merge-base）與 deny 樣式，預設值維持現行；station 或 profile show 看得到目前生效的規則。完成的判準：加一條 allow ruff.exe 後同一條指令在預答下不再 ask，未加時照舊 ask，兩者都有測試。

## 完成紀錄

profile 可以寫自訂的預答放行與攔截規則，profile show 會印出生效的規則；預答期間改寫這組規則一律硬停。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit f601e3127
- commit 89385a45d
- commit b1cd16a88
- commit ce4fa8afe
- commit 6d23a5cec
- commit df5b68102
