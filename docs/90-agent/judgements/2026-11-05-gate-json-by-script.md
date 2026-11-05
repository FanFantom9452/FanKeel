---
judged: 2026-11-05T14:37:22.264Z
model: fable
agent: fankeel-judge
task: "深度分析近期改動，並檢驗 graphify vs FanKeel 送進模型的 input 分析"
session: a92db0b1-6c41-430e-9ae7-34a881189e3b
stage: verify
human: no
---

# Brief 58 — Should a script write the `json gate` block instead of the stage agent?

## Question

# Brief 58 — Should a script write the `json gate` block instead of the stage agent?

## The question

The user typed (verbatim): "這個 QUESTION JSON 不能先用腳本嗎? 不然每次都出在這種小錯誤", pasting two consecutive `Update` diffs a design stage agent made to `F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261105T131239/design.md` (project Trovara, another repo on this machine). Each diff is "Added 1 line, removed 1 line" on the one-line `json gate` block:

- Edit 1: option one's label `Go to build (Recommended)` → `Go to Build (Recommended)` (the capital is what `lib/handoff.js:305` requires: `'Go to ' + stageWord(next)`).
- Edit 2: option two's label `Stay in design` → `Stay in Design`; in the terminal render the added line also shows dropped text (`刪金額摘要、待確認面板、C改單元測試` — "CSV（連 tlcaCsv.ts）與長說明；" missing; `暫停esign 已定` — `","description":"next 設為「d` missing). Check the file on disk to tell whether that is real corruption from the Edit or only terminal wrapping of CJK.

So the stage agent hand-types a long one-line JSON whose fixed parts (header, the `Design -> Build | <project> :` stem, `Go to <Next> (Recommended)`, `Stay in <Stage>`, `暫停`, `multiSelect`) are fully determined by the stage and route, then a checker refuses it and the agent spends Edit rounds fixing casing — each round re-emitting the whole line and risking damage to the free text.

Should FanKeel generate the block (or its fixed parts) by script?

## Options to pick between

1. **A script writes the gate.** e.g. `node <plugin>/scripts/gate-check.js --session <id> --write <handoff> --spec -` (or a new `gate.js`): the agent supplies only the free parts — the question's topic, each option's description, any extra options, `next` — as JSON/YAML/stdin; the script fills header (`gateHeader`), stem, the go/stay/pause labels from `lib/stages.js`, validates with `readGate`, and writes or replaces the single `json gate` block in the handoff. Name the interface, where it lives, what `lib/render.js:674` and the stage skills/brain doc would then say, and what it costs.
2. **Keep hand-writing, auto-fix the fixed parts.** `hooks/gate-write.js` or `gate-check.js --fix` rewrites mechanically derivable mistakes (label casing, stem prefix, header, missing `(Recommended)`) in place and says what it changed; refuses only what needs judgement.
3. **Leave it.** The checks already catch these; the cost is small; say why the user's "每次" is or is not borne out by data.

## Background and constraints

- Today: `lib/render.js:674` tells the stage agent the format and to write with Write, then run `scripts/gate-check.js`; `hooks/gate-write.js` (PostToolUse on Write) and `hooks/gate.js` (PreToolUse AskUserQuestion) both validate via `readGate` in `lib/handoff.js` (~:219–:330, `BLOCK` regex :223, last block wins :496). Consumers of the block: `scripts/await.js` (prints `questions:`), the station gate page, `hooks/resume.js`, pre-answered gates (`eb2b6a52`), `scripts/drive.js`. History of format rules: `git log -- lib/handoff.js hooks/gate-write.js scripts/gate-check.js` (`50501780`, `fd0fdfd6`, `e66f5cab`, `92820ec8`, `ae98880c`).
- Note gate-write only hooks Write; the SBIR agent used Edit — does the Edit path get checked at all?
- How often does this happen? Readers may count refusals: grep stage-agent transcripts under `C:/Users/user/.claude/projects/*/*/subagents/` (read-only; do not dump them — count matches of the refusal strings `must read "Go to` and other `readGate` detail texts) and/or the number of `json gate` edits per handoff. A rough rate (refusals per gate over the last ~2 weeks) is enough; say how it was counted.
- Free text in the gate (question topic, descriptions) must stay the agent's own — the gate rule that the controller copies questions verbatim must still hold.
- Shell quoting: render.js warns "a shell can drop a `\\` from its JSON" — any script interface must not reintroduce that (stdin or a spec file, not argv JSON).
- Repo: `F:/ymlab/fankeel`; plugin install: `F:/ymlab/fankeel-dist`. Read-only: do not edit any file, in either repo or in SBIR.

