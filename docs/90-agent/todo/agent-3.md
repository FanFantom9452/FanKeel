---
label: 站agent
title: 等待通知｜主控誤當最終報告
description: 現在：站 agent 以 waiting 收尾時 harness 連發「waiting on its own background work」通知 缺什麼：主控判讀這種通知與向使用者回報誰還在外面的規則 不補會怎樣：使用者以為 agent 出去沒回來
state: done
done:
  at: 2026-11-18
  sha: e88578685
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

判決：docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md（A 04:23–04:32Z 五則，B 兩則；agents/fankeel-brain.md:213-219 規定 waiting 收尾，skill 與 lib/stages.js 都沒有對應規則）。

修法（判決 docs/90-agent/judgements/2026-11-17-six-fixes-design.md，第 2 項 a）：
- 不加新的規則文字，因為 lib/stages.js:822 的 controlled block 離 2400 字上限只剩幾十字。收到 interim 通知時，主控照 AWAIT_RULE（lib/stages.js:824）跑 await，會拿到 scripts/await.js:289 的 `already awaiting <id>`。名單就加在這一行：列出誰還在外面，以及各自最後一次寫入是幾秒前。
- 資料現成：registry.inflights、lib/children.js 的 outstanding()、agentFiles 的修改時間。await 目前只看一個 mark，名單要繞全部的 mark。
- 和「叫醒的 agent｜第二份報告丟失」「舊 await｜已交報告仍喊逾時」合成一個任務，三項共用同一個判斷（某 agent 相對於 mark 的狀態）。要等 B 的 576fac653 進 main。

完成條件：`already awaiting` 那一行列出仍在外面的 agent 和各自最後一次寫入的秒數，並寫明 interim 通知不是報告；有測試鎖住這個輸出。

## 完成紀錄

already awaiting 現在會列出還在外面的 agent，主控不會再把等待通知當成最終報告。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 411e52853
- commit e88578685
