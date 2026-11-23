---
status: design-intent
task: task-20261123T160542
---

# 換手對回上游 — D skills Implementation Plan

**Goal:** 把 A 組的 `upstream.js` 接進四份文字：照判決開 TODO 時帶 `--from` 並冷讀兩輪（ask skill 與 todo-writer），design gate 前冷讀一輪並寫 `upstream:` 行，verify 的需求改對判決與原話、報告多一張上游表、adversary 多讀上游。
**Architecture:** 只改 skill 與 agent 的文字，不改程式碼。每段新文字用的指令與印出的行照 index `## 共用介面` 逐字寫（`upstream.js sources`、`brief`、`tally`、`todo.js new --from`、`upstream:` 行、`| 上游 path:行 | 證據 |` 表頭）。三個 task 各改不同檔，可同時派出；每個 task 的檢查是一支 `node -e` 字串比對（改前紅、改後綠）加上已有的 skill 測試。
**Tech Stack:** Node ≥ 22.13（`package.json` engines），`node --test`；沒有新依賴。
**Spec:** [2026-11-24-handoff-upstream-design.md](2026-11-24-handoff-upstream-design.md)
**Planned at:** 3694bbd92

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`：skill 保持薄（`CONTRIBUTING.md` Skills 列）；版本號只由 `scripts/version.js` 改，不手改任何 `version:` 行。
- 每份 SKILL.md 有自己的位元組上限（`tests/skill-size.test.js` 的 `CAPS`）：`fankeel-ask` 9800（現 9795）、`fankeel-design` 20700（現 20697）、`fankeel-verify` 19500（現 19315）。這組三份都會超過；`tests/skill-size.test.js` 不歸這組，見 `2026-11-24-handoff-upstream-d-skills-notes.md` 第 1 節。新文字只寫計畫給的字，不多加。
- `skills/registry.json` 由 `scripts/stage-registry.js` 產生，讀的是 `lib/stages.js` 注入的規則大小與各 SKILL.md 的 `**Done when**` 句（`lib/stage-registry.js:93-102`）。這組不改任何 `**Done when**` 句，所以不必重產 registry；`tests/stage-registry.test.js` 保持綠。
- 不碰 `lib/stages.js`、`hooks/gate.js`、`lib/stagegate.js`、`docs/90-agent/reference/enforcement.md`（鄰居 session `ac20971e` 正在改，index 第 41 行）。
- 已被測試鎖住、不改的字：verify 的 `` `## Security` lens ``（`tests/agents.test.js:96`）、`scripts/lenses.js`、`` `## Silent failure` lens ``、`` `## Comment` lens ``（`:312-314`）、`` `## Verify` mode ``、`not one per row`（`:375-376`）、`a mutation goes to `fankeel:fankeel-mutator` with `isolation: "worktree"`, so it runs beside the others`（`tests/brief.test.js:933`）、`where the host opens it`（`tests/skills.test.js:791`）；ask 的 `checklist`（`tests/agents.test.js:194`）、`effort: xhigh`、`ultrathink`（`:648-649`）；todo-writer 的 `node <plugin>/scripts/todo.js list --root <root>`、`node <plugin>/scripts/todo.js new --root <root>`、`` `filed: <id>` ``、`` `dup: <id>` ``、`` `refused: <why>` ``、`` `found:` ``、`` `foundGaps` ``（`tests/agents.test.js:672-674`）。
- `upstream.js` 的介面是 A 組的（index `## 共用介面`）：`sources (--todo <id>... | --session <id>)` 印 `judgement <path> <n>`、`words <path>:<from>-<to>`、`index <path>` 或 `upstream: none`；`brief --upstream <file>[:<from>-<to>]... --product <file> --out <path>` 印 `brief: <path>`；`tally <reply-file> --upstream <file>[:<from>-<to>]...` 印 `cold read: <n> MISSING, <m> CHANGED, <k> bad cite`。`<file>:<from>-<to>` 只把那幾行當上游（index 列「`--upstream` 的範圍寫法」）。所以 ask 與 design 的冷讀把 `sources` 印的每個 `judgement <path>` 與每個 `words <path>:<from>-<to>` 都傳給 `brief --upstream` 與 `tally --upstream`，兩邊同一份清單；從不傳整份 TODO（它是索引，轉述不是規定）。skill 文字寫成 `node <plugin>/scripts/upstream.js …`，與其他 skill 寫 script 的方式一樣。
- `todo.js new --from` 是 B 組的：可重複，有 MISSING 時印每筆 `MISSING: <path>:<line> 「<keyword>」`、刪掉剛寫的檔、exit 1。
- 離開 design／verify 的拒絕是 C 組的：design.md 一行以 `upstream: ` 開頭，含 `cold read: <n> MISSING, <m> CHANGED` 與 ` — <reply 路徑>`；verify 報告要有表頭 `| 上游 path:行 | 證據 |`。skill 文字照這兩個形狀寫。
- reader（`agents/fankeel-reader.md`）沒有 Write：它的回覆由主控存成檔。ask 的檔放 `.fankeel/build/ask/`（`hooks/guard.js:97` `asksBrief` 放行），design 的放 `.fankeel/build/task-<started>/`。
- 指令都在 worktree 根目錄 `F:/ymlab/fankeel/.fankeel/worktrees/3afce359` 下跑。dispatch 的 implementer 只跑自己的檢查指令，不跑全套。

