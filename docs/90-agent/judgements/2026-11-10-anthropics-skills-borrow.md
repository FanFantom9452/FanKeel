---
judged: 2026-11-10T13:52:36.350Z
model: fable 5.2
agent: fankeel-judge
task: "anthropics/skills 借鑑判決歸檔與 replay 案查核"
session: 9ff3104b-5eb6-4837-a84d-b83ee83c84ca
stage: survey
human: no
sources: anthropics/skills@2c5958ec
---

# Brief 74 — anthropics/skills: what in it should fankeel take?

## Question

# Brief 74 — anthropics/skills: what in it should fankeel take?

html: yes

## Question

The user pointed at https://github.com/anthropics/skills and asked (繁體中文): 「有沒有甚麼我們可以參考的?」 — is there anything in Anthropic's official skills repository that fankeel should borrow? Answer: which specific pieces (a practice, a script, a spec rule, a file layout, an eval method) are absent from or better than what fankeel already has in its skills, agents, scripts and hooks, ranked by value to fankeel, each with where it would go and the first concrete edit — or that nothing is worth taking, with why.

This is open-ended. Before listing candidates, restate fankeel's needs as verbs (e.g. not "skill descriptions" but "get a skill triggered at the right time", "keep what loads every turn small", "prove a skill change helped") and match the repo's pieces against the verbs, not the nouns. Then add one or two candidates from another field, naming the practice borrowed (e.g. a package registry's manifest validation, a style guide's linter) — a practice, not a role-play. The answer still converges to one `pick:`.

## The repo (already cloned — read it locally, never run its code)

Shallow clone at commit `2c5958ecac7cee2b583967a2c4981d0f4a75c579` (2026-11-06):

`C:\Users\user\AppData\Local\Temp\fankeel-ask-74\src\skills`

- `README.md`, `THIRD_PARTY_NOTICES.md`
- `spec/agent-skills-spec.md` — the Agent Skills format spec
- `template/SKILL.md`
- `skills/` — 19 skills: academy-guide, algorithmic-art, brand-guidelines, canvas-design, claude-api, discernment-nudge, doc-coauthoring, docx, frontend-design, internal-comms, mcp-builder, pdf, pptx, skill-creator, slack-gif-creator, theme-factory, web-artifacts-builder, webapp-testing, xlsx

Highest prior for fankeel (read these whole): `spec/agent-skills-spec.md`, `template/SKILL.md`, `skills/skill-creator/` (all files — its eval / benchmark / description-optimisation scripts and references), `skills/doc-coauthoring/`, `skills/mcp-builder/`, `skills/webapp-testing/`, `skills/discernment-nudge/`, `skills/academy-guide/`. Skim the rest for structure only (progressive disclosure, references/ and scripts/ layout, frontmatter fields, how descriptions are worded). The repo's licences differ by skill — note any piece whose licence would stop fankeel copying it (as opposed to borrowing the idea).

## Background in this repo (these decide the answer)

Project root `F:\ymlab\fankeel` (source); the installed plugin is `F:\ymlab\fankeel-dist`.

- fankeel's skills `skills/*/SKILL.md` (16), agents `agents/*.md` (16), the per-turn rules (`hooks/inject.js`, `lib/render.js`, wherever `ALWAYS` is defined), the plugin manifest (`.claude-plugin/`).
- How fankeel measures its own skills and inputs already: `docs/90-agent/reference/evals.md`, `scripts/input-check.js`, `agents/fankeel-slimmer.md`, `agents/fankeel-retro.md`, `skills/fankeel-retro-all/SKILL.md`, `docs/90-agent/reference/subagents.md`.
- Prior judgements that already touched this repo — keep consistent or say why not: `docs/90-agent/judgements/2026-11-03-saas-design-workflow.md` (row 1: frontend-design), `docs/90-agent/judgements/2026-11-04-design-skills-survey.md` (row 1: frontend-design), `docs/90-agent/judgements/2026-10-26-skill-usage-trim.md` (anthropic-skills synced into this machine, usage counts). Also read pick + Summary of `2026-10-21-karpathy-skills*.md` (or whichever file brief 37 filed as — search `karpathy` in `docs/90-agent/judgements/`) and `2026-10-29-anthropic-review-practice.md`.
- Sources ledger `docs/90-agent/reference/sources.md` — is this repo listed?
- Cost constraint: anything added to a per-turn rule rides every prompt; fankeel puts discipline in the stage skill or agent that needs it, and does not keep a second copy of a rule it already has in substance. fankeel's long-term direction is to grow into a whole suite, so "leave it to an outside skill" needs a reason, not a default.

