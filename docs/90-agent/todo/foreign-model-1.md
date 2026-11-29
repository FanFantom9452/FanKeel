---
label: foreign-model
title: 外部模型傳輸｜沒有逾時
description: 現在：唯一呼叫非 Claude 模型的是 `scripts/security-local.js`，它的 post() 直連 ollama，沒有逾時、送出前不遮金鑰、不查位址、輸出不標是哪個模型。 缺什麼：抽成 lib 底下共用的 foreign 傳輸模組，補逾時、maskText（命中就不送）、本機位址檢查與來源標記。 不補會怎樣：ollama 卡住時 verify 跟著卡；之後要接自架模型也沒有安全的送出路。
state: done
link: scripts/security-local.js
group: 外部模型實驗
done:
  at: 2026-11-26
  sha: b6b2fc109
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：判決 2026-11-25-other-model-experiment.md 第 6 節的第一個 edit，2026-11-25-other-cli-subscription.md 第 9 節沿用。使用者 2026-11-25 說：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」。

要做：先在 tests/security-local.test.js 加一個失敗的測試：假 http 伺服器接了連線卻不回話，security-local.js 要在逾時內非零結束。再把 post() 與取回覆那段抽到 lib 底下新開的 foreign 傳輸模組，加逾時、lib/sensitive.js 的 maskText（帶 counts，任何命中就不送、照原流程）、非本機位址要 --confirm 才收、輸出第一行標模型與主機。security.local 這把鍵照舊有效，不改名。

不做的事：不安裝 model-relay，不寫 user-level settings.json，不設全域 ANTHROPIC_BASE_URL 或 TLS 代理；不做「另一個 Claude 帳號」那一段；不接 agy；Codex 先不接；外部模型的結果不能關 gate、不能寫進工作樹。

完成條件：新測試先紅後綠，security-local.js 改走新的 foreign 傳輸模組，node --test 全綠。

判決逐行出處（todo.js 要求的否定句）：2026-11-25-other-model-experiment.md:25、2026-11-25-other-model-experiment.md:35、2026-11-25-other-model-experiment.md:41、2026-11-25-other-model-experiment.md:45、2026-11-25-other-model-experiment.md:61、2026-11-25-other-model-experiment.md:70、2026-11-25-other-model-experiment.md:77、2026-11-25-other-model-experiment.md:78、2026-11-25-other-model-experiment.md:80、2026-11-25-other-model-experiment.md:85、2026-11-25-other-model-experiment.md:89、2026-11-25-other-model-experiment.md:90、2026-11-25-other-model-experiment.md:94、2026-11-25-other-model-experiment.md:115、2026-11-25-other-model-experiment.md:132、2026-11-25-other-model-experiment.md:133、2026-11-25-other-model-experiment.md:139、2026-11-25-other-model-experiment.md:141、2026-11-25-other-model-experiment.md:146、2026-11-25-other-model-experiment.md:159、2026-11-25-other-model-experiment.md:164、2026-11-25-other-model-experiment.md:165、2026-11-25-other-model-experiment.md:166、2026-11-25-other-model-experiment.md:175、2026-11-25-other-model-experiment.md:189、2026-11-25-other-model-experiment.md:209、2026-11-25-other-model-experiment.md:210、2026-11-25-other-model-experiment.md:215、2026-11-25-other-model-experiment.md:223、2026-11-25-other-cli-subscription.md:25、2026-11-25-other-cli-subscription.md:42、2026-11-25-other-cli-subscription.md:67、2026-11-25-other-cli-subscription.md:83、2026-11-25-other-cli-subscription.md:87、2026-11-25-other-cli-subscription.md:89、2026-11-25-other-cli-subscription.md:96、2026-11-25-other-cli-subscription.md:112、2026-11-25-other-cli-subscription.md:121、2026-11-25-other-cli-subscription.md:122、2026-11-25-other-cli-subscription.md:153、2026-11-25-other-cli-subscription.md:156、2026-11-25-other-cli-subscription.md:159、2026-11-25-other-cli-subscription.md:165、2026-11-25-other-cli-subscription.md:166、2026-11-25-other-cli-subscription.md:177、2026-11-25-other-cli-subscription.md:182、2026-11-25-other-cli-subscription.md:189、2026-11-25-other-cli-subscription.md:202、2026-11-25-other-cli-subscription.md:204、2026-11-25-other-cli-subscription.md:209、2026-11-25-other-cli-subscription.md:213、2026-11-25-other-cli-subscription.md:217、2026-11-25-other-cli-subscription.md:236、2026-11-25-other-cli-subscription.md:239、2026-11-25-other-cli-subscription.md:243、2026-11-25-other-cli-subscription.md:249、2026-11-25-other-cli-subscription.md:260、2026-11-25-other-cli-subscription.md:286。

