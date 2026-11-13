---
status: design-intent
last_verified: 2026-11-13
---

# Gate 一次寫對 — plan 索引

**Spec:** [2026-11-13-gate-first-try-design.md](2026-11-13-gate-first-try-design.md)

這份設計跨三層：程式庫的新函式（A 組）、`hooks/gate.js` 與注入給 controller 的提示（B 組）、注入規則、說明文件與發版（C 組）。全部寫成一份會超過三個任務，所以照 fankeel-plan 的拆組規則切成三組，各組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。任務編號跨組連號：A 是 Task 1-3，B 是 Task 4-6，C 是 Task 7-9。設計 §0 是 design 階段的實測紀錄，不是要做的事，所以沒有組認領它。

設計留下的未驗證項（四行接進題目後，重問比對、answer 檔、監控站代答、preanswer、gate.away 離開題會不會失準）在 plan 階段查過，結論寫在這裡，因為三組都要照它做：

- `hooks/resume.js:209` 寫 answer 檔用的是 `tool_response`，所以 key 是改寫後的題目句（含四行）；`answersGate` 只比題數與選項數，不受影響。
- `lib/handoff.js:186` `answeredOf` 直接拿 answers 的 key 當 `question`；`hooks/gate.js:107` `repeatOf` 用 `charOverlap(text, a.question) > 0.8`，比值除以較長的一邊，所以題目句後面多四行（約兩百字）時，同一題重問會掉到 0.8 以下，判斷「已經問過」會漏。處理：`answeredOf` 回傳前用 `stripPlain` 剝掉四行（A 組），`repeatOf` 也先剝掉被問題目的四行（B 組）。
- `hooks/gate.js:198` preanswer、`:226` handover 與監控站代答都以 `questions[0].question` 當 key；`scripts/station.js:1324` 要求 key 等於 pending 檔的題目句。處理：hook 先算出最後要送的題目（含四行），pending 檔寫這份，preanswer 的 answers 也以這份的題目句為 key（B 組）。handover 只管非 stage gate 的題目，不會接四行，不受影響。
- gate.away 的離開題（`AWAY_QUESTION`）接在最後要送的題目後面；`hooks/resume.js:68` 以 header 找它，不受影響（B 組）。
- `lib/gates.js:69` 與 `lib/replay.js:126` 從 transcript 讀 `answers[q.question]`，`q` 來自 tool_use 的輸入。tool_use 記的是 model 原本的題目還是改寫版，沒有實測過；兩種都要能對上，所以改用 `answerKeyed`，題目句剝掉四行後相等也算（A 組）。
- `gate-2`（同一份 gate 回答後原封不動再問）比的是 `hashOf`；hook 改成對「代送前的題目」（不含四行）算 hash，開 gate 時存的和比對時算的是同一份（B 組）。
- 除了 `lib/stages.js`，還有三處叫 controller 自己印四行：`scripts/await.js:225`（注入 `plain — print these lines as written, above the gate:`）、`agents/fankeel-brain.md:192`、`docs/90-agent/reference/subagents.md:626`（說 gate.js 只驗證不代送）。三處都由 B 組的 Task 6 改。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/hook.js` `intercept` | A | B | `intercept(rule: string\|null, decision: string, extra?: { reason?: string, digest?: string, fixed?: boolean }) → boolean`；`extra.fixed === true` 時那一列多一個 `fixed: true`，否則沒有這個欄位 |
| `gate-pass` 列 | B | A, C | B 在 stage gate（`isGate` 或 `backGate`）放行時呼叫 `intercept('gate-pass', 'pass', { digest: <第一題代送前的題目句>, fixed: <有做機械修正或代送時 true> })`，受控站與非受控站都記，受控站上不是抄檔案的 stage gate 也記（沒有四行可接時照樣記）；列的 `hook` 是 `gate`，`decision` 是 `pass` |
| `lib/intercepts.js` `summary` | A | B, C | `summary(root, opts) → { total, byRule, recent, gates: { n: number, firstTry: number } }`；`decision === 'pass'` 的列不進 `total`、`byRule`、`recent`；`gates.n` 是 pass 列數，`firstTry` 是其中「同 session、同 stage，自上一筆 pass 以來沒有 `hook === 'gate'` 且 `decision === 'deny'` 的列」的筆數；ENOENT 與 error 兩種回傳也帶 `gates: { n: 0, firstTry: 0 }` |
| `scripts/sessions.js` | A | C | `--intercepts` 最後多印一行 `stage gates <N>, first try <M> (<P>%)`，`P = Math.round(100 * M / N)`，只在 `N > 0` 時印；`total` 為 0 但 `N > 0` 時只印這一行，不印 `沒有攔截`；`--since`／`--until`（YYYY-MM-DD）照舊限定日期範圍 |
| `lib/plain.js` `withPlain` | A | B | `withPlain(question: string, plain: object) → string`：回傳 `question + '\n\n' + plainLines(plain)`；`plainPrinted(question, plain)` 為真，或 `plain` 四個欄位有一個不是非空字串時，原樣回傳 `question` |
| `lib/plain.js` `stripPlain` | A | A, B | `stripPlain(text: string) → string`：找第一個 `\n\n`，其後下一行以 `做了什麼：` 或 `Done: ` 開頭時，從那個 `\n\n` 起剪到結尾；找不到就原樣回傳；不是字串回傳 `''` |
| `lib/plain.js` `PLAIN_RULE` | A | B, C | 字面（217 字；C 組量過，`lib/render.js:257` 把它接進每個非受控 stage 區塊，`tests/render.test.js:579` 的字數上限只容得下 230 字以內）：``Every gate: write `plain` in its `json gate` block, one line each opening 做了什麼：/結果：/要你決定：/還沒驗過或有風險：; hooks/gate.js shows it. Subject beside verb; no living verbs on things; keep 因為/所以; no abstract verb for a sentence.`` |
| `lib/handoff.js` `fixGate` | A | B | `fixGate(questions: object[], next: string\|null, route: string[]) → { questions: object[], fixed: string[] }`：深拷貝，不改輸入；第一題的題目句符合 gate-19 開頭 `<This> -> <Next> \|` 時，`header` 換成 `gateHeader(This, Next)`；option one 的 label 不分大小寫等於 `Go to <next>` 或 `Back to <route 上 This 之前的一站>` 開頭、但大小寫不對時，那段開頭換成 `Go to ` + `stageWord(next)`（或 `Back to ` + `stageWord(站)`），其餘字不動；`fixed` 列出改過的欄位路徑，只會是 `questions[0].header`、`questions[0].options[0].label`；輸入不是陣列或沒有第一題時回傳 `{ questions, fixed: [] }` |
| `lib/handoff.js` `answeredOf` | A | B | 形狀不變（`{ stage, question, answer, stale, lead }[]`），但 `question` 是 `stripPlain(answers 的 key)`，`lead` 用剝過的句子比 |
| `tests/gate.test.js` `reaskRoot` | B | A | A 只讀它（`tests/gate.test.js:590-600`）照抄 task 目錄與 answer 檔的擺法，不改它 |
| `tests/gate-plain.test.js` 的規則測試 | B | C | B 刪掉 `tests/gate-plain.test.js` 裡斷言 controller block 印 `plain` 的兩行（`/\`plain\` lines printed above/` 與 `block.template` 含 `plain`），C 改 `lib/stages.js:796` 與 `CONTROL_TEMPLATE` 後在 `tests/stages.test.js` 自己斷言新字面 |
| `hooks/gate.js` 的行為 | B | C | C 只讀它，核對文件句子：stage gate 放行時四行由 `updatedInput` 接在 `questions[0].question` 下方；header 與 option one 大小寫由 `fixGate` 修正後代送；受控站抄走樣改以檔案的 `questions` 代送；退件一次列完；放行記 `gate-pass` 列 |

