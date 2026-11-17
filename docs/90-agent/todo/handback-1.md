---
label: handback
title: 叫醒的 agent｜第二份報告丟失
description: 現在：agent 交過報告後再被 SendMessage 叫醒，第二份報告送不回主控 缺什麼：主控不叫醒已交報告的 agent，或改派新的 不補會怎樣：成果只在磁碟上，主控不知道
state: done
done:
  at: 2026-11-18
  sha: 33cc19d44
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

判決：docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md（A 兩個 mockup a5aa0240f8a95a5b2、af0afa56a25b100bf；g12 brain a93390c247a0ef130 在 04:32:37Z 的回覆也送不回）。

修法（判決 docs/90-agent/judgements/2026-11-17-six-fixes-design.md，第 4 項 b）：
- **不能全擋。** 判官和 brain 的 `Workflow returned:`（skills/fankeel-ask/SKILL.md:90、skills/fankeel-build/SKILL.md:333）、gate 答案（lib/stages.js:875）、commit relay（lib/stages.js:789），送去的目標都已經交過報告。第二輪判官本身就是被叫醒後才交回答案的。
- 改法：在 .claude-plugin/plugin.json:204 現有的 SendMessage matcher 下（目前跑 hooks/relay-cap.js）加一項檢查。目標 transcript 已有 handback（重用 lib/handoff.js:1057 的 handedBack），而且型別不是 brain 也不是 judge，才擋下。擋下的訊息請主控改派新 agent，並附上舊 agent 的 transcript 和產出路徑。解析不出目標（`to` 是名字不是 id）就放行。型別從 lib/children.js 的 spawn 紀錄查。
- 和「等待通知｜主控誤當最終報告」「舊 await｜已交報告仍喊逾時」合成一個任務。

完成條件：PreToolUse hook 擋下對「已交報告、而且不是 brain 或 judge」的 agent 的 SendMessage，並提示改派新 agent；對 brain 和 judge 的四條既有流程照常放行；有測試鎖住擋與放兩種情況。

## 完成紀錄

已交報告的一般 agent 被 SendMessage 時，wake-gate 鉤子會擋下，第二份報告不再丟失。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 33cc19d44
