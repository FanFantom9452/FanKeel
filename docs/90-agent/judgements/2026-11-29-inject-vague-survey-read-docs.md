---
judged: 2026-11-29T09:28:23.727Z
model: fable 5.2
agent: fankeel-judge
task: "第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval"
session: 728e91cb-db68-4771-a7ae-8ae037ccd3a0
stage: design
human: no
---

# survey 站「Read whatever documents this area; say if code differs.」刪、改寫或留？

## Question

survey 站「Read whatever documents this area; say if code differs.」刪、改寫或留？
related: docs/90-agent/judgements/2026-11-26-todo-skill-injection.md, docs/90-agent/judgements/2026-11-29-inject-verdicts.md, docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md, docs/90-agent/judgements/2026-11-29-inject-regression-eval.md

## Question

lib/stages.js:228，survey 站本站規則。survey 是受控站：只進 fankeel-brain 的 brief。約 55 bytes。

選項：刪／改寫（附新文字）／留。共通背景、語料、答案條件與格式在 F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md，先讀。

## Background

- 第二載體：skills/fankeel-survey/ 裡沒找到同義句（只 grep 了「documents this area」「code differs」，可能有別的寫法）；同站另有 `Map: … Read what is planned but not built.`（:226）與模板 `- path:line — what is there`。
- enforcement.md survey.3：none — prose only。
- 要從語料查（子 agent 語料為主）：survey 回報有沒有寫出「文件說 X、程式是 Y」的差異；有沒有因 survey 沒讀相關文件、後面站才發現文件與程式不符的紀錄；skill 有沒有別的段落其實在講同一件事。

## Paths to read

- F:/ymlab/fankeel/.fankeel/build/ask/vague-common.md
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-survey/SKILL.md
- F:/ymlab/fankeel/.fankeel/build/ask/corpus-subagents.tsv

## Answer

pick: 留 — lib/stages.js:228「Read whatever documents this area; say if code differs.」原樣保留，不刪、不改寫。
why: 規則在 context 的有 survey brain transcript 170–177 個（7898 個子 agent transcript 裡 206 個原始命中）和主 session 19 個（287 個裡 23 個命中；語料只有 287 個，不是 500）。
  抽 30 份 survey 報告：28 份寫出讀過的文件，14–15 份寫出差異（嚴格算「文件對程式」約 5 份），完全沒提文件的 1 份。
  沒有失敗紀錄：176 個到過 survey 站的主 session 裡使用者糾正 0 次；survey 當時就存在卻漏報、後面站才發現的漂移，明確的只有 1 件。
  沒有第二載體：survey skill 在 177 個 brain 裡被 Read 166 次，但 skill 沒有同義句，輸出格式也沒有這一格，刪掉就沒有任何地方提醒。
  留著只花 55 bytes（整站 1348／1750），受控站不進主 session 每輪；改動要動一個釘原文的測試、registry.json 和 enforcement.md，而 eval 沒有 grader 看得到這句。
would flip if: design 決定剩下的 prose-only 規則一律要能被檢查，或再找到第二件 survey 漏報的既有漂移 → 改寫成模板一格 `doc differs: <doc path:line vs code path:line, or "none">`（57 bytes，全文在 Summary）。
  survey skill 補上同義句、而且 survey 一直是受控站 → 才談得上刪。
