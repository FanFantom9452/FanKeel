---
label: foreign-model
title: 外部模型開關｜還沒有
description: 現在：profile 只有 `security.local` 一把本地模型鍵，沒有讓其他小工作改走自架模型的開關。 缺什麼：機器層的 foreign.mode（off、shadow、on，內建 off）、foreign.url、foreign.model、foreign.tasks，現在 via 只開 http。 不補會怎樣：自架模型沒有一鍵全關的入口，也沒有先試跑再啟用的分段。
state: done
link: lib/profile.js
group: 外部模型實驗
done:
  at: 2026-11-26
  sha: 56f24badf
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：判決 2026-11-25-other-model-experiment.md 第 3 節的鍵設計，2026-11-25-other-cli-subscription.md 第 3 節加 foreign.via。使用者 2026-11-25 說：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」。

要做：在 lib/profile.js 的 security.local 旁加 foreign.mode（values off、shadow、on，builtin off）、foreign.url（預設 null，非本機位址要 --confirm，照 station.remote）、foreign.model、foreign.tasks（只能填程式列出的工作名）、foreign.via（這一輪只有 http）。全部只讀機器層 profile。測試照 tests/profile.test.js 既有寫法。shadow 時外部模型照跑、結果只記錄比對，不採用；on 時由 Claude 逐條確認才算數。

不做的事：不安裝 model-relay，不寫 user-level settings.json，不設全域 ANTHROPIC_BASE_URL 或 TLS 代理；不做「另一個 Claude 帳號」那一段；不接 agy；Codex 先不接；外部模型的結果不能關 gate、不能寫進工作樹。

完成條件：profile set 對這五把鍵的合法值收、非法值拒，預設 off 時任何工作都不走外部模型，node --test 全綠。

判決逐行出處（todo.js 要求的否定句）：2026-11-25-other-model-experiment.md:25、2026-11-25-other-model-experiment.md:35、2026-11-25-other-model-experiment.md:41、2026-11-25-other-model-experiment.md:45、2026-11-25-other-model-experiment.md:61、2026-11-25-other-model-experiment.md:70、2026-11-25-other-model-experiment.md:77、2026-11-25-other-model-experiment.md:78、2026-11-25-other-model-experiment.md:80、2026-11-25-other-model-experiment.md:85、2026-11-25-other-model-experiment.md:89、2026-11-25-other-model-experiment.md:90、2026-11-25-other-model-experiment.md:94、2026-11-25-other-model-experiment.md:115、2026-11-25-other-model-experiment.md:132、2026-11-25-other-model-experiment.md:133、2026-11-25-other-model-experiment.md:139、2026-11-25-other-model-experiment.md:141、2026-11-25-other-model-experiment.md:146、2026-11-25-other-model-experiment.md:159、2026-11-25-other-model-experiment.md:164、2026-11-25-other-model-experiment.md:165、2026-11-25-other-model-experiment.md:166、2026-11-25-other-model-experiment.md:175、2026-11-25-other-model-experiment.md:189、2026-11-25-other-model-experiment.md:209、2026-11-25-other-model-experiment.md:210、2026-11-25-other-model-experiment.md:215、2026-11-25-other-model-experiment.md:223、2026-11-25-other-cli-subscription.md:25、2026-11-25-other-cli-subscription.md:42、2026-11-25-other-cli-subscription.md:67、2026-11-25-other-cli-subscription.md:83、2026-11-25-other-cli-subscription.md:87、2026-11-25-other-cli-subscription.md:89、2026-11-25-other-cli-subscription.md:96、2026-11-25-other-cli-subscription.md:112、2026-11-25-other-cli-subscription.md:121、2026-11-25-other-cli-subscription.md:122、2026-11-25-other-cli-subscription.md:153、2026-11-25-other-cli-subscription.md:156、2026-11-25-other-cli-subscription.md:159、2026-11-25-other-cli-subscription.md:165、2026-11-25-other-cli-subscription.md:166、2026-11-25-other-cli-subscription.md:177、2026-11-25-other-cli-subscription.md:182、2026-11-25-other-cli-subscription.md:189、2026-11-25-other-cli-subscription.md:202、2026-11-25-other-cli-subscription.md:204、2026-11-25-other-cli-subscription.md:209、2026-11-25-other-cli-subscription.md:213、2026-11-25-other-cli-subscription.md:217、2026-11-25-other-cli-subscription.md:236、2026-11-25-other-cli-subscription.md:239、2026-11-25-other-cli-subscription.md:243、2026-11-25-other-cli-subscription.md:249、2026-11-25-other-cli-subscription.md:260、2026-11-25-other-cli-subscription.md:286。