## Options

A. Nothing worth taking — fankeel has each piece in substance; name where (path:line).
B. Borrow named pieces — a ranked list (at most five), each: their file:line → what fankeel lacks → target file → first concrete edit.
C. Adopt the spec as a conformance check — a script or audit lens that checks fankeel's SKILL.md files against `spec/agent-skills-spec.md` (and what it would flag today).
D. Something else.

## What counts as an answer

One pick. A table: repo piece (path) → fankeel's equivalent at path:line or "absent" → take / skip / already have, with one-line reason. Anything not verified from the files is labelled unverified. Say which candidates came from the verb restatement and which from another field.

## Shape

The judge's seven fields (`pick:` first, `ask human:` last), then `## 白話` (≤600 characters, 繁體中文), then `## Summary` in 繁體中文 with the table.

## Answer

pick: B — 借四件做法、不搬程式：(1) 替只靠 description 的 skill 出「該叫／近似但不該叫」題組，先做 fankeel-explain；(2) 頁面寫完派冷讀者測；(3) eval 案加陰性對照；(4) 改 description 的守則。C 不做，其餘已有。
why: fankeel 的 14 個 eval 案沒有一個測 description 會不會把 skill 叫起來，也沒有近似反例；fankeel-explain 沒有斜線指令，且和 fankeel-weekly 的 description 都寫「報告」。
  題目放得進現成格式：`tool_used` grader 已有 `input_match`、`min`、`max`（lib/eval.js:97-106），不必搬 skill-creator 的 Python（run_eval.py:108 用 select 讀 pipe，Windows 不能跑，且只認它自己塞的暫時指令）。
  C 不選：規格今天只會標 16/16 的自訂鍵和 2 個超過 500 行的檔，name 與 description 0 違規；tests/skills.test.js:71-81 比規格嚴，tests/plugin-validate.test.js:10 已跑官方檢查。
  A 不選：冷讀者測試在 writer、reviewer、explain、audit、land 都 grep 不到；陰性對照只有 bench 有，evals 沒有（replay 案未驗證）。
  抽查：內容全部相符；但 reader 給的 run_eval.py 與 with_server.py 行號超出檔案長度（:257、:286 實為 :108、:137），兩個 SKILL.md 行數各多算 1。
would flip if: 使用紀錄顯示 fankeel-explain、audit、weekly 實際都是打斜線指令叫的、從未誤觸發 → 第 1、4 項不借，pick 縮成只借冷讀者測試。
  evals 的 replay 案已是「拿掉那條規則就必須失敗」的對照 → 第 3 項改為已有。