unread: related 列的三頁判決（2026-11-26-todo-skill-injection.md、2026-11-29-inject-verdicts.md、2026-11-29-inject-cut-or-segment.md）沒有 reader 讀，只用 vague-common.md 已引用的行；inject-verdicts.md 裡這一句的那一列沒找到。2026-11-29-inject-regression-eval.md 只看了 :107。lib/render.js:1010-1013 沒人打開。約 145 個 survey brain transcript、296 份較舊的 survey.md、485 個任務資料夾的大部分沒逐一讀。
delegated: 全部 sonnet。
  q6-code：worktree 的 lib/stages.js、lib/render.js（:264-265、:894）、tests/stages-branch.test.js、docs/90-agent/reference/enforcement.md、git log。
  q6-carrier：skills/fankeel-survey/SKILL.md、agents/fankeel-brain.md、agents/fankeel-reader.md 整檔；skills/fankeel-audit/SKILL.md、agents/fankeel-fixer.md 的 grep 命中行。
  q6-counts：corpus-subagents.tsv 與 corpus-500.tsv 全量 grep。
  q6-new：最新 15 個 survey brain transcript 與各自的 survey.md。
  q6-old：最舊 8 個加中段 7 個 survey brain transcript 與各自的 survey.md。
  q6-late：docs/90-agent/records/*/verify.md 與 audit.md、judgements、corpus-subagents.tsv。
  q6-corr：corpus-500.tsv 的 287 個主 session（只看使用者打的訊息）。
  q6-disk：F:/ymlab/fankeel/.fankeel/build/*/survey.md 共 356 份（最新 60 份用 regex 分類）、docs/90-agent/records。
checklist: 1 stages.js 原文與 bytes — answered（55 bytes；793+555=1348 是原始字串量，沒跑真正的 render）
  2 只進 brain 的 brief — 部分 answered（render.js:264-265 加 profile 顯示 `stage.agents survey,build,verify`；:1010-1013 沒開）
  3 釘住這句的測試與對照表 — answered
  4 何時加入 — answered（08-21 初版規則，不是出事後才加）
  5 第二載體 — answered（沒有）
  6 先前判決對這一句說過什麼 — not answered（只看到 design.md:21 與 inject-regression-eval.md:107）
  7 規則在 context 的 session 數 — answered
  8 第二載體被讀到的次數、引用痕跡 — answered
  9 survey 回報有沒有寫出差異 — answered（抽 30 份）
  10 後面站才發現的漏報 — 部分 answered（明確 1 件、弱 2 件；多數任務資料夾沒搜）
  11 使用者糾正次數 — answered（0）
  12 磁碟上的 survey 報告 — answered（356 份，最新 60 份）
  cold read: 不適用（ask human 是 nothing，沒有題目可冷讀）
ask human: nothing

## 白話

這一句建議原樣留著，不刪也不改。
它像裝潢師傅動工前先翻屋主給的舊圖，發現圖和現場不一樣就先講。抽了 30 份實際的調查報告，28 份寫出讀了哪份文件，大約一半（14 到 15 份）指出「文件寫的和實際不一樣」，代表這句話有人照做。
使用者從沒為這件事糾正過：176 個跑過調查站的對話裡是 0 次。調查當時漏掉、後面才發現舊文件過期的，明確的只找到 1 件。
這句只有 55 個位元組（大約一行字），而且現在只交給負責調查的代理人，主對話每一輪不會收到，刪掉省不到東西。
技能說明裡沒有同樣意思的句子，刪了就沒有任何地方提醒這件事。
要改成「報告裡固定留一格填差異」也做得到，但目前沒有出事紀錄，建議另開任務再做。

## Summary

### 語料用了多少

- 主 session：287 個（corpus-500.tsv 的全部，不足 500），全量 grep。
- 子 agent transcript：7898 個，全量 grep；內容只抽 30 個 survey brain 細看。
- 磁碟上的 survey.md：356 份，最新 60 份用 regex 分類，其中約 6 份人工確認。
- reader 的 shell 沒有 rg，全部改用 grep；沒有寫任何暫存檔。

### 規則在 context 的次數（q6-counts、q6-new、q6-old）

- 子 agent 語料 206 個命中，主 session 23 個命中。我重跑主 session 那一條，得到 23，相符。
- survey brain（規則真的在 context）：三個 reader 的過濾條件不同，得到 177、173、170。日期 2026-10-14 到 11-29，十月 97、十一月 80（以 177 計）。
- 規則是由 SubagentStart hook 放在 jsonl 第 2–3 行，不是寫在打字的 brief 裡。
- 主 session 每輪被注入：19 個，2026-10-12 到 11-25（十月 4、十一月 15）。
- 其餘 29 加 4 個命中是工具輸出或「在判這句」的 prompt。

