---
judged: 2026-11-18T01:30:23.413Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 13655c3e-95e9-473d-9e2b-b7253112a871
stage: ask
human: no
sources: aiposthub.com/pydantic-ai-type-safe-python-agent-framework-guide/@2026-11-18
---

# Brief 103 — Most recent session trouble is AskUserQuestion refusals; if it is only casing, why not a script that capi…

## Question

sources: https://www.aiposthub.com/pydantic-ai-type-safe-python-agent-framework-guide/@2026-11-18

# Brief 103 — Most recent session trouble is AskUserQuestion refusals; if it is only casing, why not a script that capitalises the fixed words in the JSON?

## The question

The user typed (verbatim):

> https://www.aiposthub.com/pydantic-ai-type-safe-python-agent-framework-guide/ 有人提出這個 但是請你去分析近期 200 個 SESSION 大部分有問題應該都是 ASK 被退回 你可以如果只是大小寫問題 為甚麼不跑個腳本 快速替換 JSON 格式的某些特定單字 字首大寫就好呢?

Three claims to test, in order:

1. **Premise A** — across the most recent ~200 sessions (this machine, every project fankeel runs in: `C:/Users/user/.claude/projects/*/`, including F:/ymlab/fankeel, F:/ymlab/SBIR/ProjectWorkspace (Trovara) and the others), the main source of trouble is an `AskUserQuestion` (a gate) being refused by a fankeel hook. Count it: refusals per session, refusals vs all other hook intercepts, how many rounds/tokens/minutes they cost.
2. **Premise B** — those refusals are mostly casing (e.g. `Go to build` vs `Go to Build`, `Stay in design` vs `Stay in Design`, stage words in the stem). Break refusals down by rule/cause, since 2026-11-13 (when the gate-first-try fix landed) separately from before.
3. **The proposal** — a script (or the hook itself) that rewrites the mechanically derivable words to their required capitalisation before checking, instead of refusing; and whether the linked article's approach (Pydantic AI: typed output models, validation with automatic retry / coercion) is a better shape for fankeel's gates.

Answer why it is not already done, if it is not; and what to do now.

## Options to pick between

1. **Normalise, don't refuse.** Extend the hook's existing `updatedInput` substitution (`hooks/gate.js` around :22, :367, :459-464) and/or `hooks/gate-write.js` / `scripts/gate-check.js` so every mechanically derivable difference — label casing, stage words, header, stem prefix, `(Recommended)` placement — is rewritten silently (logged as `pass`/fixed in intercepts), and refuse only what needs the model's judgement.
2. **Typed spec, script assembles** (the Pydantic-AI shape): the agent supplies only the free parts (topic, option descriptions, extra options, `next`) as a validated object; a script builds the whole `json gate` block and the `AskUserQuestion` input from `lib/stages.js`. Validation failures come back as one structured error list (Pydantic-style retry feedback).
3. **The data says casing is not the problem** — name the actual top refusal category in the last ~200 sessions and the smallest fix for it.
4. **Leave it** — the existing fixes already removed the casing class; the user's impression is from older sessions or other projects.

More than one may combine; the pick must still be one line.