## What counts as an answer

- A pick (1/2/3) with the refusal-rate figure and the deciding lines.
- If 1 or 2: the exact interface (command, input shape, which fields are derived vs supplied), files to touch, how the existing checks change, and what the stage-agent instruction text shrinks to. Say whether this should be the next task in this session after the current verify/land, or a TODO.
- Whether the SBIR file on disk is actually corrupted.

## Shape of the answer

The seven fields the judge agent defines, `ask human:` last, then `## 白話` (≤600 chars, 繁體中文), then `## Summary` in 繁體中文.

## Answer

pick: 3 — Leave the writer as is; file two small TODOs instead: report every gate-19 problem in one message (lib/handoff.js:286-315 returns only the first), and widen the gate-write hook matcher from `Write` to `Write|Edit` (.claude-plugin/plugin.json:61).
why: Over 14 days / 2,828 stage-agent transcripts the checker refused ~0.44–0.58 times per gate, but label/stem/header slips are 11 of 84 hook refusals (5 label, 4 stem, 2 header); 69 are option descriptions (bare TODO ids, sentences over 160 columns) — the agent's own words, which no script can write. So a writer or auto-fixer removes ~13% of refusals, costs a new script plus four instruction passages, and leaves the loop the user dislikes. The SBIR case took two Edit rounds because formatProblem stops at the first failing rule (:308 then :312), not because the format is hard; the on-disk file (design.md:17) is intact and parses. Edit is never hook-checked (matcher Write only), so the agent only learned of each slip from its own gate-check run.
would flip if: today's SBIR session transcript (not under C:/Users/user/.claude/projects, so uncounted) showed casing refusals on most of its gates → 2 (`gate-check.js --fix`); the user wants the agent never to type the fixed parts regardless of rate → 1.
unread: nothing — the brief's named paths were all read by a reader; today's SBIR session transcript was looked for and not found.
delegated: lib/handoff.js + lib/stages.js + lib/registry.js (sonnet); .claude-plugin/plugin.json + hooks/hooks.json + hooks/gate-write.js + hooks/gate.js + lib/guard.js + lib/hook.js + scripts/gate-check.js + lib/render.js:640-720 + agents/skills grep (sonnet); scripts/await.js + hooks/resume.js + scripts/drive.js + lib/gatereport.js + git log/show of 50501780 fd0fdfd6 e66f5cab 92820ec8 ae98880c eb2b6a52 (sonnet); transcripts under C:/Users/user/.claude/projects/*/ (opus, counts only); F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261105T131239/design.md + F:/ymlab/fankeel-dist/scripts/gate-check.js run (sonnet); agents/fankeel-brain.md + skills/*/SKILL.md + docs/90-agent/reference/* + tests/*gate*.test.js + tests/handoff.test.js (sonnet)
checklist: 1 readGate fixed parts and refusal strings (lib/handoff.js) — answered; 2 derivability from lib/stages.js + project — answered; 3 gate-write matcher Write-only — answered; 4 gate-write/gate.js refuse vs warn — answered; 5 gate-check.js flags — answered (no --fix/--write/stdin); 6 render.js:674 instruction text — answered (~1.6 KB, eye-estimated); 7 consumers all via readGate — answered; 8 history of the five commits — answered; 9 refusal rate — answered (rough, today's SBIR session excluded); 10 SBIR file corruption — answered (no); 11 other teaching text — answered; 12 tests covering fixed parts — answered
ask human: nothing

## 白話

建議先不要做「腳本代寫 gate」，改做兩個小修：一次把所有格式錯誤列出來、Edit 也讓 hook 檢查。
像考卷批改：現在的檢查員改到第一個錯就把考卷退回，第二個錯要等你改完再退一次——SBIR 那次改兩輪就是這樣，而不是格式太難。
翻了近兩週 2,828 份階段代理紀錄：平均每個 gate 被退 0.4–0.6 次，但大小寫、開頭句這類「腳本能代寫」的只佔退件的一成多；八成是選項說明寫了 TODO 編號或一句超過 160 欄——那是代理自己的話，腳本寫不了。
所以「每次」在資料上不成立；SBIR 那個檔案在硬碟上是完整的，只是終端機把中文折行顯示得像被截斷。

## Summary

### 題目的三個事實

1. **SBIR 檔案沒有損壞。** `F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261105T131239/design.md:17` 是一行完整 JSON，`JSON.parse` 通過，1 題 3 選項；`CSV（連 tlcaCsv.ts）與長說明；`、`"description":"next 設為「d`、`刪金額摘要` 都在，`暫停esign` 不存在。終端機顯示的「暫停esign」是第三選項說明 `next 設為「design 已定…` 被折行後的視覺假象。我親自讀了該行確認。SBIR 目錄不是 git repo，無法比對兩次 Edit 前後。

2. **退件率。** 讀者（opus）在 `C:/Users/user/.claude/projects/*/*/subagents/*.jsonl` 近 14 天 2,828 份紀錄（fankeel 1,757、SBIR 1,061，剔除 bench）內只計 tool result 中的字串：`gate ok`（scripts/gate-check.js:60）570 行 / 375 檔；`invalid at`（gate-check.js:54）216 行 / 122 檔；`no readable json gate block`（:53）33 行；hook 退件（hooks/gate-write.js:78）84 行 / 81 檔。比率 (216+33)/570 ≈ 0.44，加 hook 退件 ≈ 0.58（上限，兩者會重疊）。約三分之一的階段代理（122/375）至少被退一次。84 次 hook 退件的欄位：option description 69、label 5、question 4、header 2、report 2、options 1、next 1。說明欄的主因是裸 TODO 編號（lib/plain.js:79 `stands where its name should be`，491 行）與超過 160 欄（lib/plain.js:75，153 行）。大小寫類：`option one … must read` 7 行、`option two … must open` 14 行。主 session 紀錄裡的同類字串 4–27 行，多為貼文引用。`Edit` 帶 `json gate` 只有 2 行，`Write` 2,049 行——gate 幾乎都用 Write 寫。注意：今天的 SBIR session（task-20261105T131239）不在 projects/ 底下任何 SBIR 資料夾，我用 grep 證實它只出現在本 session 的紀錄，所以用戶當下看到的那個 session 沒被計入。

3. **哪些部分可機械推導。** lib/handoff.js:286-315 `formatProblem`：stem 正則 :290 `/^([A-Z][a-z]+) -> ([A-Z][a-z]+|收工) \| [^:]+ : \S/`，header 由 `gateHeader(from,to)` :281-284 推得，option one :305 `startsWith('Go to ' + stageWord(next))`，option two :311 `/^(Stay in|Back to) [A-Z][a-z]+\b/`；`(Recommended)` 完全沒檢查（startsWith 放行後綴）。下一階段由 lib/stages.js:563-568 `nextStage(name, route)` 給，專案名由 lib/registry.js:870-872 `projectOf`。所以 header、stem 前綴、兩個標籤、暫停選項、multiSelect 都能由 (stage, route, project) 推出；題目後半 `: <task>`、每個 description、開放決定選項、`next` 不能。

### 現行機制

- 指令文字：lib/render.js:672-674（約 1.6 KB，目測）含 `\\` 警告原句「Write the file with Write, never a shell: the Write hook checks the gate, and a shell can drop a `\\` from its JSON」；agents/fankeel-brain.md:218-232（約 1 KB，我讀過）；skills/fankeel-land/SKILL.md:255-258、skills/fankeel-survey/SKILL.md:395-399、skills/fankeel/SKILL.md:232-243（controller 側）。
- 檢查：hooks/gate-write.js 是 PostToolUse、matcher `"Write"`（.claude-plugin/plugin.json:61，我讀過），讀硬碟檔案而非 tool_input（:71），只印 additionalContext、永不阻擋（:18、:75-81）；hooks/gate.js 在 AskUserQuestion 前 deny（:413 等）；scripts/gate-check.js 只有 `--session`、`--root`（:11、:40），沒有 `--fix`/`--write`/stdin。
- 消費端全部經 `readGate`：scripts/await.js:231,233、hooks/resume.js:138、scripts/drive.js:195、lib/gatereport.js:267（我讀過）、hooks/gate.js:199,347、scripts/task.js:1195；eb2b6a52 未加原始解析。腳本產出的區塊只要過 readGate，對消費端零影響。
- lib/ 與 scripts/ 沒有任何 writeGate/replaceGate；readGate 取最後一個區塊（:496）。
- 規則史：92820ec8（10-29）gate-19 開始被檢查；ae98880c（10-29）防缺選項並在 prompt 教格式；fd0fdfd6（10-30）首字大寫、全大寫退；50501780（10-30）option one 只能 Go to NEXT 或 Back to 更早；e66f5cab（10-31）header 帶 move（用戶要求，Claude desktop 側欄顯示）。沒有一筆 commit 記錄是因代理寫錯而加的；docs/90-agent/todo/gate-19.md:14 說明是標準化決定。
- 測試：tests/gate-format.test.js:19-72、tests/handoff.test.js:56-508、tests/gate-check.test.js:47-105、tests/gate.test.js:56 涵蓋大小寫、stem、header、pause、multiSelect；沒有任何 write/fix 模式測試。

### 推到 pick 的理由

- 選項 1（腳本代寫）能消掉的只有 label/stem/header 那 11/84（13%）的退件；其餘 82% 是說明文字，代理照樣要寫 JSON spec（stdin 或檔案）再被退再改——迴圈不變，只是多了一支 ~150 行的 `gate.js`、spec 格式、四處指令文字改寫、測試。
- 選項 2（hook 自動改檔）：PostToolUse 改寫代理剛寫的檔案，會讓代理下一次 Edit 的 old_string 對不上；`gate-check --fix` 可行但為兩週 11 次退件加一個會寫檔的模式，不划算。
- 選項 3 加兩個 TODO 直指 SBIR 兩輪的真正原因：(a) `formatProblem`/`ruleProblem` 改為收集全部機械性問題再回傳（gate-check.js:54、gate-write.js:78 印全部）——SBIR 那次會變一輪；約 30 行加 tests/gate-format.test.js 一例，patch 版；(b) plugin.json:61 matcher 改 `Write|Edit`（gate-write 經 lib/guard.js:79-83 的 `targetOf` 取 file_path，Edit 也有 file_path，應可直接生效，需一個 tests/gate-write.test.js 案例）。兩者都不必是本 session 下一個 task——現在在另一個 task 的 verify；用 `todo.js new` 登記即可，若用戶要，合成一個 patch task 也只需一名 implementer。
- 若日後要做選項 1，介面建議：`node <plugin>/scripts/gate.js --session <id> --spec <spec.json> <handoff>`，spec 只含 `task`、`options[].description`（依序對 go/stay/pause）、`extra[]`（{label,description}）、`next`；腳本由 session 的 stage/route/project 推 header、stem、`Go to <Next> (Recommended)`、`Stay in <Stage>`、`暫停`、`multiSelect:false`，呼叫 readGate 驗證後取代最後一個 ```json gate 區塊；render.js:674 與 brain.md:218-232 縮成「寫 spec 檔，跑 gate.js，回傳路徑」。不用 argv JSON，避免 `\\` 問題。

### 沒查到的

- 今天 SBIR session 的紀錄（不在 projects/ 任何 SBIR 資料夾），所以「每次」在那個 session 內的真實頻率未知。
- render.js:672-674 位元組數是讀者目測，未量測。
- `targetOf` 對 Edit 輸入的行為只由 lib/guard.js:79-83 的讀者摘要推得，未實跑。
