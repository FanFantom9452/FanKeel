---
status: design-intent
task: survey 漏模組：分析怎麼補
judgement: docs/90-agent/judgements/2026-11-12-survey-module-miss.md
---

# survey 漏模組：量漏、鄰居對帳、分站裁切、survey 改 opus

做法由判決 85 定案（pick 加上使用者答「確定是 9 月下旬才開始」），這份只寫怎麼做。
先照這樣上線、看效果；八個任務裡有兩個以上還在漏，再找別的做法。

## 1. 量漏（survey-miss）

- `scripts/survey.js --miss --session <id>` 先印一行 `survey-miss: <n>` 或 `survey-miss: <n> — <路徑, …>`，exit 0；這一步只印，不擋。git 讀不到歷史時，這行改印 `survey-miss: unknown — git could not read history`，不印數字。有某段範圍 git 讀不到時，下面還會多一行 `not counted, git could not read: <範圍>`。
- 「真的改到」的來源是任務的 `claims`（registry 在每次 edit 落地時記下；`lib/render.js` 的 `claimsOf`）和 ledger 記下的 task／fix commit 範圍裡的檔案（每個範圍跑 `git diff --name-only`，寫計畫的那段範圍不算）兩者的聯集；沒有 ledger 就只用 claims，因為 Bash 寫的檔 claims 看不到。
- 同一份 checkout 裡，鄰居在已記錄範圍內的修改可能被算進來，這是接受的代價。
- 一個檔算漏，要同時符合四件事：在上述聯集裡；任務開始時已經存在（`git log --diff-filter=A` 的新增時間晚於 `started` 的不算）；survey.md 的 findings 列和 `modules:` 列都沒出現它；不在 `tests/`、`docs/90-agent/`、`docs/99-archive/`、`.fankeel/` 之下。
- design.md 的 `added at gate: <路徑>` 列（第 4 節）先扣掉；一列可以寫好幾個路徑，用逗號或空白隔開。
- audit 站的規則加一句：跑 `--miss`，把那一行原樣放進 audit 報告。audit.md 在換站時已經被歸檔成紀錄（`docs/90-agent/records/task-*/audit.md`），所以 land 不另外改。

## 2. 鄰居對帳（modules:）

- `scripts/survey.js --neighbours <path>...` 一次吃多個檔：`requireGraph`（`lib/requires.js:51`）只建一次，列出每個檔的直接 require 者，加上 `skills/`、`agents/`、`docs/01-guide/` 裡提到該檔檔名的 .md；最多 20 列，超出的合成 `+<n> more — not checked`。
- 輸出就是 `modules:` 草稿，每列預設 `not checked`：`- modules: <path> — not checked`。
- survey 報告模板加 `modules:` 區塊；survey brain 把每列改成 `touched`、`not touched — <一句理由>` 或留 `not checked`。120 字上限不算這些列。
- `--check-report`（`scripts/survey.js:612`）多一項：對報告 findings 列的路徑重跑鄰居清單，清單上每個路徑都要在 `modules:` 有一列，缺列就 exit 1，survey gate 照現有的 gate-check 擋下。
- `--affected` 單檔模式保留不動。

## 3. 分站裁切

- `context.js add` 在行尾蓋上加入時的站名：`- <fact> — <path:line> @ <sha> [<stage>]`。站名取自 registry 的 `stage`，不用 agent 自己填。
- 沒有站名的舊行照現在的做法，各站都給，等它自然被 CAP 擠掉。
- `scripts/context.js` 匯出一個 `slice(entries, { stage, paths })`：留下的行要符合下列其中一項：站名是這一站自己的；站名在這一站的上游表裡（design ← survey；plan ← survey, design；verify ← build；survey、build、audit、land 不收上游）；行的路徑在 `paths` 裡；沒有站名。
- 各站的上限（位元組，超過時先丟最舊的行，並寫出檔案路徑讓 agent 自己開）：survey 2,000、design 2,000、plan 1,200、build 600、verify 800、audit 600、land 200。
- 三個注入點都改成呼叫 `slice`：`lib/render.js` 的 brain brief（:701）與一般 subagent brief（:964），`paths` 是任務的 claims；`scripts/ledger.js` 的 `prefix()`（:487-519），`paths` 是這一組的 `Files:`。
- 主 session（controller）不拿這些行：hook 現在只印 `facts: <path> (<n>)`，保持不變。

## 4. design 報告的 `added at gate:`

- design 站 gate 之後，使用者的回答讓範圍變大時，design.md 對每個新加的既有檔寫一列 `added at gate: <path>`。
- 寫在 `skills/fankeel-design/SKILL.md` 的 gate 段，不加進 `lib/stages.js` 的 design 規則。

## 5. survey 改用 opus

- `lib/stages.js:791` 的 `['design', 'plan']` 加上 `'survey'`。`agents/fankeel-brain.md:5` 的 `model: sonnet` 不動，其他站的 brain 仍是 sonnet。

## 6. 規則預算測試擴到七站

- `tests/stages.test.js:1239` 的 `['verify','land']` 改成全部七站。survey 規則多約 150 bytes（736 → 約 886／2,760），audit 多約 100（479 → 約 579／2,790）。

## Testing

- `tests/survey-miss.test.js`：用 fixture 做出一個任務（claims、survey.md、design.md、臨時 git repo），斷言四個條件各自擋掉一種檔，`added at gate:` 會被扣掉。用判決 84 的例三（`skills/fankeel-land/SKILL.md`、`docs/01-guide/what-runs.md`）當資料形狀。
- `tests/survey-neighbours.test.js`：多檔一次、.md 提及、20 列上限加 `+n more`；`--check-report` 缺一列時 exit 1。
- `tests/context-slice.test.js`：站名戳記、舊行無站名、上游表、`paths` 命中、各站上限丟最舊。
- `tests/stages.test.js`：七站預算迴圈；survey 的 dispatch 規則含 `model: opus`。
- 現有的 `tests/context-budget.test.js`、`tests/survey-affected.test.js` 照樣過。

## Docs

- `skills/fankeel-survey/SKILL.md`（步驟加 `--neighbours`、模板加 `modules:`）、`skills/fankeel-audit/SKILL.md`（`--miss`）、`skills/fankeel-design/SKILL.md`（`added at gate:`）。
- `docs/90-agent/reference/subagents.md:815` 的 context.md 一節改寫成分站裁切。
- `docs/01-guide/design.md:63` 的「記事實」列補上站名戳記。

## 怎麼看效果

鄰居對帳上線後依序過 audit 的 8 個任務，數 `survey-miss` 不是 0 的有幾個（已扣掉 `added at gate:`）。2 個以上就算效果不好，另找做法。