## Risks

- `tests/skill-size.test.js` 沒被調高時，三個 task 的最後一步都會紅 — Task 1、2、3 — 最後一步先跑 `node scripts/input-check.js --skills` 看實測；只有 `skill-size` 那一條紅、其他綠時，照常回 DONE，並在回報寫一行 `skill-size: <skill> <bytes>`；上限由 E 組（`2026-11-24-handoff-upstream-e-caps.md`）在 D 組之後調高，不刪別段文字湊位元組。
- A 組若在 build 時把 `upstream.js` 的子指令或印出的行改了，skill 文字就和 script 對不上 — Task 1、2、3 — 第 1 步先讀 index `## 共用介面` 的四列 `scripts/upstream.js …` 與「`--upstream` 的範圍寫法」列，和本計畫 Global Constraints 那行逐字比；不同就停，回 `blocked: 共用介面 changed`。
- 插入點的原文若在 planned-at 之後被改過，Edit 的錨點對不上 — Task 1、2、3 — 每個 task 第 2 步先確認錨點那句逐字還在。

## Task 1: 照判決開 TODO 帶 `--from` 並冷讀兩輪（ask skill 與 todo-writer）

**Files:**
- Modify: `skills/fankeel-ask/SKILL.md` — 這份 skill 沒有「照判決開 TODO」那一步（四步是寫 brief、派判官、記錄、說結果繼續）；新段落放進第 4 步（:138-141）裡、`## When it is worth the money` 之前，當成 spec「照判決開 TODO 那一步」的替代，文字寫成不論 session 在哪一步，只要照判決開 TODO 就適用
- Modify: `agents/fankeel-todo-writer.md` — Job 第 3 步 `ready`／`decision` 那段（:43-45）之後加一段 `--from`
- Read: `docs/90-agent/plans/2026-11-24-handoff-upstream-index.md` — `## 共用介面` 的 `scripts/upstream.js sources`、`brief`、`tally`、「`--upstream` 的範圍寫法」、`todo.js new --from` 五列
- Read: `tests/skill-size.test.js` — `fankeel-ask` 的上限 9800
- Read: `tests/agents.test.js` — :192-194、:646-650、:666-675 鎖住的字

**Interfaces:**
- Consumes: `node scripts/upstream.js sources --todo <id>`、`node scripts/upstream.js brief --upstream <file>[:<from>-<to>]... --product <file> --out <path>`、`node scripts/upstream.js tally <reply-file> --upstream <file>[:<from>-<to>]...`、`--upstream` 的範圍寫法（A）；`node scripts/todo.js new ... --from <判決路徑>`（B）
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — 文字由計畫給齊，照抄加字串檢查。