This is open-ended: swap the nouns for verbs (what does the gate *do* — assemble, validate, correct, ask), then add one or two candidates borrowed from another field, naming the practice (e.g. form validation's "normalise input, reject only ambiguity", compilers' auto-fix / `--fix` lint passes, Postel's law, schema coercion). Converge to a single `pick:`.

## Background

Two earlier judgements on this exact issue — read both before anything else:

- `docs/90-agent/judgements/2026-11-05-gate-json-by-script.md` — pick 3 (leave the writer; report all gate-19 problems at once; widen gate-write matcher to `Write|Edit`). Measured: label/stem/header slips were 11 of 84 hook refusals (~13%); 69 were option descriptions (bare TODO ids, >160 columns).
- `docs/90-agent/judgements/2026-11-13-gate-first-try.md` — pick 3+5: "json gate in the report is the only original, program sends it, model never retypes"; hook prints the plain lines itself; hook fixes casing and controller copy drift via `updatedInput`; refuse all problems in one message. Success criterion: 30 consecutive stage gates first-pass ≥24 (was 16/100 from 11-10); `plain-unprinted` and `not-word-for-word` refusals 0; measured with `sessions.js --intercepts`. Measured then: 313 gates / 14 days, 189 first-try; 36% controller copy drift, 31% plain lines not seen, gate-19 format 10%.

Check whether that 11-13 pick actually landed and whether its success criterion is met now: `git log` in F:/ymlab/fankeel-dist since 2026-11-13; `hooks/gate.js` already mentions substituting through `updatedInput` (:22, :367, :459, :464) while `lib/handoff.js:306` says "hook `updatedInput` substitution that this file no longer performs" — reconcile those.

`why.js AskUserQuestion gate-check rejected` returned only:

```
2026-11-17  紀錄  docs/90-agent/records/2026-11.md:516  (survey report carried `unknown:` through six rewrites and six survey gates (turns 3–13) … facet: 鬼打牆
2026-10-31  紀錄  docs/90-agent/records/2026-10.md:620  - 任務進行中，下一步框不能再拿來問決定，決定一律走 AskUserQuestion，監控站看得到
```

`seen.js find` for the article: `not seen`. Fetch the article once (one reader); it is a framework guide — extract only what bears on gate validation (output_type models, validators, ModelRetry / retries, coercion), not a summary of Pydantic AI.

Note: the 11-18 record at docs/90-agent/records/2026-11.md:516 is a gate *loop* (six gates on the same question) — not a refusal; count that kind separately if it shows up.

## Paths to read

Code (plugin source = F:/ymlab/fankeel-dist; this repo F:/ymlab/fankeel is the project working on it):

- `F:/ymlab/fankeel-dist/hooks/gate.js` (whole), `hooks/gate-write.js`, `hooks/hooks.json`, `.claude-plugin/plugin.json` (matchers)
- `F:/ymlab/fankeel-dist/lib/handoff.js` (readGate, formatProblem, ~:280-360), `lib/stages.js`, `lib/stagegate.js`, `lib/gates.js`, `lib/hook.js`, `lib/intercepts.js`, `lib/askhuman.js`
- `F:/ymlab/fankeel-dist/scripts/gate-check.js`, `scripts/sessions.js` (`--intercepts`, needs `--project <slug>`), `scripts/judge.js` (the `questions:` verbatim gate — the other kind of "ASK refused")
- tests: `F:/ymlab/fankeel-dist/tests/*gate*.test.js`

Data:

- `F:/ymlab/fankeel/.fankeel/build/intercepts/*.jsonl` and the same dir in every other project that has one (`F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/intercepts/` etc.) — rows carry decision and rule
- `C:/Users/user/.claude/projects/*/*.jsonl` (+ `*/subagents/`) — the ~200 most recent sessions by mtime; count `AskUserQuestion` tool_use followed by a hook refusal tool_result, and classify the refusal text. Note memory: a terminal inheriting `CLAUDE_CODE_CHILD_SESSION` leaves no transcript, so some sessions may be missing.

## What counts as an answer

- Premise A and B each answered with counts from the data (not estimates), the window stated (dates, session count, projects), and before/after 2026-11-13 split.
- Whether casing refusals still happen after the 11-13 fix; if yes, the exact code path that still refuses instead of rewriting (path:line).
- If the pick is to build something: the files to change, what is rewritten vs still refused, and a success criterion that can fail, measurable with `sessions.js --intercepts` or a named scan.
- One paragraph on the Pydantic AI article: which practice is worth borrowing, which is not, and why.

## Answer shape

The seven fields the judge agent defines, `ask human:` last, then `## 白話` (≤600 chars, 繁體中文, for the user), then `## Summary` in 繁體中文.

## Answer

pick: 選項 3＋4——不寫大小寫腳本：hook 從 0.218.0（2026-11-13 15:05）起已靜默改好標頭與第一個選項的大小寫，之後大小寫退件 0 件；現在只補一件事，讓攔截紀錄寫下被退與被改的欄位，使 sessions.js --intercepts 能按欄位統計。
why: 最近 200 個 session 共 1802 次提問、被 hook 退 235 次；只差大小寫的 7 次（3%），全是第一個選項小寫，最後一次在 11-13 08:50，修正上線前 6 小時。
  退件最多的是「白話四行沒先印」91 次與「沒逐字照抄」64 次；這兩類加上大小寫都由 0.218.0（594221fd8）處理，11-14 起三類皆 0。
  使用者提的做法已經存在：fixGate（F:/ymlab/fankeel-dist/lib/handoff.js:422）改好標頭與第一個選項，hook 經 updatedInput 送出（hooks/gate.js:464），上線後靜默改過 9 次。
  11-14 起 156 次提問退 18 次，每天一次過 82–96%；剩下的是說明超過 100 字、報告沒先寫、白話行格式，都是內容。站代理預檢在修正後失敗 47 次，32 次是說明欄，只差大小寫 0 次。
  攔截紀錄不記哪一欄被退或被改（hooks/gate.js:706 只留布林），所以這題得翻逐字稿才答得出來。
would flip if: 欄位紀錄上線後 30 個關卡內出現 ≥1 件只差大小寫的退件（第二個選項、題目開頭的站名、站代理寫的 gate 檔）→ 改選 1，只把 fixGate 延伸到那一欄。
  說明超過 100 字的退件升到每 30 關超過 6 件 → 檢討 100 字上限本身，不加預檢；使用者要固定字一律不由 model 打、不看件數 → 選 2。
unread: nothing（brief 點名的路徑都有讀者讀過；hooks/hooks.json 不是 hook 表，表在 .claude-plugin/plugin.json）
delegated: C:/Users/user/.claude/projects/*/*.jsonl 最新 200 個與其 subagents/ — opus（tx-ask-refusals）、sonnet（tx-all-hook-refusals、tx-ask-cost、tx-judge-ask-human）
  F:/ymlab/fankeel/.fankeel/build/intercepts/*.jsonl、F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/intercepts/*.jsonl — opus（intercepts-by-rule）、sonnet（criterion-first-pass）
  F:/ymlab/fankeel-dist/hooks/gate.js — opus
  F:/ymlab/fankeel-dist/hooks/gate-write.js、hooks/hooks.json、.claude-plugin/plugin.json — sonnet
  F:/ymlab/fankeel-dist/lib/handoff.js、lib/stages.js、lib/stagegate.js、lib/gates.js — sonnet
  F:/ymlab/fankeel-dist/lib/hook.js、lib/intercepts.js、lib/askhuman.js — sonnet
  F:/ymlab/fankeel-dist/scripts/gate-check.js、scripts/sessions.js、scripts/judge.js — sonnet
  F:/ymlab/fankeel-dist/tests/*gate*.test.js — sonnet
  F:/ymlab/fankeel-dist 的 git log 與 C:/Users/user/.claude/plugins — sonnet
  F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-05-gate-json-by-script.md、2026-11-13-gate-first-try.md、records/2026-11.md:516、records/2026-10.md:620 — sonnet
  文章與兩頁官方文件 — fankeel-researcher sonnet，寫在 F:/ymlab/fankeel/.fankeel/build/research/2026-11-18-pydantic-ai-structured-output.md
  F:/ymlab/fankeel-dist 的 skills/、agents/、lib/render.js（標籤大小寫的來源）— sonnet
checklist: 1 逐字稿的提問退件與原因 — answered
  2 所有 hook 退件的排名 — answered
  3 退件的成本與關卡重問 — answered（讀者留一處未對齊：原始 281 筆、計入 248 筆）
  4 攔截紀錄按規則 — answered（紀錄本身分不出大小寫，改由逐字稿判定）
  5 11-13 成功標準 — answered（fankeel 25/30 達標，Trovara 20/30 未達）
  6 gate.js 逐項改寫或退件 — answered
  7 寫入時的 hook 與 matcher — answered
  8 必要文字定義處與 handoff.js:306 對齊 — answered
  9 改寫怎麼送、怎麼記；ask human 檢查 — answered（程式裡沒有 A–H 字母代碼）
  10 三支腳本 — answered
  11 測試釘住的行為 — answered
  12 11-13 的決定是否上線 — answered
  13 兩份舊判斷 — answered
  14 文章 — answered（Literal 是否分大小寫、如何自選正規化，官方頁沒有明寫）
  15 judge.js record 的退件 — answered（0 件）
  16 小寫從哪來 — answered
  cold read: 不適用（ask human: nothing）
ask human: nothing

## 白話
不用再寫大小寫的腳本：這件事 11 月 13 日下午已經做進檢查程式（hook），之後沒有再因為大小寫被退過。
就像櫃檯收表格：名字寫成小寫，櫃檯自己改掉照收；但說明欄寫太長，櫃檯沒辦法替你重寫，只能退回。
最近 200 個 session 的問題被退 235 次，只差大小寫的 7 次（3%），最後一次在修正上線前 6 小時。最多的是「白話說明沒先印出來」91 次，同一天改成程式自己印，之後是 0。
你的印象來自 11 月 10 到 13 日：四天退了 117 次，一次就過的只有三到六成。14 日起每天退 2 到 6 次，一次過的八成以上。
現在剩下的退件多半是選項說明超過 100 字，那是內容，程式改不了。
建議只補一件小事：讓紀錄寫下「被退的是哪一欄」，以後一行指令就能回答這題。

## Summary

### 範圍
- 逐字稿：`C:/Users/user/.claude/projects/*/*.jsonl` 依修改時間最新的 200 個，修改時間 2026-11-05 03:11 到 11-18 09:16（UTC+8）。fankeel 108、Trovara（SBIR/ProjectWorkspace）30、Temp 測試沙盒約 51、worktree 5、其他約 6。長 session 帶著 11-01 以前的 1266 次提問。
- 攔截紀錄：只有 fankeel（2062 列）與 Trovara（469 列）兩個專案有，涵蓋 11-12 到 11-18。
- 繼承 `CLAUDE_CODE_CHILD_SESSION` 的終端機不留逐字稿，這部分算不到。

### 前提 A：最近的麻煩主要是提問被退嗎——只在 11-10 到 11-13 成立
兩位讀者各自寫腳本，數字相同：1802 次提問、235 次被 hook 退、66 個 session 至少被退一次、單一 session 最多 20 次。

| 日期 | 提問 | 被退 | 一次就過 |
|---|---|---|---|
| 11-10 | 92 | 32 | 35/60（58%） |
| 11-11 | 96 | 42 | 21/57（37%） |
| 11-12 | 46 | 12 | 23/34（68%） |
| 11-13 | 67 | 31 | 10/36（28%） |
| 11-14 | 34 | 5 | 24/29（83%） |
| 11-15 | 46 | 2 | 44/46（96%） |
| 11-17 | 36 | 5 | 28/34（82%） |
| 11-18 | 40 | 6 | 28/34（82%） |

- 和其他 hook 攔截比：逐字稿裡 hook 退件共 1605 次，提問佔 235 次（14.6%）。只看主 session 是 235/524（44.8%），和 Bash 的 241 次並列最多。
- 全體最多的是子代理被唯讀守衛擋下寫檔，812 次；主 session 在 11-13 之後最多的單一原因是 Bash 的「already awaiting」69 次，比修正後所有提問退件還多。
- 攔截紀錄的 deny＋block＋ask：11-13 前 gate 28 對其他 210；11-13 到 11-15 是 87 對 703；11-16 到 11-18 是 33 對 701。
- 成本：204 段退件，每段中位數 1 次被退、2 到 3 次 model 回應、11 到 16 秒、2.0 到 2.7 千輸出 token。合計約 49 萬輸出 token（佔全體 4.1%）、時間佔 0.8%。11-16 到 11-18 是 12 段、41,020 輸出 token（佔該期 8.5%）。
- 關卡重問（同一題被接受 3 次以上，不算退件）另計：7 個 session、8 題，最多 9 次，在 `F--ymlab-SBIR-ProjectWorkspace/0d828dae-7323-433b-b26e-145f3d64b32e.jsonl:463`。
- `judge.js record` 那一種退件：93 次呼叫，ask human 區塊被退 0 次。

### 前提 B：多半是大小寫嗎——不是
235 次退件按原因（一則訊息含兩類的各算一次）：

| 原因 | 全部 | 11-14 起 |
|---|---|---|
| 白話四行沒先印出來 | 91 | 0 |
| 沒逐字照報告的 gate 抄 | 64（61 次在 11-01 前） | 0 |
| 其他（away 暫擋、第二個選項不是 Stay/Back、白話行格式等） | 30 | 7 |
| 選項說明格式（超長、裸 TODO 編號） | 28 | 8 |
| 沒有報告或 gate 區塊 | 16 | 5 |
| 只差大小寫 | 7 | 0 |

- 7 次大小寫全是第一個選項小寫（`Go to plan` 這種），日期 11-06、11-08、11-10 兩次、11-11 兩次、11-13 一次。
- 最後一次我開檔核對：`C:/Users/user/.claude/projects/F--ymlab-SBIR-ProjectWorkspace/54c9a49d-7ad5-4487-aaa0-25a428b247c2.jsonl:279` 送出 `Go to plan (Recommended)`，`:280` 回 `must read "Go to Plan"`，時間 2026-11-13T00:50:53Z，即當地 08:50。修正在 15:04 併入。
- 修正後（攔截紀錄 11-16 到 11-18）的 gate 退件：gate19-format 10、no-report 9、plain-shape 7、away-unanswered 4、handover-deletes 2、other 1。
- 我另外掃了站代理自己跑的 `gate-check.js` 預檢（同一批 200 個 session 加子代理，共 5906 個檔）：修正前 1062 次失敗 354 次，修正後 134 次失敗 47 次。修正後失敗點名的欄位是說明 32、白話行 20、標籤 5、題目 3、標頭 1、next 1。只差大小寫的 0 次（比對第一個選項、標頭、第二個選項；題目開頭的站名訊息不帶原文，比不出來）。
- 這和 11-05 那份判斷一致：`docs/90-agent/judgements/2026-11-05-gate-json-by-script.md:56` 寫 84 次裡 69 次是說明欄。三次量測都指向內容，不是大小寫。

### 提案本身：已經做了，做在哪、沒做到哪
- 上線：`594221fd8`「chore: 0.218.0 - gate first-try」2026-11-13 15:05:17 +0800。其中 `d6ece8066`（10:35）加 fixGate，`fe73b3e48`（10:51）讓 hook 自己把白話四行放進問題卡。現在裝的是 0.239.0。
- 靜默改寫的：
  - 標頭改成正確寫法，`lib/handoff.js:431-434`。
  - 第一個選項 `Go to <Next>` 或 `Back to <較早的站>` 的大小寫，`lib/handoff.js:440-446`。
  - 站代理寫好 gate 的站，controller 抄走樣時整組換回檔案原文，`hooks/gate.js:464`。
- 紀錄方式是 `pass` 加 `fixed:true`（`lib/intercepts.js:158`、`hooks/gate.js:470`），兩個專案共 9 列。model 不會被告知改了什麼。
- 仍然退件、但程式其實改得了的：
  - 第二個選項大小寫：`lib/handoff.js:370` 的正則分大小寫，經 `hooks/gate.js:726` 以 gate19-format 退。
  - 題目開頭的站名大小寫：`lib/handoff.js:373-377` 退；fixGate 在 `lib/handoff.js:428` 讀不出站名就直接返回，什麼都不改。
  - 站代理寫進報告的 gate：fixGate 只在 `own && staged` 時跑（`hooks/gate.js:703`），這條路走 `hooks/gate.js:757-759` 退件；`hooks/gate-write.js:83-90` 只在寫入後提醒，不擋也不改。
- 為什麼沒把這三處也做掉：資料裡它們一次都沒因大小寫出事。7 次全在第一個選項，那一處已經補上。測試還刻意釘住全大寫要退（`tests/gate-format.test.js` 約 :159，讀者引用，我沒開）。
- `lib/handoff.js:305-308` 的註解和 gate.js 對得上：那段是 2026-09-24 的 `66641c65b` 拿掉舊的標籤寬度上限時留的；替換在 0.218.0 回到 `hooks/gate.js`。註解裡「nothing here substitutes」現在是舊話，因為同檔的 fixGate 會產生改好的副本，值得順手改一行。
- 小寫從哪來：指示文字全用首字大寫，沒有小寫範本；但 `lib/render.js:729` 把小寫的站名和 `Go to Plan` 放在同一句，可能是來源。

### 現在做什麼
只補紀錄，不動「改寫或退件」的界線。
- 要改的檔：
  - `hooks/gate.js`：`:706` 留下 fixGate 回傳的欄位名而不是布林，`:470` 帶進 pass 列；`:726`、`:738`、`:759` 的退件把點名的欄位帶進 deny 列。
  - `lib/hook.js` 與 `lib/intercepts.js`（`:146-158`）：列多一個欄位清單。
  - `scripts/sessions.js`（`:181-195`）：gate 規則底下按欄位列件數，並列出改寫了幾次、改的是哪一欄。
  - 測試：`tests/gate-mend.test.js:84` 與 intercepts、sessions 的測試。讀者列的「必須仍退件」測試都不用翻。
- 會失敗的成功標準：
  1. 上線日起，`node scripts/sessions.js --intercepts --root <專案> --since <上線日>` 對每一筆 gate19-format 退件與每一筆 fixed 放行都印得出欄位；沒有欄位的列為 0。
  2. 之後每個專案 30 個關卡內，欄位是標頭、標籤或題目且只差大小寫的退件為 0；出現 1 件就把 fixGate 延伸到那一欄。
  3. 沿用 11-13 的標準。現況：fankeel 最新 30 個關卡 25 個一次過，達標；Trovara 20/30，未達。我自己跑 `--since 2026-11-14`：fankeel 125/150（83%），Trovara 48/63（76%）。plain-unprinted 與 not-word-for-word 兩專案 11-14 起都是 0。
- 11-13 判斷寫的翻案條件「兩類歸零後仍低於 80% 就改推預檢」（`2026-11-13-gate-first-try.md:79-80`）對 Trovara 算成立，但我不建議加預檢：退件本身已經一次列出所有問題，中位數 16 秒；每個關卡多跑一次指令，只為了省掉約兩成關卡的一輪，不划算。Trovara 與 fankeel 的差距樣本太小，退件原因也相同。

### 文章
https://www.aiposthub.com/pydantic-ai-type-safe-python-agent-framework-guide/
- 這篇是二手教學，沒提 ModelRetry、轉換規則與重試預設值，對重試還自相矛盾；事實以官方文件為準。
- 值得借的：外框歸程式、model 只填欄位值（官方：輸出型別當成工具的參數結構交給 model）。fankeel 在站代理寫 gate 的站已經這樣做，fixGate 是同一個方向。
- 值得借的：重試是有預算的修補管道，預設 1 次，並回一則具體錯誤。fankeel 的「一次列出所有問題」就是這個，實測每段中位數也是退 1 次。
- 不值得借的：把「驗證失敗就重試」當解法。一次重試是整輪 model 回應，正是現在量到的退件成本。
- 不值得借的：改成型別規格加腳本組裝（選項 2）。剩下的退件在自由文字，長度上限放進結構一樣會退。11-05 與 11-13 兩份判斷都因為這點沒選它。
- Pydantic 寬鬆模式只轉型別（字串 123 轉整數），官方頁沒有任何改字串大小寫的規則，Literal 寫的是「必須等於」。所以照文章做也修不了大小寫，fankeel 現在比它寬。
- 沒答到的：Literal 是否分大小寫沒有明文；怎麼自選正規化，開的兩頁沒寫。

### 動詞與借來的做法
gate 做四件事：組裝、驗證、修正、提問。
- 檢查工具的自動修正（`--fix`：機械的自己改，其餘才報）與表單驗證的「先正規化、只退有歧義的」：就是選項 1，已做到實際出過事的那一欄。
- 編譯器一次報完所有錯：已做（gate-23、gate-batch）。
- 結構優先、程式生成外框：選項 2，對剩下的內容類退件沒有幫助。
- 先量再修：這次的建議。紀錄裡少了欄位，所以每次都得翻逐字稿。

### 抽查
每位讀者各開一處，都對得上，除了以下幾點：
- intercepts-by-rule 把最後一次大小寫退件寫成當地 00:50，那是 UTC；當地是 08:50，「在修正前」的結論不變。
- criterion-first-pass 引的 `2026-11-13-gate-first-try.md:73` 是 pick 那一長行，我只看了前 420 字，沒看到成功標準原句；`:79-80` 的翻案條件有確認。
- tx-all-hook-refusals 說 gate-check 失敗 243 次，我的掃描是 401 次（354＋47），兩邊的判定標記不同。
- handoff-stages 的行號是約略的，註解實際在 `:305-308`。
- brief 與代理檔提到的 A–H 字母代碼，在 `lib/askhuman.js` 與 `scripts/judge.js` 裡不存在。

### 沒查到的
- `guard.js`、`lib/plain.js`、`lib/cjk.js` 沒人讀，所以唯讀守衛 812 次與「already awaiting」的最小修法沒有結論，值得另開一題。
- 64 次「沒逐字」是對今天的報告檔比的，當時的檔可能不同。
- 攔截紀錄有 87 筆退件在逐字稿找不到對應文字。
- 0.218.0 何時實際裝到各 session 沒查到，快取只剩 0.234.0 以後。

### 我留下的檔案
- 這台 Windows 的指令超過約 8 千字元會被截斷，fan-out 項目改成六個小檔再組起來：`F:/ymlab/fankeel/.fankeel/build/task-20261118T010333/scratch/judge103-items-1.jsonl` 到 `-6.jsonl`。
- 預檢掃描腳本：`F:/ymlab/fankeel/.fankeel/build/task-20261118T010333/scratch/judge103-gc.js`。
- `F:/ymlab/fankeel/.fankeel/build/task-20261118T010333/context.md` 加了三筆事實。
- 其餘沒有改任何檔。
