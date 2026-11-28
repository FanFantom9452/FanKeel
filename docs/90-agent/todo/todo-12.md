---
label: todo
title: todo done｜認不出偽造對話
description: 現在：`done` 對 --session 只查 `<config>/projects/*/` 底下有沒有同名 jsonl，agent 自己寫一個含使用者原話的 `projects/p/fake.jsonl` 就能關掉條目。缺什麼：沒驗檔名、檔內 sessionId 是否為 harness 寫的真對話，也沒排除呼叫者自己的寫入。不補會怎樣：user: 驗收行形同虛設，任何 agent 都能偽造使用者同意。
state: decision
accept: 716213e79bd32ef5a5278da84d206a6fab98eb6aa9b02342a0da69f851929f6f
---

來源：verify 第 2 輪 adversary，.fankeel/build/task-20261128T145612/verify-2.md:30；lib/detail.js:788、lib/todo.js:886
## 要做的
- lib/detail.js：readIndex 與 lib/todo.js 的 transcriptFor 只信 harness 寫的對話（檔名等於 id、檔內 sessionId 等於 id、非呼叫 agent 自己的 session），偽造檔一律拒絕。
- tests/todo-done-verify.test.js：新增一例，寫 projects/p/fake.jsonl 含使用者原話，跑 done <id> --session fake，必須被拒、條目仍開著。
## 驗收
- run: node --test tests/todo-done-verify.test.js
- user: docs/90-agent/todo/agent-4.md 「怎樣算 harness 寫的真對話，我同意這個判斷」
## 不算完成
- limit: tests/todo-done-verify.test.js 不得只拒 --transcript 或只比對檔名而不看檔內 sessionId
- skip: tests/todo-done-verify.test.js 測試沒真的寫偽造檔就跑 done