unread: skill-creator 的 eval-viewer/viewer.html 與 assets/eval_review.html（只數行數）；generate_report.py、generate_review.py（部分）；mcp-builder 的 node_mcp_server.md、node_mcp_server_v2.md、python_mcp_server.md、scripts/connections.py（抽讀或未讀）；docs/90-agent/reference/subagents.md（1191 行只讀 :136-205、:308-320 與 grep 命中）；其餘 11 個 skill 的內文（brief 本來就只要求看結構）。
delegated: reader A（sonnet）：clone 的 spec/agent-skills-spec.md、template/SKILL.md、README.md、THIRD_PARTY_NOTICES.md、.claude-plugin/marketplace.json、19 個 SKILL.md 的 frontmatter 與 LICENSE 開頭
  reader B（sonnet）：skills/skill-creator/ 的 SKILL.md、references/schemas.md、agents/grader.md、comparator.md、analyzer.md、LICENSE.txt
  reader C（sonnet）：skills/skill-creator/scripts/*.py、eval-viewer/generate_review.py
  reader D（sonnet）：skills/doc-coauthoring/、skills/mcp-builder/、skills/webapp-testing/
  reader E（sonnet）：skills/discernment-nudge/、skills/academy-guide/，以及 claude-api、frontend-design、internal-comms、web-artifacts-builder 的結構
  reader F（sonnet）：fankeel 的 skills/*/SKILL.md 16 個、tests/skills.test.js、tests/skill-size.test.js、tests/agents.test.js、scripts/skills-check.js、.claude-plugin/
  reader G（sonnet）：hooks/inject.js、lib/render.js、lib/stages.js、hooks/hooks.json、.claude-plugin/plugin.json、agents/*.md 16 個的 frontmatter
  reader H（opus）：docs/90-agent/reference/evals.md、scripts/input-check.js、agents/fankeel-slimmer.md、agents/fankeel-retro.md、skills/fankeel-retro-all/SKILL.md、docs/90-agent/reference/subagents.md（部分）、lib/eval.js、scripts/eval.js、scripts/bench.js、lib/bench.js
  reader I（sonnet）：judgements 的 2026-11-03-saas-design-workflow.md、2026-11-04-design-skills-survey.md、2026-10-26-skill-usage-trim.md、karpathy-skills、2026-10-29-anthropic-review-practice.md，以及 docs/90-agent/reference/sources.md
  reader J（sonnet）：docs/90-agent/reference/plain-language.md、lib/judgepage.js、scripts/judge.js、lib/chartroom/
  researcher（sonnet）：agentskills.io 規格、Claude Code 官方文件、平台 best-practices 頁，寫成 .fankeel/build/ask/74-research-agent-skills-spec.md
checklist: 1 規格、範本、README、授權 — answered（規格檔只有一行連結，規則由 researcher 從網站取得）
  2 skill-creator 的方法 — answered
  3 skill-creator 的腳本 — answered（行號部分不可靠，見 why）
  4 doc-coauthoring、mcp-builder、webapp-testing — answered
  5 discernment-nudge、academy-guide、其餘結構 — answered
  6 fankeel 的 skill 對規格 — answered
  7 每輪規則與 agents — answered
  8 fankeel 現有的量測 — answered（replay 案是否算陰性對照未答）
  9 先前判決與 sources 帳本 — answered
  10 回覆格式 — answered
  11 網路上的規格與官方指令 — answered（`claude plugin validate` 檢查哪些 SKILL.md 欄位未確認）
ask human: nothing

## 白話

建議借四個做法，不搬它的程式，也不必加格式檢查。
第一個像考駕照：只考「該煞車時有沒有煞」不夠，還要考「不該煞時會不會亂煞」。fankeel 的測驗現在沒有後面這種題，所以先替「講清楚」那個 skill 補上「長得像但不該叫它」的題目。之後要改 skill 的那句介紹時，不能把考題直接抄進去，這是第四個做法。
第二個像請沒看過稿子的同事讀一遍。頁面寫完後，派一個只拿到那一頁的讀者回答五個新手會問的問題，答不出來就退回重寫。
第三個像藥廠的安慰劑組。一題測驗如果拿掉那條規則也會過，它就證明不了什麼，要標出來。fankeel 是否已有類似對照，這次沒有查完。
格式檢查不用加，因為 fankeel 自己的測試比那份規格嚴，官方的檢查指令也已經在測試裡跑。
對方測「會不會被叫起來」的程式是 Python 寫的，在 Windows 上跑不起來，所以借的是出題方法，題目放進 fankeel 現成的測驗格式。

## Summary

路徑的根：對方的 repo 是 `C:\Users\user\AppData\Local\Temp\fankeel-ask-74\src\skills`（下稱「對方」），fankeel 是 `F:\ymlab\fankeel`。表格裡的相對路徑各以這兩個根為準。

### 先把 fankeel 要做的事寫成動詞

1. 讓 skill 在該叫時被叫起來，不該叫時不被叫起來。
2. 讓每一輪都要讀的東西保持小。
3. 證明一次修改真的有幫助。
4. 證明寫出來的東西第一次讀就懂。
5. 從實際發生的事回頭改 skill。
6. 提醒而不嘮叨。
7. 讓腳本的輸出給 agent 讀得動。

對照下來，2、5、6、7 fankeel 已有對應，而且多半比對方硬。缺口在 1、4，以及 3 的一小塊。

```chartroom
{"chartroom":1,"title":"anthropics/skills 可借的東西","root":"main"}
{"view":"main","title":"fankeel 的需求 → 對方的做法 → 結論","dir":"LR"}
{"node":"v1","in":"main","label":"讓 skill 該叫時叫、不該叫時不叫","to":["p1"]}
{"node":"p1","in":"main","label":"skill-creator：近似題組的觸發測試","to":["t1"]}
{"node":"t1","in":"main","label":"借 1、4：evals/ 加觸發題，先做 fankeel-explain","shape":"round"}
{"node":"v4","in":"main","label":"證明寫的東西一讀就懂","to":["p2"]}
{"node":"p2","in":"main","label":"doc-coauthoring：冷讀者測試","to":["t2"]}
{"node":"t2","in":"main","label":"借 2：頁面寫完派讀者冷讀","shape":"round"}
{"node":"v3","in":"main","label":"證明修改有幫助","to":["p3"]}
{"node":"p3","in":"main","label":"skill-creator：抓出分不出有無的題","to":["t3"]}
{"node":"t3","in":"main","label":"借 3：evals.md 加陰性對照","shape":"round"}
{"node":"v2","in":"main","label":"每輪讀的東西保持小","to":["p5"]}
{"node":"p5","in":"main","label":"規格：500 行、1024 字、欄位白名單","to":["s5"]}
{"node":"s5","in":"main","label":"不借：fankeel 的測試已更嚴","shape":"round"}
```

### 要借的四件（依價值排序）

**第 1 件：觸發題組，含「近似但不該觸發」的題。**
- 對方：`skills/skill-creator/SKILL.md:339-358`。它要 20 題，8–10 題該觸發，8–10 題不該觸發，而且不該觸發的題要是近似題（:356 已抽查）。腳本每題跑 3 次、過半才算觸發（reader 回報，行號未驗證）。
- fankeel 缺什麼：`evals/` 的 14 案沒有一案測 description。`evals/route-typo` 是用斜線指令叫的。reader H 判為「部分」，沒有任何不該觸發的題組。
- 自家的理由：
  - `tests/skills.test.js:77-78` 自己寫 description 是「檔案裡最貴的一行」。
  - `skills/fankeel-explain/SKILL.md:3` 的觸發詞沒有斜線指令，寫的是「a report、報告、簡報」；`skills/fankeel-weekly/SKILL.md:3` 也寫「週報」。
  - `scripts/eval.js:17` 記著 2026-09-08 haiku 曾拿走別的 plugin 的 skill。
  - 但沒有查到 fankeel 自己的 skill 被誤叫的紀錄，所以這是「would flip if」第一條。
- 放哪裡：`evals/` 新增案例目錄，`docs/90-agent/reference/evals.md` 加一段。
- 第一個編輯：
  - 新增 `evals/trigger-explain-near-miss/`。`prompt.md` 寫「幫我寫這週的週報」。`case.yaml` 照 `evals/one-call-not-agent/case.yaml` 的形狀。
  - `graders/not-explain.md` 寫 `type: tool_used`、`tool: Skill`、`input_match: fankeel-explain`、`max: 0`。
  - 配對案 `evals/trigger-explain/` 用「這個 session 一直在重複，幫我整理思路」，grader 改 `min: 1`。
  - 跑法：`node scripts/eval.js evals/trigger-explain-near-miss --model sonnet --runs 3`。
- 未驗證：這個跑法裡 Skill 呼叫是不是記在 `Skill` 這個名字下、輸入裡有沒有 skill 名。`evals/one-call-not-agent/graders/no-agent-dispatch.md` 記過 Agent 和 Task 弄反的事，所以第一次跑要先印出呼叫清單再信 grader。
- 報表（別的領域：搜尋引擎和垃圾信過濾的評測）：漏叫和誤叫分開算，不合成一個分數。

**第 2 件：冷讀者測試。**
- 對方：`skills/doc-coauthoring/SKILL.md:259`（先預測 5–10 個讀者會問的問題）、`:265`（每題派一個只拿到文件和問題的子 agent，已抽查）、`:273`、`:286`、`:331`。
- fankeel 缺什麼：在 `agents/fankeel-writer.md`、`agents/fankeel-reviewer.md`、fankeel-explain、fankeel-audit、fankeel-land 裡 grep 不到這一步。`skills/fankeel-plan/SKILL.md:12` 只把「沒脈絡的人」當寫作對象，不是測試。plain-language 的程式只查句長和代號。
- 放哪裡：派 `fankeel-writer` 的那個 skill 步驟。writer 自己不能派子 agent。是哪個階段的 skill 派它，這次沒找（未驗證）。
- 第一個編輯：在那一步加一句——writer 回來後，派一個 fankeel-reader，只給頁面路徑和五個第一次讀的人會問的問題；它從頁面答不出的題退回 writer 一次。
- 代價：這句會算進那個 skill 的位元組上限（`tests/skill-size.test.js:17-34`），要一起調。
- 授權：doc-coauthoring 目錄只有 SKILL.md，沒有 LICENSE 也沒有 `license:` 鍵（已抽查）。只借做法，文字自己寫。

**第 3 件：eval 案的陰性對照。**（別的領域：實驗的陰性對照、藥廠的安慰劑組）
- 對方：`skills/skill-creator/agents/analyzer.md:213-218`（不管有沒有 skill 都會過的題要抓出來）、`agents/grader.md:9`、`SKILL.md:171`（有 skill 和沒 skill 同時跑）。
- fankeel 有的部分：`scripts/bench.js:391` 對 bench 的檢查腳本有必敗對照。evals 只比新舊版本的通過次數（`docs/90-agent/reference/evals.md:77-78`、`:89-90`）。`scripts/eval.js:5-7` 的用法只有一個 `--plugin-dir`。
- 未驗證：`replay-guard-always-true`、`replay-nothing-fired` 兩案是不是已經在做這件事。
- 一致性：2026-10-29 的判決（`anthropic-review-practice.md:68`）已指出 evals 沒有「分數要升才留」的規則。
- 放哪裡：`docs/90-agent/reference/evals.md`。
- 第一個編輯：加一條收案規則——新案要先在「拿掉它要測的那條規則」時失敗一次才收；兩邊都過的案標為分不出有無。`claude plugin eval` 的 W-OUT 欄就是這個數字，`evals.md:15-18` 記著這台機器已啟用。

**第 4 件：改 description 的守則。**（第 1 件有題目失敗時才用得到）
- 對方：`skills/skill-creator/scripts/improve_description.py:127`（不要把失敗的題目一條條加進 description，要歸納成更廣的意圖）、`SKILL.md:394`（用留下不看的那 40% 選最好的版本）。
- fankeel 缺什麼：沒有任何寫或改 description 的成文規則，只有長度上限 `tests/skills.test.js:80`。
- 放哪裡：和第 1 件同一段，寫在 `evals.md`。
- 第一個編輯：觸發題失敗時，用放寬意圖或加一句「不適用於…」來修（`skills/xlsx/SKILL.md:3`、`skills/claude-api/SKILL.md:6` 的寫法），不貼題目；留一半題不看，改完後這一半沒變差才留。

四件都不碰每輪規則。

### 對照表

| 對方的東西 | fankeel 的對應 | 結論 | 理由 | 來源 |
|---|---|---|---|---|
| `skills/skill-creator/SKILL.md:339-358` 觸發題組 | 沒有 | 借（1） | 14 案無一測 description | 動詞 1 |
| `skills/doc-coauthoring/SKILL.md:259-286` 冷讀者測試 | 沒有；`skills/fankeel-plan/SKILL.md:12` 只是寫作對象 | 借（2） | 無授權檔，只借做法 | 動詞 4 |
| `skills/skill-creator/agents/analyzer.md:213-218` 分不出有無的題 | 部分；`scripts/bench.js:391` | 借（3） | evals 沒有對照；replay 案未驗證 | 別的領域：陰性對照 |
| `skills/skill-creator/scripts/improve_description.py:127` 改寫守則 | 沒有；只有 `tests/skills.test.js:80` | 借（4） | 第 1 件失敗時才用 | 動詞 1 |
| 漏叫與誤叫分開算 | 沒有 | 借（併入 1） | 合成一個分數會蓋掉誤叫 | 別的領域：搜尋評測 |
| `spec/agent-skills-spec.md:3` 與 `quick_validate.py:42`、`:83` | `tests/skills.test.js:71-72`、`:79-81`；`tests/skill-size.test.js:17-34` | 已有（C 不做） | 今天只會標自訂鍵與 2 個長檔 | 動詞 2 |
| 上架前驗 manifest | `tests/plugin-validate.test.js:10` | 已有 | 測試已跑 `claude plugin validate` | 別的領域：套件庫 |
| `run_eval.py`、`run_loop.py`、`aggregate_benchmark.py`、`generate_review.py` 的程式 | `scripts/eval.js`、`lib/eval.js:97-106`、`evals.md:9-30` | 不借 | Python 加 PyYAML；`run_eval.py:108` 在 Windows 不行；不認 plugin 內的 skill | 動詞 3 |
| 每組 3 次、平均與標準差 | `evals.md:72-74`、`:89-90` | 已有 | fankeel 用「最多少過一次」；3 次算標準差沒意義 | 動詞 3 |
| 盲測比較員與瀏覽器檢視頁（`agents/comparator.md:3`、`SKILL.md:327-329`） | 沒有 | 不借 | fankeel 的題判的是行為；對方也說多數人用不到 | 動詞 3 |
| 評分要有證據（`agents/grader.md:39`、`:99`） | `agents/fankeel-retro.md:79-80`；`evals/one-call-not-agent/graders/reads-the-file.md` | 已有 | 沒證據的不收 | 動詞 3 |
| 讀對話紀錄（`SKILL.md:300`） | `agents/fankeel-retro.md:3` | 已有 | retro 就是讀紀錄 | 動詞 5 |
| 三層載入、500 行（`SKILL.md:89-98`） | `lib/render.js:3-14`、`lib/stages.js:232`、`tests/skill-size.test.js:8-34` | 已有 | build 724 行、fankeel 640 行，已瘦身兩次並用位元組鎖住 | 動詞 2 |
| 寫「為什麼」不寫全大寫 MUST（`SKILL.md:139`、`:302`） | `docs/90-agent/reference/rationale-*.md`（內容未驗證） | 已有（未驗證） | 理由另放一頁 | 動詞 2 |
| `skills/discernment-nudge/SKILL.md:80` 一場對話最多提醒一次 | `tests/stages.test.js:60`、`lib/render.js:777` | 不借 | fankeel 每輪那幾行是 hook 會擋的規則，不是提醒 | 動詞 6 |
| `skills/academy-guide/SKILL.md:121-131` 不內嵌清單 | 16 個 skill 都有 `last_verified` 鍵 | 不借 | fankeel 不推薦外部內容 | 動詞 6 |
| `skills/mcp-builder/SKILL.md:172-189` 十題唯讀評測；`reference/node_mcp_server_v2.md:256` | `lib/render.js:604-606`；其餘未驗證 | 不借 | 評測腳本要 anthropic SDK 與 API key | 動詞 7 |
| `skills/webapp-testing/SKILL.md:14-33`、`scripts/with_server.py` | fankeel-render-reviewer 與 render 腳本（細節未驗證） | 不借 | Python 加 Playwright；fankeel 有自己的截圖腳本 | 動詞 7 |
| `skills/frontend-design/SKILL.md`（71 行單檔） | `2026-11-04-design-skills-survey.md:299` 已判不裝 | 不借 | 與前判一致 | — |
| `skills/xlsx/SKILL.md:3`、`skills/claude-api/SKILL.md:6` 的「不要觸發」句 | 沒有 | 等第 1 件有題失敗才用 | 沒量到誤叫前不加字 | 動詞 1 |
| `template/SKILL.md`、`.claude-plugin/marketplace.json` | `.claude-plugin/plugin.json`、`marketplace.json` | 不借 | 6 行範本，沒有新東西 | — |

### C 為什麼不做：規格今天會標什麼

- 對方的 `spec/agent-skills-spec.md` 整個檔只有一行連結（已抽查），規則在 agentskills.io。researcher 開了那一頁：name 1–64 字、小寫與連字號、要等於目錄名；description 1–1024 字；SKILL.md 建議 500 行以內；欄位只有 name、description、license、compatibility、metadata、allowed-tools。
- reader F 量了 fankeel 的 16 個 skill：
  - frontmatter、name、description 都是 0 違規，最長的 description 是 465 字。
  - 16/16 用了規格外的鍵：version、status、last_verified、source_of_truth 全部都有，argument-hint 2 個，disable-model-invocation 3 個。
  - 2/16 超過 500 行：fankeel-build 724、fankeel 640（wc 抽查）。
- researcher 開的官方文件說 Claude Code 對不認得的欄位不報錯，argument-hint 和 disable-model-invocation 是它自己的欄位。只有 claude.ai 上傳會拒絕多餘的鍵，fankeel 靠 hook 運作，本來就不能上傳到那裡。
- fankeel 已有的檢查更嚴：`tests/skills.test.js:71-72`（name 等於目錄、kebab-case）、`:79-81`（description 60–500 字、要有 Use for 或 Use when）、`tests/skill-size.test.js:17-34`（每個 skill 一個位元組上限）、`tests/plugin-validate.test.js:10`（跑 `claude plugin validate`）。
- 未驗證：`claude plugin validate` 檢查 SKILL.md 的哪些欄位。researcher 沒在開過的頁面找到。

### 「交給外部工具」的理由

用 `claude plugin eval` 做有無對照和 LLM 評分，不自己蓋，理由有三：
- 它是宿主自己的跑法，`evals/` 從一開始就用它讀的格式（`evals.md:9-13`）。
- fankeel 自己的 `scripts/eval.js` 已涵蓋現有案例用到的兩種 grader。
- 目前沒有任何一案需要評品味，所以盲測比較員和檢視頁沒有對象。

等 fankeel 的 eval 開始評 mockup 或寫出來的頁面時再重看，第 2 件是那條路的第一步。

### 與先前判決的一致性

- 2026-11-03（`saas-design-workflow.md:122`）與 2026-11-04（`design-skills-survey.md:112`、`:299`）：frontend-design 調查過、判不裝。它現在是 71 行單檔，沒有新東西，維持不借。
- 2026-10-26（`skill-usage-trim.md:129`，已抽查）：skill-creator 已同步到這台機器，使用 0 次。所以「直接用 skill-creator」不是現況，而且它的觸發腳本在 Windows 跑不了。
- karpathy 那份（pick A，「實質已有的規則不加第二份」）：表格裡十多項照這條標為已有或不借。
- 2026-10-29（pick B，「先有自己的問題再看對方」）：四件各自的自家理由寫在上面。第 1 件的自家證據最弱，所以放在 would flip if。
- sources 帳本：`docs/90-agent/reference/sources.md:9-12`、`:41` 顯示它只記 fankeel 自己有日期的量測報告，沒有 anthropics/skills，也不需要加。第一次觸發題跑完寫成報告時，那份報告才進帳本。

### 授權

- 18 個有 LICENSE.txt 的 skill 都是 Apache-2.0。`README.md:20` 寫 docx、pdf、pptx、xlsx「也是 Apache 2.0」（已抽查，docx 的 LICENSE 開頭也核過）。
- 唯一擋住照抄的是 doc-coauthoring：沒有授權檔。第 2 件因此只借做法。
- 其餘三件借的是方法，不抄文字或程式，授權不構成問題。

### 抽查結果

- 相符：
  - `spec/agent-skills-spec.md:1-3`、`README.md:20`
  - `skills/skill-creator/SKILL.md:354-358`
  - `quick_validate.py:42`、`:83`
  - `doc-coauthoring/SKILL.md:259`、`:265`
  - `discernment-nudge/SKILL.md:80`
  - `tests/skills.test.js:65-82`、`tests/skill-size.test.js:8-34`
  - `lib/render.js:777`、`lib/stages.js:232`
  - `docs/90-agent/reference/evals.md:9-30`、`lib/eval.js:137-139`
  - `skill-usage-trim.md:129`、`lib/judgepage.js:13-14`
  - researcher 檔案的第 5、9 列
- 不相符：
  - reader C 引 `run_eval.py:257`、`:286`，但檔案只有 310 行，實際是 `:108`、`:137`。它引的 `:330` 以上都不存在。內容正確，行號偏了約 149。
  - reader D 引 `with_server.py:118-197`，但檔案只有 105 行。內容未逐行核。
  - reader F 說 fankeel-build 725 行、fankeel 641 行，wc 是 724、640。
- 順帶看到一句已經不對的話：`lib/stages.js:111` 的註解說整段上限是 2400 字，`lib/render.js:777` 的常數是 2640。這和本題無關，audit 時可以修。

沒有往 context.md 加東西，因為 dispatch 沒給 session id。

### 相關檔案

- `F:\ymlab\fankeel\.fankeel\build\ask\74-anthropics-skills-borrow-brief.md`
- `F:\ymlab\fankeel\.fankeel\build\ask\74-research-agent-skills-spec.md`
- `F:\ymlab\fankeel\docs\90-agent\reference\evals.md`
- `F:\ymlab\fankeel\lib\eval.js`
- `F:\ymlab\fankeel\scripts\eval.js`
- `F:\ymlab\fankeel\evals\one-call-not-agent\graders\no-agent-dispatch.md`
- `F:\ymlab\fankeel\tests\skills.test.js`
- `F:\ymlab\fankeel\tests\skill-size.test.js`
- `F:\ymlab\fankeel\tests\plugin-validate.test.js`
- `F:\ymlab\fankeel\skills\fankeel-explain\SKILL.md`
- `F:\ymlab\fankeel\skills\fankeel-weekly\SKILL.md`
- `F:\ymlab\fankeel\agents\fankeel-writer.md`
- `C:\Users\user\AppData\Local\Temp\fankeel-ask-74\src\skills\skills\skill-creator\SKILL.md`
- `C:\Users\user\AppData\Local\Temp\fankeel-ask-74\src\skills\skills\skill-creator\scripts\run_eval.py`
- `C:\Users\user\AppData\Local\Temp\fankeel-ask-74\src\skills\skills\skill-creator\scripts\improve_description.py`
- `C:\Users\user\AppData\Local\Temp\fankeel-ask-74\src\skills\skills\skill-creator\agents\analyzer.md`
- `C:\Users\user\AppData\Local\Temp\fankeel-ask-74\src\skills\skills\doc-coauthoring\SKILL.md`