1. 讀 index 的 `## 共用介面`，確認 `scripts/upstream.js sources`、`brief`、`tally`、「`--upstream` 的範圍寫法」、`scripts/todo.js new --from` 五列和 Global Constraints 寫的一樣。然後跑這支檢查，看它紅（兩份檔都還沒有新字）：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && node -e '
const fs = require("fs");
const flat = (f) => fs.readFileSync(f, "utf8").replace(/\s+/g, " ");
const want = {
  "skills/fankeel-ask/SKILL.md": [
    "**Whenever a TODO is opened from a judgement**, at whichever step, it goes through `todo.js new` with `--from <judgement path>`, once per judgement",
    "node <plugin>/scripts/upstream.js sources --todo <id>",
    "pass every `judgement <path>` and every `words <path>:<from>-<to>` it prints, never the whole TODO (it is an index), as the `--upstream` list of both:",
    "node <plugin>/scripts/upstream.js brief --upstream <each> --product <entry> --out .fankeel/build/ask/<n>-<slug>-coldread-<r>.md",
    "one `fankeel:fankeel-reader` on sonnet",
    "`upstream.js tally <reply> --upstream <each>`",
    "stop at all zeros or after two rounds",
    "The last `cold read:` line goes in the commit message.",
  ],
  "agents/fankeel-todo-writer.md": [
    "When the problem cites a judgement (a `judgements/*.md` path), add `--from <that path>` to `todo.js new`, once per judgement.",
    "Each `MISSING: <path>:<line> 「<keyword>」` it prints",
  ],
};
let bad = 0;
for (const [f, ws] of Object.entries(want)) for (const w of ws) if (!flat(f).includes(w)) { console.log("missing in " + f + ": " + w); bad++; }
console.log(bad ? bad + " missing" : "task 1: ok");
process.exit(bad ? 1 : 0);'
```

   預期：印出 10 行 `missing in …` 與 `10 missing`，exit 1。

2. 確認錨點還在：`skills/fankeel-ask/SKILL.md` 第 4 步最後一句是 `Carry on in this same turn: the stage's own work follows the reply.`，下一個標題是 `## When it is worth the money`；`agents/fankeel-todo-writer.md` 第 3 步有一段結尾是 `` `todo.js new` refuses a bare one. ``。任一句不在就停，回 `blocked: anchor moved`。

3. 在 `skills/fankeel-ask/SKILL.md`，`Carry on in this same turn: the stage's own work follows the reply.` 那一行之後空一行，加入下面這段（三個空格縮排，留在第 4 步裡），再空一行接 `## When it is worth the money`。ask skill 沒有「照判決開 TODO」的一步，這段就是 spec 那一步的替代；開頭寫「Whenever … at whichever step」，所以不論 session 在第幾步、是不是判官剛回答完，照判決開 TODO 都走這段：

```md
   **Whenever a TODO is opened from a judgement**, at whichever step, it goes
   through `todo.js new` with `--from <judgement path>`, once per judgement;
   each `MISSING:` it prints is a rule the entry left out — add it and run
   again. Then cold-read it. Run `node <plugin>/scripts/upstream.js sources --todo <id>`
   and pass every `judgement <path>` and every `words <path>:<from>-<to>` it
   prints, never the whole TODO (it is an index), as the `--upstream` list of both:
   `node <plugin>/scripts/upstream.js brief --upstream <each> --product <entry> --out .fankeel/build/ask/<n>-<slug>-coldread-<r>.md`,
   one `fankeel:fankeel-reader` on sonnet with that file, its reply saved
   beside it as `-reply-<r>.md`, then `upstream.js tally <reply> --upstream <each>`.
   Fix every MISSING and CHANGED and send a second reader; stop at all zeros
   or after two rounds. The last `cold read:` line goes in the commit message.
```

4. 在 `agents/fankeel-todo-writer.md`，Job 第 3 步結尾 `` `todo.js new` refuses a bare one. `` 那一行之後空一行，加入（三個空格縮排，留在第 3 步裡）：