2026-11-25 判決：[2026-11-25-other-model-experiment](../judgements/2026-11-25-other-model-experiment.md)、[2026-11-25-other-cli-subscription](../judgements/2026-11-25-other-cli-subscription.md) 使用者原話（2026-11-25）：「不然留在 WATCH 因為 GEMINI 現在不允許接入 然後 CODEX 風評現在沒有很好 開源的東西我玩玩而已 可以做做看 反正 PROFILE 關閉就好」

2026-11-25 冷讀補充（2026-11-25）： - foreign.tasks 的名字要先在 bench 全對，才由改程式加進名單（other-model-experiment.md:149）；量測是 foreign-model-3。foreign.model 沿用 parseModelName（lib/profile.js:410）。security.local 不動、照舊有效（:151）。改回 off 就是一鍵全關（:176）。 - foreign.via 判決的封閉值是 http 與 codex，內建 http，設成 codex 要 --confirm（other-cli-subscription.md:177）；使用者 2026-11-25 說 Codex 先觀望，所以這一輪只開 http，codex 值延到 foreign-model-4。foreign.account 已被 other-cli-subscription.md 取消，不做。 - 候選工作：安全初篩、TODO 重複初查、規則段落成對判斷三件（other-model-experiment.md:154）；角色型只有 fankeel-reader，而且只在 bench 裡試（:155）；判官、主控、planner、implementer、fixer、writer、mover、mutator、verifier、reviewer、researcher、mockup 永不放行（:156）。 - 護欄：送出前過 maskText、命中整件不送，profile set --confirm 時講明外流（:165）；輸出第一行標模型與主機，brief 註明「外部模型的候選」（:166）；另記一份 foreign.jsonl，只算次數不算錢（:167）；逾時、非 200、格式不對都非零結束並照原流程（:168）。傳輸本身是 foreign-model-1。 - 升 on 的門檻：連續 10 次真實 verify 零漏報（:172），量法在 foreign-model-3。開關非 off 時 env 出現改道變數就提醒，歸 foreign-model-7。

2026-11-25 冷讀第二輪補充：foreign.* 只讀機器層 profile，因為 .fankeel/profile.json 進 git，端點網址不該跟著 commit（other-model-experiment.md:145）。封閉值走 lib/profile.js 的通用分支，不用新 parser（:146）。要一般化的是傳輸層不是 security.local 這把鍵，實驗活下來再併（:151）。先做 foreign-model-1 的傳輸，再做這張開關（:195）。說明頁的表由 profileTable() 產生（other-cli-subscription.md:237）。標籤用 foreign-model，因為 foreign 已被「別專案試跑」用掉（:239）。

## 驗收證據

2026-11-30 實跑輸出（foreign-model-2.txt，408 行，末 40 行）：

```text
  ...
# Subtest: ui.lang is not written to a project file or unset from one
ok 62 - ui.lang is not written to a project file or unset from one
  ---
  duration_ms: 0.3936
  type: 'test'
  ...
# Subtest: foreign.*: five keys, each takes its legal values and refuses the rest
ok 63 - foreign.*: five keys, each takes its legal values and refuses the rest
  ---
  duration_ms: 3.2138
  type: 'test'
  ...
# Subtest: foreign.* are machine-only, builtin off and http, and at off no task goes foreign
ok 64 - foreign.* are machine-only, builtin off and http, and at off no task goes foreign
  ---
  duration_ms: 4.25
  type: 'test'
  ...
# Subtest: foreign.url: this machine goes straight in; a lan or third-party host needs confirm
ok 65 - foreign.url: this machine goes straight in; a lan or third-party host needs confirm
  ---
  duration_ms: 3.5304
  type: 'test'
  ...
# Subtest: task.js profile set takes foreign.mode shadow with --default and refuses maybe @slow
ok 66 - task.js profile set takes foreign.mode shadow with --default and refuses maybe @slow
  ---
  duration_ms: 652.2312
  type: 'test'
  ...
1..66
# tests 66
# suites 0
# pass 66
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7637.7845
```

## 完成紀錄

foreign.* 五把 profile 鍵收合法值、拒非法值，預設 off；網址不是本機時 profile set 要帶 --confirm。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit 56f24badf
