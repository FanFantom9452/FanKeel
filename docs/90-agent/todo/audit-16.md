---
label: audit
title: 原始碼註解｜斷鏈沒人掃
description: 現在：audit 只查文件，原始碼註解裡指向已刪 ADR 或漂移行號的指標沒人掃（Trovara 量到 26 檔 127 行）。 缺什麼：一個掃註解內 path／ADR／行號指標的檢查，與重述型註解的判準。 不補會怎樣：agent 跟著註解找文件撲空，文件瘦身後的斷鏈一直留在程式碼裡。
state: decision
link: scripts/docs-check.js
accept: 87a12354138f7725a1bb4e6814608569afa079e0042e035710beca694bd81bf5
---

來源：Trovara spike task-20261129T054431（刪 99% 註解有沒有依據），報告 F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261129T054431/survey.md 與 build.md；外部 16 份來源評等表 scratch/research-comments.md。

結論摘要：沒有證據支持全刪註解；錯誤或過時註解有害（2404.03114、2504.14119，叫模型忽略也擋不住），準確的 why 註解有益（2601.23059）。所以 fankeel 該做的不是刪註解，而是讓註解保持「真」。Trovara 實例：backend/src/modules/auth/service.py:213 引用 ADR-0021，該 ADR 只在本機 tag docs-pre-slim 的 docs/99-archive/adr/；同類共 26 檔 127 行（ADR-0021、0016、0019、0015、0009）。frontend/src/components/ui/toast.tsx:27 引用 spec 行號疑似漂移。

## 要做的

- scripts/comment-refs.js（新檔）：從原始碼註解（.py、.ts、.tsx、.js 起步）抽出 repo 內路徑、ADR 編號、path:line 指標，比對工作樹（對 Trovara 應回報 backend/src/modules/auth/service.py:213 的 ADR-0021，總數與 127 行同量級），回報目標不存在與 path:line 超出檔尾的指標；只回報，不改檔。外部 URL 不查；刻意的歷史引用用行內標記豁免，標記寫法在設計時定。
- scripts/docs-check.js：決定 comment-refs 是併進 docs-check 每次 land 前跑，還是只在 docs-audit 的週期性 sweep 跑（看 Trovara 規模下的耗時）。
- agents/fankeel-implementer.md：第 88 行「只寫程式說不出的 why」旁補一句「改到含指標的註解時順手修斷鏈」；重述型註解要不要列入掃描在設計時由范董決定，不做全刪。
- tests/comment-refs.test.js（新檔）：一個指向不存在 ADR 的註解被回報；一個指向存在檔的註解不被回報；一個帶豁免標記的歷史引用不被回報。

## 驗收

- run: node --test tests/comment-refs.test.js
- run: node scripts/comment-refs.js
- user: docs/90-agent/todo/ 本條「同意掃原始碼註解裡的斷掉指標，範圍我定」

## 不算完成

- limit: scripts/comment-refs.js 只能回報，不得刪或改原始碼註解。
- skip: 只寫成規則文字、沒有腳本能跑。
- skip: 只支援 ADR 編號、不支援 path 與 path:line。