## 組

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A lib | [2026-11-13-gate-first-try-a-lib.md](2026-11-13-gate-first-try-a-lib.md) | §1、§2、§4 | `lib/hook.js`, `lib/intercepts.js`, `scripts/sessions.js`, `lib/plain.js`, `lib/gates.js`, `lib/replay.js`, `lib/handoff.js`, `tests/intercepts.test.js`, `tests/sessions-intercepts.test.js`, `tests/plain-stem.test.js`, `tests/gate-fix.test.js` | 420 | `intercept` 的 `fixed`、`summary().gates`、`withPlain`、`stripPlain`、`PLAIN_RULE`、`fixGate`、`answeredOf` 剝四行 | none |
| B hook | [2026-11-13-gate-first-try-b-hook.md](2026-11-13-gate-first-try-b-hook.md) | §1、§2、§3、§4 | `hooks/gate.js`, `scripts/await.js`, `agents/fankeel-brain.md`, `docs/90-agent/reference/subagents.md`, `tests/gate-plain.test.js`, `tests/gate-format.test.js`, `tests/gate.test.js`, `tests/gate-preanswer.test.js`, `tests/gate-handover.test.js`, `tests/gate-report.test.js`, `tests/gate-batch.test.js`, `tests/gate-patrol.test.js`, `tests/away-sim.test.js`, `tests/await.test.js` | 680 | `gate-pass` 列；`tests/gate-plain.test.js` 不再斷言 controller 印四行 | A |
| C rules | [2026-11-13-gate-first-try-c-rules.md](2026-11-13-gate-first-try-c-rules.md) | §1、§2、成功標準 | `lib/stages.js`, `lib/render.js`, `docs/02-architecture/layout.md`, `docs/02-architecture/pipeline.md`, `tests/stages.test.js`, `tests/render.test.js`, `tests/render-machine.test.js`, `tests/render-approval.test.js`, `tests/pipeline-doc.test.js`, `skills/`, `docs/90-agent/reference/enforcement.md`, `docs/90-agent/reference/plain-language.md`, `package.json`, `.claude-plugin/plugin.json`, `docs/90-agent/todo/` | 260 | `{{NEXT_LABEL}}` 注入、文件、`0.217.0`、Watch TODO | B |

build order: A, then B, then C

A 先做，因為 B 呼叫 A 的全部新函式。B 接著做，因為 C 改 controller 規則字面時，B 必須已經刪掉 `tests/gate-plain.test.js` 裡斷言舊字面的那兩行。C 最後做，因為它的最後一個任務要 bump 版本（`node scripts/version.js 0.217.0` 會改每個 `skills/*/SKILL.md` 的 frontmatter），並用 `todo.js new` 記一條 Watch TODO。`.fankeel/map.md` 是 `scripts/map.js` 從 `docs/02-architecture/layout.md` 產生的（`.fankeel/.gitignore:2` 忽略它），所以設計檔案表的 `.fankeel/map.md:55` 由 C 改 `layout.md` 那一行。
