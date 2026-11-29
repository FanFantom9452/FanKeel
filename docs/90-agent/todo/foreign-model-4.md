---
label: foreign-model
title: 別家訂閱工具｜Codex 觀望
description: 現在：判決選了先接 OpenAI 的 Codex CLI（`codex exec -`、唯讀沙箱、空暫存資料夾），這台沒裝。 缺什麼：使用者說 Codex 風評現在不好，先不接，留著觀望。 不補會怎樣：ChatGPT 方案的額度用不到 fankeel；不影響其他工作。
state: watch
link: scripts/eval.js
group: 外部模型實驗
timing: if: OpenAI 的條款明寫個人方案可以用腳本跑 codex exec，或 Codex 的停權報告平息
stamp: 2026-11-25
accept: 8e6be60de28fc863ecf1775e0ae00ef488cf03565cda2c615508614484af8c51
---

來源：判決 2026-11-25-other-cli-subscription.md 的 pick（第二條傳輸、只接 Codex），2026-11-25-agy-ban-evidence.md 第 7 節的 Codex 對照：2026 年 6 月約 17 則 ChatGPT 帳號在用 Codex 期間被停，部分 OpenAI 回覆是誤停；OpenAI 文件建議自動化改用 API 金鑰。使用者 2026-11-25 說：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」。（判決路徑：docs/90-agent/judgements/2026-11-25-other-cli-subscription.md docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

要重看的時機：OpenAI 的使用條款明寫個人方案可以用腳本跑 codex exec，或社群的停權報告平息。屆時照 115 第 3、4 節的設計做：spawnClaudeAsync（scripts/eval.js）的本體抽成吃程式名的通用函式，foreign.via 加 codex，專用 CODEX_HOME，argv 全常數、prompt 走 stdin，用了任何工具就丟掉結果，啟用時要 --confirm 並講明會送到 OpenAI。

不做的事：不安裝 model-relay，不寫 user-level settings.json，不設全域 ANTHROPIC_BASE_URL 或 TLS 代理；不做「另一個 Claude 帳號」那一段；不接 agy；Codex 先不接；外部模型的結果不能關 gate、不能寫進工作樹。

判決逐行出處（todo.js 要求的否定句）：2026-11-25-other-cli-subscription.md:25、2026-11-25-other-cli-subscription.md:42、2026-11-25-other-cli-subscription.md:67、2026-11-25-other-cli-subscription.md:83、2026-11-25-other-cli-subscription.md:87、2026-11-25-other-cli-subscription.md:89、2026-11-25-other-cli-subscription.md:96、2026-11-25-other-cli-subscription.md:112、2026-11-25-other-cli-subscription.md:121、2026-11-25-other-cli-subscription.md:122、2026-11-25-other-cli-subscription.md:153、2026-11-25-other-cli-subscription.md:156、2026-11-25-other-cli-subscription.md:159、2026-11-25-other-cli-subscription.md:165、2026-11-25-other-cli-subscription.md:166、2026-11-25-other-cli-subscription.md:177、2026-11-25-other-cli-subscription.md:182、2026-11-25-other-cli-subscription.md:189、2026-11-25-other-cli-subscription.md:202、2026-11-25-other-cli-subscription.md:204、2026-11-25-other-cli-subscription.md:209、2026-11-25-other-cli-subscription.md:213、2026-11-25-other-cli-subscription.md:217、2026-11-25-other-cli-subscription.md:236、2026-11-25-other-cli-subscription.md:239、2026-11-25-other-cli-subscription.md:243、2026-11-25-other-cli-subscription.md:249、2026-11-25-other-cli-subscription.md:260、2026-11-25-other-cli-subscription.md:286、2026-11-25-agy-ban-evidence.md:42、2026-11-25-agy-ban-evidence.md:46、2026-11-25-agy-ban-evidence.md:52、2026-11-25-agy-ban-evidence.md:96、2026-11-25-agy-ban-evidence.md:100、2026-11-25-agy-ban-evidence.md:110、2026-11-25-agy-ban-evidence.md:111、2026-11-25-agy-ban-evidence.md:198、2026-11-25-agy-ban-evidence.md:204、2026-11-25-agy-ban-evidence.md:205、2026-11-25-agy-ban-evidence.md:212、2026-11-25-agy-ban-evidence.md:229、2026-11-25-agy-ban-evidence.md:262、2026-11-25-agy-ban-evidence.md:295。（判決路徑：docs/90-agent/judgements/2026-11-25-other-cli-subscription.md docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

2026-11-25 判決：[2026-11-25-other-cli-subscription](../judgements/2026-11-25-other-cli-subscription.md)、[2026-11-25-agy-ban-evidence](../judgements/2026-11-25-agy-ban-evidence.md) 使用者原話（2026-11-25）：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」（判決路徑：docs/90-agent/judgements/2026-11-25-other-cli-subscription.md docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

2026-11-25 冷讀補充（2026-11-25）： - 判決的退回條件（反方向）：OpenAI 的使用條款明文禁止用訂閱登入跑腳本，或實測 codex exec 在唯讀沙箱下會自己讀暫存資料夾以外的檔案而且關不掉，就連 Codex 也不接（other-cli-subscription.md:83）。重看時先做這個實測。 - 一次呼叫的限制：唯讀沙箱、不能上網（web_search 關、--ephemeral 不留紀錄、--skip-git-repo-check）、只給那件工作的文字（:79、:112）；env 白名單，拿掉 OPENAI_API_KEY 這類金鑰變數；逾時用 taskkill /T /F 殺整棵樹；失敗退回 Claude 流程；輸出標來源、記帳本（:189-194）。 - --confirm 要講三句：文字會送到 OpenAI；扣的是 ChatGPT 方案額度、和你自己用 Codex 共用；OpenAI 文件建議程式用 API 金鑰，個人方案能不能這樣用沒查到明文（:196）。啟用時再補一句：2026 年 6 月有過一批誤停，停的是整個 ChatGPT 帳號（agy-ban-evidence.md:242）。 - 只交「一段文字進、短答案出」的小工作，不讓 Codex 當 reader 讀專案（other-cli-subscription.md:202-204）。 - 共用的部分已在別張：預設 off 與開關是 foreign-model-2，遮金鑰與命中不送是 foreign-model-1，題庫量測是 foreign-model-3；agy 不接見 foreign-model-5。（判決路徑：docs/90-agent/judgements/2026-11-25-other-cli-subscription.md docs/90-agent/judgements/2026-11-25-agy-ban-evidence.md ）

## 要做的
- scripts/eval.js — 重看條件成立、而且先實測過 codex exec 在唯讀沙箱下不會讀暫存資料夾以外的檔案之後，才照 115 第 3、4 節把 spawnClaudeAsync 的本體抽成吃程式名的通用函式：argv 全常數、prompt 走 stdin、專用 CODEX_HOME、env 白名單拿掉金鑰變數、逾時用 taskkill /T /F 殺整棵樹、用了任何工具就丟掉結果
- lib/profile.js — foreign.via 加 codex；啟用時要 --confirm，講明文字會送到 OpenAI、扣的是 ChatGPT 方案額度、個人方案能不能這樣用沒查到明文

## 驗收
- user: docs/90-agent/todo/foreign-model-4.md 「別家訂閱工具｜Codex 觀望」

## 不算完成
- touch: hooks/gate.js
- touch: hooks/guard.js

驗收改過：2026-11-29 改成三段驗收
