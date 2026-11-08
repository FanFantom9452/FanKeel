---
label: commit
title: commit 也帶 Task trailer
description: Fankeel-Task trailer 只在 land 的 merge 寫入，commit.js 提交的一般 commit 都沒有，最近 300 筆 main commit 查不到一筆
state: ready
link: docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md
---

來源：docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md §四(1)。缺口：scripts/land.js:62 寫 'Fankeel-Task: ' + sessionId，但只在 merge；scripts/commit.js:122 的 git commit -o -F 與 :133 的 git commit -F 都不帶；git log -300 --format=%B | grep -c Fankeel-Task 是 0。第一刀：把 land.js:61-62 的 trailer 組字抽成 lib/ 內一個小函式（放 lib/handoff.js 旁），commit.js 組 message 時若本 session 的 registry 條目 active，就在尾端接 \n\n<trailer>。id 先定案：adopt 會換 session id（docs/90-agent/reference/registry.md:527），所以 Fankeel-Task 用 task-<started>（.fankeel/build/task-*/ 與 bundle 都找得到的鍵），land.js 與 commit.js 兩處統一，sessionId 另列 Fankeel-Session:。完成條件：tests/ 加一個測試，有 active 條目時 commit 內文含 Fankeel-Task，沒有 active 條目時不含；該測試在修之前是紅的。