2026-11-25 判決：[2026-11-25-other-model-experiment](../judgements/2026-11-25-other-model-experiment.md)、[2026-11-25-other-cli-subscription](../judgements/2026-11-25-other-cli-subscription.md) 使用者原話（2026-11-25）：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」

2026-11-25 冷讀補充（2026-11-25）： - 逾時、非 200、格式不對三種都要非零結束、照原流程走，不只逾時（other-model-experiment.md:168）。標題原為「沒有逾時也不遮金鑰」，因 28 欄上限縮短。 - 區網另一台是明文 http、離開這台電腦；別家公司要在 --confirm 時講明會送到第三方（other-model-experiment.md:165）。交給確認者的 brief 要寫明「外部模型的候選」（:166）。手機遙控與主帳號不受影響，因為直連 HTTP 不經過 Claude Code（:164）。 - 逾時殺子行程時，經 cmd.exe 的要用 taskkill /T /F 殺整棵樹（other-cli-subscription.md:191）；這一條等接命令列工具時才用得到。 - 不在這一張的：foreign.mode 開關是 foreign-model-2，帳本只算次數歸 foreign-model-2 的護欄，spawnClaudeAsync 抽成通用函式歸 foreign-model-4。判決 pick 原本選先接 Codex，使用者 2026-11-25 改成觀望，見 foreign-model-4。

2026-11-25 冷讀第二輪補充：來源標記寫模型、廠商與走哪條路（other-cli-subscription.md:194），不只模型與主機。區網另一台雖然離開這台電腦、走明文 http，仍在自己的機器上（other-model-experiment.md:165）。這張是 ready 而不是 watch，因為使用者說的 WATCH 指 Gemini 與 Codex，開源自架的部分「可以做做看」。

## 驗收證據

2026-11-30 實跑輸出（foreign-model-1.txt，114 行，末 40 行）：

```text
ok 11 - foreign.send: a prompt carrying a key shape or a listed word sends nothing
  ---
  duration_ms: 6.7492
  type: 'test'
  ...
# Subtest: foreign.send: a host that is not this machine is refused without confirm, and asked with it
ok 12 - foreign.send: a host that is not this machine is refused without confirm, and asked with it
  ---
  duration_ms: 2.2252
  type: 'test'
  ...
# warning: in the working copy of 'a.js', LF will be replaced by CRLF the next time Git touches it
# warning: in the working copy of 'a.js', LF will be replaced by CRLF the next time Git touches it
# Subtest: security-local: a diff carrying a key shape exits non-zero, sends nothing and writes nothing @slow
ok 13 - security-local: a diff carrying a key shape exits non-zero, sends nothing and writes nothing @slow
  ---
  duration_ms: 602.9539
  type: 'test'
  ...
# Subtest: security-local: a lan url without --confirm is refused before any connection @slow
ok 14 - security-local: a lan url without --confirm is refused before any connection @slow
  ---
  duration_ms: 501.3768
  type: 'test'
  ...
# Subtest: foreign.send: a ledger row that cannot be written says so on stderr
ok 15 - foreign.send: a ledger row that cannot be written says so on stderr
  ---
  duration_ms: 1.7372
  type: 'test'
  ...
1..15
# tests 15
# suites 0
# pass 15
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 4056.8717
```

## 完成紀錄

外部模型改走新的 foreign 傳輸模組，有逾時，送出前會遮蔽並確認；security-local 也改用它，測試全綠。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit 3b077f0fd
- commit b6b2fc109
