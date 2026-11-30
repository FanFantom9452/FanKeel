---
label: stage-agents
title: commit 檔格式｜agent 讀不到
description: 現在：stage agent 只知道 commit 檔第一行是 into，不知道下一行起要列路徑。缺什麼：agent 讀得到的格式說明，以及 commit.js 對沒列路徑的明確拒絕。不補會怎樣：commit 失敗、agent 被叫醒重寫，一輪多花幾分鐘。
state: done
accept: 4bcb018d6781f7d9982971673ccd6c3d7ff6dc55b3413b68a768fbf96f19f453
done:
  at: 2026-11-30
  sha: 221e56a6c
  disposition: done
  session: ba97e2ca-ffe8-4190-810b-997d4871af77
---

來源：判決 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md（task-20261129T142248，verify 第 2 輪：commit 檔 into 後面沒有路徑行，commit.js 把訊息的第一行當成路徑讀掉，剩下的 Co-Authored-By 行被當 subject，commit.format 檢查才失敗）。
範圍：判決第 197-207 行的修法分成四處，本條只做其中一項。修正輪沒有 render 判決不能離開 build（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:198）已在 14705e9c2 落地（0.272.2）；人在不在不一致（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:205）是 away-18；bundle 新舊檢查（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:204）是 station-ui-34；commit 檔格式（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:206）是 stage-agents-20；叫醒整個 stage agent 要不要鬆（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:207）判決說是另一題，這次不開。暫停本身照設計（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:68），不改 hooks/gate.js:221。
判決裡的否定句已讀，本條不違反：docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:48 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:68 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:78 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:87 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:116 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:156 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:198 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:199 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:207 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:226 

## 要做的

- agents/fankeel-brain.md：33 行只說 commit 檔第一行是 into <path>；要補上完整格式：第一行 into <主樹路徑>，接著每行一個要 commit 的路徑，再一個空行，然後才是 commit 訊息。這條規則現在只在 scripts/commit.js 的 parseBlock（33-42 行），stage agent 讀不到。
- scripts/commit.js：parseBlock 現在把空行前的每一行都當路徑（36 行）；into 之後沒有任何路徑行時，改成直接回「into 後面要列要 commit 的路徑」，不再把訊息當路徑讀下去。
- tests/commit-into-nopath.test.js（新檔）：into 行後接空行再接訊息的 commit 檔，commit.js 以那句說明拒絕，且不提 commit.format。

## 驗收

- run: node --test tests/commit-into-nopath.test.js

## 不算完成

- skip: tests/commit-into-nopath.test.js

驗收改過：2026-11-30 cold read 第 1 輪：補範圍行與漏寫處

## 驗收證據

2026-11-30 實跑輸出（ran-commit-into-nopath.txt，10 行）：

```text
warning: in the working copy of 'a.txt', LF will be replaced by CRLF the next time Git touches it
✔ into line then a blank line is refused with exit 1 and no commit (27494.8109ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 27828.1028
```

## 完成紀錄

commit.js 現在會拒絕 into 行後沒列路徑的 commit 檔，fankeel-brain 的說明也寫明了格式。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-30-ba97e2ca)

- commit 7d629fdda
- commit 178eacc97