### 第二載體（q6-carrier、q6-counts）

- survey skill 在 177 個 survey brain 裡：Read SKILL.md 166 個、Skill 呼叫 0 個、都沒有 11 個。主 session 19 個裡：Skill 呼叫 2 個、都沒有 17 個。
- 但 skill 裡沒有同義句。最接近的都只算部分：
  - `skills/fankeel-survey/SKILL.md:25`：程式與 design-intent 頁不符「不算發現」，方向相反。
  - `:88`：先讀 planned, not built 那一段。
  - `:256`：只有 users.md 要對程式核對。
  - `:355-359`：`--neighbours` 的 `- modules:` 行，問的是「要不要動」，不是「有沒有不符」。
- 輸出格式 `SKILL.md:464-482` 與 `lib/stages.js:234-251` 同一份，沒有放差異的格子；最近的是自由文字的 `unknown:`。
- 「進站先讀 skill」另有兩處寫著（`lib/stages.js:231`、`agents/fankeel-brain.md:27`），不受這句去留影響。
- 文件與程式不符的專責站是 audit（`skills/fankeel-audit/SKILL.md:3`）。
- q6-disk 推論「modules 行和 planned 行已經帶了文件意識，所以這句沒有多加東西」。我不採用：那兩處都沒有要求比對文件與程式。

### 有沒有照做（q6-new、q6-old、q6-disk）

| 樣本 | 寫出讀過的文件 | 寫出差異 | 明說一致或沒文件 | 完全沒提文件 |
|---|---|---|---|---|
| 最新 15 個 | 13 | 8 | 1 | 1 |
| 最舊 8 加中段 7 個 | 15 | 6–7 | 0 | 0 |
| 合計 30 個 | 28 | 14–15 | 1 | 1 |

- 嚴格的「文件頁對程式」只有約 5 份（新樣本第 11、13、14 列，舊樣本第 11、15 列）；其餘是斷掉的引用、TODO 條目過時、文件對現況。
- 唯一完全沒提文件的一份（a7310345，11-27，NAS fleet）註明地圖「與本題無關」，那個範圍可能本來就沒有文件。
- 樣本偏斜：最新 15 個有 13 個來自另一個工作區，舊樣本 15 個有 9 個是 TODO 巡查（TODO 頁被當成文件）。
- 磁碟上最新 60 份：regex 算出寫差異 17 份、明說一致 12 份，人工確認是真差異的約 6 份。差異都寫在條列的自由文字裡，沒有固定標題。
- 模型直接沿用這句措辭的痕跡只有 1 處：agent-a6886a3271a172228 第 55 行，brain 寫給 reader 的 brief「say if code differs from it」。其他詞：differs from 3、docs say 2、disagree 1。
- 違反次數算不出精確數字：報告有列文件卻沒寫差異，可能是真的沒有差異。兩個抽樣 reader 都是關鍵字 grep 再讀命中行，不是整份讀。
- 讀文件這件事是這句造成的，還是地圖和掃描腳本帶出來的，沒辦法分開。

### 有沒有出過事（q6-corr、q6-late）

- 使用者糾正：0 次。176 個到過 survey 站的主 session（我重跑得到 176），掃了「沒讀文件、文件有寫、為什麼沒、你沒、不是叫你」等樣式，命中的都是一般指示。沒掃的：超過 600 字的訊息、文檔／沒參考等其他寫法。
- survey 當時就存在卻漏報：
  - 明確 1 件：task-20261104T121931，`docs/90-agent/todo/verify-5.md:16` 的行號過期，verify 站才發現（`docs/90-agent/records/task-20261104T121931/verify.md:23`），那次 survey 沒提到這一頁。這是 TODO 頁的行號，不是功能文件。
  - 弱 2 件：task-20261102T091626、以及工具（docs-check）報出的舊項目。
