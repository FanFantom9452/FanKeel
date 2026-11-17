---
label: await
title: 舊 await｜已交報告仍喊逾時
description: 現在：agent 交過報告後被 SendMessage 叫醒，新開的 await 等不到新 handback，30 分鐘後喊 timeout 並寫 failed 檔 缺什麼：await 認得出「早已交報告、叫醒後又停下」的 agent 不補會怎樣：主控收到假失敗，多寫一份 failed 檔
state: done
done:
  at: 2026-11-18
  sha: e88578685
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

判決：docs/90-agent/judgements/2026-11-17-six-fixes-design.md（第 5 項 a，已重現）。
- 實例 A：主 transcript :4181（04:32:11Z）g12 brain a93390c247a0ef130 交回；:4210 主控 SendMessage 轉 commit 結果；:4211 開 await.js --since 那個 commit 檔；:4464（05:02:37Z）印 `group 28 … timeout` 並寫 .fankeel/build/task-20261116T163417/build-g28-failed.md。
- 實例二（2026-11-17，本 session d50b17ae）：第二輪判官被 `Workflow returned:` 叫醒後已交回，背景 await 30 分鐘後仍印 timeout 並寫 .fankeel/build/task-20261117T044648/survey-failed.md。
- 成因（推論）：被叫醒後的回覆不是新的 handback，也沒有更新的報告或 commit 檔，所以 returned 的條件永遠不成立（lib/handoff.js:1104 只涵蓋 handback 晚於 mark 的情況，tests/await-handed-back.test.js:83）。B 的 busy（576fac653）在這段時間幫不上，因為沒有任何檔在動。
- 修法：不能寫成「曾經 handback 就安靜結束」，因為收到 gate 答案的 brain 也曾 handback，卻還在做事。要三個條件同時成立，才以 returned 類結束、不寫 failed 檔：handback 早於 mark；mark 之後 agent 又停下（readEnds 已在 scripts/await.js:118 讀到）；沒有未完成的 tool、背景 shell 或子 agent。
- 沒追的：輸出的「group 28」和檔名 g28 為甚麼對不上 g12；為甚麼沒有先以 lost 結束。
- 和「等待通知｜主控誤當最終報告」「叫醒的 agent｜第二份報告丟失」合成一個任務，要等 B 進 main。
完成條件：測試重現「handback 早於 mark、叫醒後又停下、沒有未完成工作」的情況，await 以 returned 類結束、不寫 failed 檔；收到 gate 答案後仍在做事的 brain 照常等待，不會被提早結束。

## 完成紀錄

等待開始前就交回、之後才停下的 agent 不再被喊逾時。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 411e52853
- commit e88578685
