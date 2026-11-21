---
label: away
title: 離開模式｜子 agent 詢問懸著
description: 現在：Away 時背景子 agent 的指令停在權限詢問，沒人能按，一卡就是一小時以上。缺什麼：離開模式直接拒絕並附理由，await 說出是哪個子 agent 懸著。不補會怎樣：station 重設計這次白等 4.4 小時。
state: done
done:
  at: 2026-11-21
  sha: 19a34bb82
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：判決 docs/90-agent/judgements/2026-11-20-neighbour-build-slow.md（task-20261119T031644，station 重新設計的 build）。

使用者在 11-19 11:50Z 設成 Away 之後，背景 build stage agent 底下的 implementer 有三次 Bash 呼叫停在權限詢問，沒有人能按：
1. 17:59:35–19:14:05，兩個 implementer 同時卡住（`cp … .bak`、`rm -r …/scratch/g-t1-fix1`），75 分鐘。
2. 20:01:20–21:19:47，`git -C F:/ymlab/fankeel checkout -- station-ui/src/lib/review.ts`，78 分鐘（subagent transcript agent-adfc0c8c1e834d69f.jsonl 第 25–26 行）。
3. 11-20 03:34:23–04:16:29，42 分鐘。
合計卡住 3.25 小時，善後又約 1.2 小時，是 build 20.2 小時的 22%。這段時間沒有任何別的 implementer 起跑。stage agent 被結束後，這些呼叫才被拒絕。

await.js 把它報成 lost（主 session 判斷為誤報）或「30 分鐘沒動靜」，說不出是子 agent 的工具呼叫懸著。`build-failed.md` 的 count 已到 14。

應變成：
- 離開模式下，背景 subagent 會觸發權限詢問的工具呼叫直接拒絕並附理由，讓 agent 改走別條路，不要懸著。位置：`lib/guard.js:566-569` 的離開模式規則、`lib/guard.js:1159` `awayVerdict`、`hooks/guard.js:163-170` 的 subagent 分支。
- `scripts/await.js:253` 與 `scripts/await.js:267` 的 lost/timeout 訊息要能說「某個子 agent 的工具呼叫已懸著 N 分鐘」（預設 timeout 在 `scripts/await.js:102`）。

先查：那幾次詢問是哪一層發的（Claude Code 權限規則，還是 fankeel guard 的 ask）。這件事判決沒查出來，它決定只改 guard 夠不夠。

相關條目（不重複）：plan 階段｜沒列會被擋的指令（build-21，講 hook 擋下而不是懸著的詢問）、auto mode 硬停｜沒實測紀錄（away-5）、權限｜auto 模式偶爾擋下寫檔（stage-agents-10）。

完成條件：有測試證明 Away 時，背景 subagent 會觸發詢問的呼叫立刻得到拒絕和理由，不會懸著；await.js 的訊息點名懸著的子 agent 與分鐘數。