- 任務自己造成的漂移 4 件，不算 survey 漏報。
- 沒有任何判決或 TODO 寫「survey 漏了過期文件」。
- 限制：485 個任務資料夾大部分沒搜；「dead reference／false sentence」命中 2045 個 transcript，但多半是規則文字本身的回聲，沒有分出真正的發現。

### 程式與成本（q6-code）

- 這句 55 bytes，條列後 60。survey 站規則 793 加模板 555，共 1348，對 1750 上限。
- profile 顯示 `stage.agents survey,build,verify`，所以這句只進 brain，主 session 每輪收到的是主控規則（`lib/render.js:264-265`）。刪掉對主 session 每輪的量沒有影響。
- 釘住的地方：
  - `tests/stages-branch.test.js:44-50`：規則數 8、這句原文、survey 的 prompt_bytes 對 `skills/registry.json`。
  - `docs/90-agent/reference/enforcement.md:33`：survey.3，none — prose only。
- 歷史：2026-08-21 初版規則（a2930da39）；08-22 的原文是「If it disagrees with the code, say so now — a stale document read later becomes a confident wrong answer」（37c442f59）；11-16 順手縮短（7b0e44e66）。不是出事後才加的。
- 任務的 design.md:21 已經寫明這句「模糊，但沒有第二載體」。

### 抽查結果

- 相符：`lib/stages.js:228`、`tests/stages-branch.test.js:44-50`、`SKILL.md:464-482` 與 `:355-359`、`verify.md:23`、task-20261114T182415 的 survey.md:35、a6886a32 第 55 行、主 session 的 23 與 176、另一個工作區 task-20261129T054431 的 survey.md:26。
- 不符兩處，都不影響結論：
  - q6-code 說規則在 :224-236；實際規則是 :224-233，模板 :234-252。
  - q6-old 第 2 列說引文在 survey.md 第 21 行；我在磁碟上只找到一處命中，是 task-20261014T205207 的 survey.md 第 78 行。那一行太長沒有展開，我是由搜尋樣式推斷它就是這段引文。
- 少派一個 reader：fan-out 指令超過這台機器 shell 的長度上限，前兩次寫入失敗，縮稿時拿掉了讀先前判決的 reader。所以清單第 6 行沒答完。

### 為什麼是留

- 刪：沒有第二載體，先前判決要求搬走的規則要有第二個載體；省下的是每個 survey brain 一次 55 bytes，主 session 每輪是零。
- 改寫：能補上「讀了沒發現」與「沒去看」分不出來的缺口（30 份裡明說一致的只有 1 份）。但沒有失敗紀錄在推它，eval 也量不到，又要改輸出格式、skill、測試、registry 和對照表，比較適合另開任務。
- 留：有人照做、沒人為它出過事、成本最低。

### 如果之後要改寫，新文字

- 規則句：``Read the docs for this area; fill `doc differs:`.``（49 bytes，原 55）
- 模板加一行，放在 `planned, not built:` 之後：`doc differs: <doc path:line vs code path:line, or "none">`（57 bytes）
- 淨增約 51 bytes，整站約 1399，仍在 1750 內（原始字串量，沒跑真正的 render）。
- 要一起改：`SKILL.md:464-482` 的格式區塊、`tests/stages-branch.test.js:45` 的原文斷言與 prompt_bytes、`skills/registry.json`、`enforcement.md:33`。
- 沒查：有沒有程式在解析 survey.md 的行序。

### 已記進 context.md 的三條

- `tests/stages-branch.test.js:45` 釘住這句原文、規則數與 prompt_bytes。
- `skills/fankeel-survey/SKILL.md:464` 的輸出區塊沒有差異格，這句沒有第二載體。
- `lib/stages.js:228` 的語料數字。

相關檔案：
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/lib/stages.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/tests/stages-branch.test.js
- F:/ymlab/fankeel/.fankeel/worktrees/728e91cb/skills/fankeel-survey/SKILL.md
- F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/design.md
- F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/context.md
- F:/ymlab/fankeel/.fankeel/build/task-20261129T081904/workflow-ask-4.js