```md
   When the problem cites a judgement (a `judgements/*.md` path), add
   `--from <that path>` to `todo.js new`, once per judgement. Each
   `MISSING: <path>:<line> 「<keyword>」` it prints is a rule the body left
   out: put it in the body, citing that `path:line`, and run it once more.
```

5. 再跑第 1 步的檢查，預期 `task 1: ok`、exit 0。然後跑已有的測試與實測大小：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && node --test tests/agents.test.js tests/skills.test.js tests/skill-size.test.js && node scripts/input-check.js --skills
```

   `agents`、`skills` 兩檔要綠。`skill-size` 若只因 `fankeel-ask is <n> bytes, cap 9800` 紅，照 Risks 第一條照常 DONE，回報寫 `skill-size: fankeel-ask <n>`，不刪別段。

6. Commit：`skills/fankeel-ask/SKILL.md`、`agents/fankeel-todo-writer.md`，訊息 `feat(ask): TODO from a judgement carries --from and a two-round cold read`。

## Task 2: design gate 前對上游冷讀一輪並寫 `upstream:` 行

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — `### 8. Self-review, then a person reads it` 的清單（:297-302）加第 7 項
- Read: `docs/90-agent/plans/2026-11-24-handoff-upstream-index.md` — `## 共用介面` 的 `scripts/upstream.js sources`、`brief`、`tally`、「`--upstream` 的範圍寫法」與 `design.md 的 upstream: 行` 五列
- Read: `tests/skill-size.test.js` — `fankeel-design` 的上限 20700

**Interfaces:**
- Consumes: `node scripts/upstream.js sources (--todo <id>... | --session <id>) [--root <dir>]`、`node scripts/upstream.js brief --upstream <file>[:<from>-<to>]... --product <file> --out <path>`、`node scripts/upstream.js tally <reply-file> --upstream <file>[:<from>-<to>]...`、`--upstream` 的範圍寫法（A）；design.md 的 `upstream:` 行形狀（C）
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — 文字由計畫給齊，照抄加字串檢查。

1. 讀 index 的 `## 共用介面`，確認上面五列和 Global Constraints 寫的一樣。跑這支檢查，看它紅：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && node -e '
const t = require("fs").readFileSync("skills/fankeel-design/SKILL.md", "utf8").replace(/\s+/g, " ");
const want = [
  "7. **Upstream** — where `node <plugin>/scripts/upstream.js sources --session <id>` prints a `judgement` or a `words` line (any upstream, not only a judgement)",
  "pass every `judgement <path>` and every `words <path>:<from>-<to>` it prints, never the whole TODO (it is an index), as the `--upstream` list of both",
  "`upstream.js brief --upstream <each> --product <the spec, else design.md> --out .fankeel/build/task-<started>/design-coldread-1-brief.md`",
  "its reply saved as `design-coldread-1.md` beside it",
  "`upstream.js tally <reply> --upstream <each>`",
  "Above the gate block write `upstream: <its cold read: line> — <reply path>`",
  "each MISSING or CHANGED left gets a line: fixed, or not done and why.",
];
const miss = want.filter((w) => !t.includes(w));
for (const w of miss) console.log("missing: " + w);
console.log(miss.length ? miss.length + " missing" : "task 2: ok");
process.exit(miss.length ? 1 : 0);'
```

   預期：`7 missing`，exit 1。

2. 確認錨點：`skills/fankeel-design/SKILL.md` 第 8 節清單最後一項以 `6. **Use** — for front-end work the` 開頭，下一段是 `Then ask the user to read it, and wait.`。不在就停，回 `blocked: anchor moved`。

3. 在 `skills/fankeel-design/SKILL.md`，第 6 項那一行（`6. **Use** — …stated trade-off.`）之後、`Then ask the user to read it, and wait.` 前的空行之前，加入一行。觸發條件是 `sources` 印出任何 `judgement` 或 `words` 行（也就是沒印 `upstream: none`、也不只有 `index` 行），只有原話沒有判決也要冷讀：

```md
7. **Upstream** — where `node <plugin>/scripts/upstream.js sources --session <id>` prints a `judgement` or a `words` line (any upstream, not only a judgement): pass every `judgement <path>` and every `words <path>:<from>-<to>` it prints, never the whole TODO (it is an index), as the `--upstream` list of both `upstream.js brief --upstream <each> --product <the spec, else design.md> --out .fankeel/build/task-<started>/design-coldread-1-brief.md` and, after one `fankeel:fankeel-reader` with it, its reply saved as `design-coldread-1.md` beside it, `upstream.js tally <reply> --upstream <each>`. Above the gate block write `upstream: <its cold read: line> — <reply path>`; each MISSING or CHANGED left gets a line: fixed, or not done and why.
```

4. 再跑第 1 步的檢查，預期 `task 2: ok`。然後：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && node --test tests/skills.test.js tests/design-guide.test.js tests/design-direction.test.js tests/board-docs.test.js tests/stage-registry.test.js tests/skill-size.test.js && node scripts/input-check.js --skills
```

   前五檔要綠。`skill-size` 若只因 `fankeel-design is <n> bytes, cap 20700` 紅，照常 DONE，回報寫 `skill-size: fankeel-design <n>`。

5. Commit：`skills/fankeel-design/SKILL.md`，訊息 `feat(design): cold-read the design against its upstream before the gate`。

## Task 3: verify 的需求對判決與原話、上游表、adversary 讀上游

**Files:**
- Modify: `skills/fankeel-verify/SKILL.md` — :60 的 `Requirements met` 列換掉；:63-67 那段之後加 `**The upstream table.**` 段；`## The adversary` 的 :251-257 那段之後加一段
- Read: `docs/90-agent/plans/2026-11-24-handoff-upstream-index.md` — `## 共用介面` 的 `scripts/upstream.js sources` 與 `verify 報告的上游表` 兩列
- Read: `tests/skill-size.test.js` — `fankeel-verify` 的上限 19500
- Read: `tests/agents.test.js` — :95-96、:311-314、:374-376 鎖住的字

**Interfaces:**
- Consumes: `node scripts/upstream.js sources (--todo <id>... | --session <id>) [--root <dir>]`（A）；verify 報告表頭 `| 上游 path:行 | 證據 |`（C）
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — 文字由計畫給齊，照抄加字串檢查。

1. 讀 index 的 `## 共用介面`，確認兩列和 Global Constraints 一樣。跑這支檢查，看它紅：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && node -e '
const t = require("fs").readFileSync("skills/fankeel-verify/SKILL.md", "utf8").replace(/\s+/g, " ");
const want = [
  "| Requirements met | line by line against the judgements and user\x27s words `upstream.js sources --session <id>` prints; the plan and TODO only as reference | tests passing, the plan alone |",
  "**The upstream table.** Where `sources` prints a `judgement` line, the report carries a table headed `| 上游 path:行 | 證據 |`",
  "one row per rule in each judgement and per sentence of the user\x27s words",
  "`task.js stage` refuses to leave verify without that header.",
  "the brief also names every `judgement` and `words` path and asks where what was built does not match them",
];
const gone = "| Requirements met | line by line against the plan | tests passing |";
const miss = want.filter((w) => !t.includes(w));
for (const w of miss) console.log("missing: " + w);
if (t.includes(gone)) console.log("still there: " + gone);
const bad = miss.length + (t.includes(gone) ? 1 : 0);
console.log(bad ? bad + " wrong" : "task 3: ok");
process.exit(bad ? 1 : 0);'
```

   預期：`6 wrong`，exit 1。

2. 確認錨點：:60 是 `| Requirements met | line by line against the plan | tests passing |`；:63-67 那段以 `A figure here has broken three ways` 開頭、以 `description of what it should have said.` 結尾；`## The adversary` 裡有一段以 `It gets **paths, never a paste**` 開頭、以 `a defeated row like any other.` 結尾（`like any other.` 在下一行）。不在就停，回 `blocked: anchor moved`。

3. 在 `skills/fankeel-verify/SKILL.md`，把 :60 那一列整列換成：

```md
| Requirements met | line by line against the judgements and user's words `upstream.js sources --session <id>` prints; the plan and TODO only as reference | tests passing, the plan alone |
```

4. 在 `skills/fankeel-verify/SKILL.md`，`description of what it should have said.` 那一行之後空一行，加入這段（後面空一行接 `## Always run: build, test and lint`）：

```md
**The upstream table.** Where `sources` prints a `judgement` line, the report
carries a table headed `| 上游 path:行 | 證據 |`: one row per rule in each
judgement and per sentence of the user's words, the evidence beside it.
`task.js stage` refuses to leave verify without that header.
```

5. 在 `skills/fankeel-verify/SKILL.md` 的 `## The adversary` 裡以 `like any other.` 結尾的那段之後空一行，加入這段（後面空一行接 `Before dispatching, run`）：

```md
Where `sources` printed upstream, the brief also names every `judgement`
and `words` path and asks where what was built does not match them; each
mismatch is a defeated row.
```

6. 再跑第 1 步的檢查，預期 `task 3: ok`。然後：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && node --test tests/agents.test.js tests/skills.test.js tests/brief.test.js tests/blast-skill.test.js tests/stage-registry.test.js tests/skill-size.test.js && node scripts/input-check.js --skills
```

   前五檔要綠。`skill-size` 若只因 `fankeel-verify is <n> bytes, cap 19500` 紅，照常 DONE，回報寫 `skill-size: fankeel-verify <n>`。

7. Commit：`skills/fankeel-verify/SKILL.md`，訊息 `feat(verify): requirements against the upstream, the upstream table, an adversary that reads it`。

## Coverage

| promise | task |
|---|---|
| `skills/fankeel-ask/SKILL.md` 在「照判決開 TODO」那一步寫明：開 TODO 時帶 `--from`；寫好後用 §3 的 `brief` 派一位 `fankeel:fankeel-reader`（sonnet）冷讀，補完 MISSING／CHANGED 再派第二位，直到 `tally` 為 0 或兩輪；最後一輪的 `cold read:` 行寫進 commit 訊息。（ask skill 沒有「照判決開 TODO」那一步：段落放進第 4 步當它的替代，寫成「Whenever a TODO is opened from a judgement, at whichever step」，哪一步照判決開 TODO 都適用；`brief` 與 `tally` 的 `--upstream` 都是 `sources --todo <id>` 印的每個 `judgement <path>` 與 `words <path>:<from>-<to>`，不傳整份 TODO。） | Task 1 |
| `agents/fankeel-todo-writer.md` 在問題引了判決時，把判決路徑當 `--from` 傳給 `todo.js new`。 | Task 1 |
| `skills/fankeel-design/SKILL.md` 第 8 步自我檢查加一項：task 有 §1 的上游時，gate 前用 §3 的 `brief` 派一位 reader 拿 design 的產出（spec 檔，沒有 spec 時用 design.md）對上游，`tally` 的結果寫成 design.md gate 區塊上方的一行 `upstream: <cold read 行> — <reply 路徑>`；留下的每筆 MISSING／CHANGED 都要在 design.md 寫明是改了，還是刻意不做及理由。（「有上游」＝ `sources` 印出 `judgement` 或 `words` 行；兩種都傳給 `brief` 與 `tally` 的 `--upstream`，原話用 `<path>:<from>-<to>`，不傳整份 TODO。） | Task 2 |
| `skills/fankeel-verify/SKILL.md:60` 的需求來源改成 §1 的判決與使用者原話，plan 與 TODO 只當參考；verify 報告多一張 `\| 上游 path:行 \| 證據 \|` 表，每條判決規定與每句原話一列。 | Task 3 |
| verify 的 adversary reviewer 的 brief 加上 §1 的判決與原話路徑，要它找做出來的東西和上游原文對不上的地方。 | Task 3 |
