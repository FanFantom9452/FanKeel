---
status: design-intent
task: task-20261124T130719
---

# 交棒（away 被當 handoff）Implementation Plan

**Goal:** `next --handoff --from-gate` 在 stage 已切換後讀得到剛答完那一關的 gate，Stop hook 對已交棒的 entry 說「等新 session Adopt」，fankeel skill 寫清交棒與離開的差別。
**Architecture:** `scripts/task.js` 的 `cmdNext` 改從一串候選 gate 檔裡取第一個有 `next` 的：目前這一站，再來是 `moves` 裡前一站（`cmdStage` 換站時會刪掉 `gateAnswered`，所以不能只靠它）。`lib/stop.js` 的 `refusal` 在 `awayAt` 之後先認 `data.handoff`，`inHandover` 對已交棒的 entry 回 false，讓 hooks/stop.js 走只擋一次的那條路。skill 文字加在 `skills/fankeel/SKILL.md` gate 第四個選項那段：交棒（`next --handoff`，新 session Adopt）與選 plan gate 的 handover 選項（效果等於 `task.js away`，hooks/resume.js:103-109 呼叫 `registry.handover`）分開寫，並列出觸發詞；用同段刪掉的理由句抵掉位元組。plan gate 的「離開」選項已存在，本組不加程式。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，不加依賴。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md) §4；條目 docs/90-agent/todo/handoff-6.md
**Planned at:** bb829ffeb

## Global Constraints

- Node `>=22.13`（package.json:8）；`package.json` 沒有 dependencies，本組不新增任何套件。
- 測試用 `node --test`；implementer 只跑自己的測試檔：`node --test tests/task-handoff-fromgate.test.js`、`node --test tests/stop-handoff.test.js`。整套 fast suite 由 parent 跑（`npm run test:fast`）。
- `lib/` 與 `scripts/` 是 4 格縮排、`'use strict';` 開頭；`tests/` 跟 `tests/task-control.test.js`、`tests/stop.test.js` 一樣用 2 格縮排。
- `skills/fankeel/SKILL.md` 的位元組上限是 39500（`tests/skill-size.test.js:18`），現在 39498；本組改完必須 ≤ 39500，且不改 `tests/skill-size.test.js`（C 組所有）。量法：`node scripts/input-check.js --skills`。
- `scripts/task.js` 2514 行，超過 `READ_CAP` 1500，所以只改 `cmdNext`（:1433-1471）與它正上方新加的 `fromGateFiles`。
- 既有斷言要留著：`tests/task-control.test.js:1020` 的 `/No gate block with a next line in/`、`:1029` 的 `handed off: in a new terminal, /fankeel offers Adopt first.`；`tests/stop.test.js:42` 的 `/build is open/`、`:114` 的 `交棒中，路線還沒走完`。
- `docs/90-agent/todo/*.md` 只能透過 `node F:/ymlab/fankeel/scripts/todo.js` 改。
- 中文直接寫進檔案，不用 `\u` 跳脫。

## Risks

- `cmdStage` 換站時 `delete d.gateAnswered`（scripts/task.js:1213），spec 寫的「讀 `data.gateAnswered.stage`」在換站之後讀不到 — Task 1 — 所以另外從 `moves` 取前一站，`gateAnswered` 只當第一個補位；Task 1 的測試走真的 `stage design` 指令，不手寫 `gateAnswered`。
- `moves` 最後一筆不一定是目前這一站（舊 record） — Task 1 — `fromGateFiles` 先判斷最後一筆是不是 `data.stage`，不是就把最後一筆當前一站。
- 一個 entry 同時有 `handoff` 和 `handoverAt` 時，hooks/stop.js 會走交棒中的路，推三次 — Task 2 — `inHandover` 對有 `handoff` 的 entry 回 false，測試斷言這一點。
- skill 那段刪掉的理由句被別的測試或文件引用 — Task 1 — 已查：`491-character` 只出現在 `tests/stages.test.js:307` 的註解和 `docs/90-agent/reference/subagents.md:1091`，理由在那裡留著；implementer 改前再跑一次 `git grep -n "one line\" was already the rule"` 確認沒有測試比對它。

## Task 1: `--from-gate` 讀剛答完的 gate，skill 寫清交棒與離開

**Files:**
- Modify: `scripts/task.js:1433-1471` — `cmdNext` 的 `--from-gate` 改讀候選清單，錯誤訊息列出找過的檔；另在 :1433 正上方插入 `fromGateFiles`
- Modify: `skills/fankeel/SKILL.md` — :196 gate 第四個選項那句改寫：交棒（新 session Adopt）、handover 選項等於 `task.js away`、觸發詞 交棒／離開／away／自己完成／我要離開 分不清時問一題；刪掉 :199-201 的理由句抵位元組
- Read: `hooks/resume.js` — :103-109 plan gate 選了 handover 選項就呼叫 `registry.handover`，每站預答，效果等於 `task.js away`
- Read: `lib/stages.js` — :688-700 `handoverLabels` 的 handover 標籤 `Go to <Next> — 交棒，之後全部走 Recommended (Recommended)`（J 組所有，不改）
- Read: `docs/90-agent/reference/subagents.md` — :1091 keeps the 491-character reason the skill drops
- Read: `lib/handoff.js` — `handoffPath(root, data, stage)`、`readGate(file)`、`lapOf` 從 `moves` 數圈數
- Read: `lib/registry.js` — `readSession`、`nextOf`、`setNext` 寫 `handoff`
- Read: `tests/gate-answered.js` — `answerGate(dir, args)` 讓 `stage` 指令通過
- Read: `tests/tmp.js` — 暫存資料夾
- Test: `tests/task-handoff-fromgate.test.js`

**Interfaces:**
- Consumes: `handoffPath(root, data, stage) → string|null`、`readGate(file) → { next?: string, questions } | null`（lib/handoff.js）
- Produces: `fromGateFiles(root, data) → string[]`（scripts/task.js 內部，不 export）；`next --from-gate` 找不到時的訊息 `No gate block with a next line in <檔> or <檔>` 加一行 ``Give the line yourself: `next "<line>" --handoff`.``

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/task-handoff-fromgate.test.js`, write:

```js
'use strict';
// handoff-6 §3 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §4):
// `next --handoff --from-gate` run after the gate's answer already moved the
// stage, and the fankeel skill's line telling hand off from away.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444466';
const TICKS = '`'.repeat(3);

function run(dir, args) {
  answerGate(dir, args);
  const cfg = path.join(dir, 'cfg');
  try {
    return {
      out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }),
      code: 0,
    };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
}

function writeGate(file, next) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const gate = { questions: [{ question: 'q', header: 'h', multiSelect: false, options: [{ label: 'a', description: 'a' }, { label: 'b', description: 'b' }] }], next };
  fs.writeFileSync(file, 'report\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate) + '\n' + TICKS + '\n');
}

function started(dir) {
  assert.equal(run(dir, ['start', '--session', A, '--task', 'survey then design', '--route', 'survey,design']).code, 0);
  return registry.readSession(dir, A);
}

test('after stage design, next --handoff --from-gate reads the survey gate just answered', () => {
  const dir = tmp('fankeel-fromgate-');
  writeGate(handoffPath(dir, started(dir), 'survey'), 'design 待接手：讀 survey.md');
  const moved = run(dir, ['stage', 'design', '--session', A]);
  assert.equal(moved.code, 0, moved.out);
  const out = run(dir, ['next', '--handoff', '--from-gate', '--session', A]);
  assert.equal(out.code, 0, out.out);
  const data = registry.readSession(dir, A);
  assert.equal(data.next, 'design 待接手：讀 survey.md');
  assert.equal(Number.isFinite(Date.parse(data.handoff)), true);
});

test('the stage now open wins when it has a gate of its own', () => {
  const dir = tmp('fankeel-fromgate-');
  writeGate(handoffPath(dir, started(dir), 'survey'), 'old survey line');
  assert.equal(run(dir, ['stage', 'design', '--session', A]).code, 0);
  writeGate(handoffPath(dir, registry.readSession(dir, A), 'design'), 'design own line');
  const out = run(dir, ['next', '--from-gate', '--session', A]);
  assert.equal(out.code, 0, out.out);
  assert.equal(registry.readSession(dir, A).next, 'design own line');
});

test('with neither gate on disk the refusal names both files and leaves next alone', () => {
  const dir = tmp('fankeel-fromgate-');
  started(dir);
  run(dir, ['next', 'keep this', '--session', A]);
  assert.equal(run(dir, ['stage', 'design', '--session', A]).code, 0);
  const out = run(dir, ['next', '--handoff', '--from-gate', '--session', A]);
  assert.notEqual(out.code, 0);
  assert.match(out.out, /No gate block with a next line in .*design\.md or .*survey\.md/);
  assert.match(out.out, /Give the line yourself: `next "<line>" --handoff`\./);
  assert.equal(registry.readSession(dir, A).next, 'keep this');
});

test('the fankeel skill tells hand off from away and asks when an Other does not say which', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel', 'SKILL.md'), 'utf8');
  assert.match(skill, /`task\.js next --handoff --from-gate`: a new session Adopts/);
  assert.match(skill, /Picking the handover option has the effect of `task\.js away`: this one runs on\./);
  assert.match(skill, /An Other saying 交棒, 離開, away, 自己完成 or 我要離開 but not which: one AskUserQuestion\./);
  assert.ok(Buffer.byteLength(skill) <= 39500, 'skills/fankeel/SKILL.md is ' + Buffer.byteLength(skill) + ' bytes, cap 39500');
});
```

2. Run it and watch it fail:

```
node --test tests/task-handoff-fromgate.test.js
```

The first test fails with `No gate block with a next line in …/design.md`, the third on the `or .*survey\.md` match, the fourth on the skill sentence. The second passes already.

3. Write the implementation. In `scripts/task.js`, directly above `function cmdNext(root, opts) {` (:1433), add:

```js
// handoff-6 §3: the gate a `--from-gate` line is read from. The stage now open
// first; then the stage the gate's answer just moved the task off. `stage`
// drops gateAnswered on the move (cmdStage), so `moves` names it: the entry
// before the current one, judged at the lap it had before the move.
function fromGateFiles(root, data) {
    const files = [handoffPath(root, data, data.stage)];
    const answered = data.gateAnswered && typeof data.gateAnswered.stage === 'string' ? data.gateAnswered.stage : null;
    if (answered && answered !== data.stage) files.push(handoffPath(root, data, answered));
    const moves = (Array.isArray(data.moves) ? data.moves : []).filter((m) => Array.isArray(m) && typeof m[0] === 'string');
    const cur = moves.length && moves[moves.length - 1][0] === data.stage ? moves.length - 1 : moves.length;
    const prev = cur - 1;
    if (prev >= 0 && moves[prev][0] !== data.stage) {
        files.push(handoffPath(root, Object.assign({}, data, { moves: moves.slice(0, prev + 1) }), moves[prev][0]));
    }
    return files.filter((f, i) => f && files.indexOf(f) === i);
}
```

4. In `scripts/task.js`, inside `cmdNext`, replace the `if (opts.fromGate === true) { … }` block (:1440-1446) with:

```js
    if (opts.fromGate === true) {
        const data = registry.readSession(root, id);
        const files = data ? fromGateFiles(root, data) : [];
        const gate = files.map((f) => readGate(f)).find((g) => g && typeof g.next === 'string' && g.next.trim()) || null;
        if (!gate) {
            fail('No gate block with a next line in ' + (files.length ? files.join(' or ') : 'this task\'s handoff')
                + NL + 'Give the line yourself: `next "<line>" --handoff`.');
        }
        text = gate.next;
    }
```

5. In `skills/fankeel/SKILL.md`, replace this text (:196):

```md
`task.js next --handoff --from-gate`, which sets `next` and marks the entry handed off, then a new terminal and `/fankeel` → **Adopt**. Land's gate also carries 匯出並回顧 and 暫停 (fankeel-land). Nothing else ships a
```

with this line in `skills/fankeel/SKILL.md`:

```md
`task.js next --handoff --from-gate`: a new session Adopts (new terminal, `/fankeel` → **Adopt**). Picking the handover option has the effect of `task.js away`: this one runs on. An Other saying 交棒, 離開, away, 自己完成 or 我要離開 but not which: one AskUserQuestion. Land's gate also carries 匯出並回顧 and 暫停 (fankeel-land). Nothing else ships a
```

6. In `skills/fankeel/SKILL.md`, replace the opening of the paragraph after it (:199-201):

```md
The lengths are there because "one line" was already the rule and a design stage
still asked a 491-character question: a paragraph with no newline in it is one
line. The background belongs in the descriptions, beside the option each part is
```

with this one line in `skills/fankeel/SKILL.md` (the reason it drops stays in `docs/90-agent/reference/subagents.md:1091`):

```md
The background belongs in the descriptions, beside the option each part is
```

7. Run it and watch it pass, and check the cap:

```
node --test tests/task-handoff-fromgate.test.js
node --test tests/task-control.test.js tests/skill-size.test.js
node scripts/input-check.js --skills
```

`skills/fankeel/SKILL.md` should read 39478 bytes: 39498 − 142 (the :196 span from `` `task.js next `` to `Land` as it stands) + 288 (that span rewritten) − 166 (the :199-201 reason text, newlines included) = 39478 ≤ 39500.

8. Commit:

```
git add scripts/task.js skills/fankeel/SKILL.md tests/task-handoff-fromgate.test.js
git commit -m "fix: next --from-gate reads the gate just answered after a stage move; skill tells hand off from away"
```

## Task 2: Stop hook 對已交棒的 entry 說等 Adopt

**Files:**
- Modify: `lib/stop.js` — `inHandover` 對有 `handoff` 的 entry 回 false；`refusal` 在 `awayAt` 之後回交棒說明；新的 `handedOffText`
- Read: `hooks/stop.js` — :109 `inHandover` 決定走推三次還是只擋一次的路，:133 只擋一次的路讀 `stop_hook_active`
- Read: `lib/registry.js` — `setNext` 寫 `data.handoff`（ISO 字串），不帶 `--handoff` 的 `next` 會刪掉它
- Read: `tests/tmp.js` — 暫存資料夾
- Test: `tests/stop-handoff.test.js`

**Interfaces:**
- Consumes: none
- Produces: `refusal(data, transcriptPath, sessionId)` 在 `typeof data.handoff === 'string'` 時回 `fankeel: 這個 session 已交棒（<handoff>），等新 session Adopt：…`；`inHandover(data)` 對同樣的 entry 回 `false`。export 清單不變。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/stop-handoff.test.js`, write:

```js
'use strict';
// handoff-6 §4 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §4):
// an entry marked handed off (task.js next --handoff) waits for a new
// session's Adopt, and the stop hook says so instead of pushing work.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mkTmp = require('./tmp.js');
const { refusal, inHandover } = require('../lib/stop.js');

const asst = (text) => ({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } });
const user = (content) => ({ type: 'user', message: { role: 'user', content } });

function transcript(list) {
  const file = path.join(mkTmp('fankeel-stop-handoff-'), 't.jsonl');
  fs.writeFileSync(file, list.map((e) => JSON.stringify(e)).join('\n') + '\n');
  return file;
}

const OFF = { active: true, stage: 'build', next: 'pick up at verify', handoff: '2026-11-24T01:00:00.000Z' };
const PRE = { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const idle = () => transcript([user('GO TO BUILD AND 交棒'), asst('已交棒')]);

test('a handed-off entry is told it waits for Adopt, never to dispatch', () => {
  const r = refusal(OFF, idle(), 'sid-1');
  assert.match(r, /這個 session 已交棒（2026-11-24T01:00:00\.000Z），等新 session Adopt/);
  assert.doesNotMatch(r, /dispatch it/);
});

test('handed off is not handed over, so the hook blocks once rather than nudging three times', () => {
  const both = { ...OFF, preanswer: PRE, handoverAt: '2026-11-24T00:00:00.000Z' };
  assert.equal(inHandover(both), false);
  assert.doesNotMatch(refusal(both, idle(), 'sid-1'), /交棒中，路線還沒走完/);
});

test('awayAt still lets a handed-off stop through', () => {
  assert.equal(refusal({ ...OFF, awayAt: Date.now() }, idle(), 'sid-1'), null);
});

test('with no handoff the idle-stage text is unchanged', () => {
  const { handoff, ...plain } = OFF;
  assert.equal(handoff, '2026-11-24T01:00:00.000Z');
  assert.match(refusal(plain, idle(), 'sid-1'), /build is open[\s\S]*dispatch it/);
});
```

2. Run it and watch it fail:

```
node --test tests/stop-handoff.test.js
```

The first test fails (`dispatch it` is in the reply), the second on `inHandover` returning true.

3. Write the implementation. In `lib/stop.js`, inside `inHandover`, directly after `if (!data || data.active !== true || !data.stage) return false;` (:127), add:

```js
    // handoff-6 §4: handed off (task.js next --handoff) is waiting for a new
    // session's Adopt, not running on — the stop gets refusal's one block.
    if (typeof data.handoff === 'string') return false;
```

4. In `lib/stop.js`, directly above `// The reason to refuse this stop, or null.` (:150), add:

```js
// handoff-6 §4: the stop text for an entry marked handed off. A plain
// `task.js next "<line>"` takes the mark back (registry.setNext).
function handedOffText(data) {
    return 'fankeel: 這個 session 已交棒（' + data.handoff + '），等新 session Adopt：不派工作、不問 gate。'
        + '要在這裡接著做，先跑 `node "' + TASK_JS + '" next "<line>"` 取消交棒；否則再結束一次這一輪。';
}
```

5. In `lib/stop.js`, inside `refusal`, directly after `if (typeof data.awayAt === 'number') return null;` (:157), add:

```js
    if (typeof data.handoff === 'string') return handedOffText(data);
```

6. Run it and watch it pass:

```
node --test tests/stop-handoff.test.js
node --test tests/stop.test.js
```

7. Commit, then close the TODO with the commit's sha:

```
git add lib/stop.js tests/stop-handoff.test.js
git commit -m "fix: stop hook tells a handed-off session it waits for Adopt"
node F:/ymlab/fankeel/scripts/todo.js done handoff-6 --sha <sha of this commit>
```

## Coverage

| promise | task |
|---|---|
| `scripts/task.js:1442` 的 `next --handoff --from-gate` 在目前這一站沒有 gate 時，改讀 `data.gateAnswered.stage` 那一站的 gate。 | Task 1 — `gateAnswered` 換站時被刪（task.js:1213），所以 `fromGateFiles` 先讀它、再從 `moves` 取前一站 |
| `lib/stop.js:157` 的 `awayAt` 判斷之後，如果 `data.handoff` 是字串，就回「這個 session 已交棒，等新 session Adopt」，不再回「dispatch it」。 | Task 2 |
| 交棒和離開的差別，以及 plan gate 上的離開選項，寫進對應 skill 的文字（docs/90-agent/todo/handoff-6.md 的第 1、2 項）。 | 第 1 項：Task 1（`skills/fankeel/SKILL.md` :196，觸發詞 交棒／離開／away／自己完成／我要離開）。第 2 項不加程式，已由 hooks/resume.js:103 交付：選了 plan gate 的 handover 選項，hooks/resume.js:103-109 呼叫 `registry.handover`，之後每站預答，效果等於 `task.js away`；Task 1 的 skill 句子寫明這一點。標籤字樣（交棒，lib/stages.js:695）屬 J 組，不在本組範圍，見 notes |
| 驗收：`tests/task-control.test.js` 加一案（答完 survey 的 gate，`stage design`，再跑 `next --handoff --from-gate`，結束碼是 0）。 | Task 1 — 寫在本組的 `tests/task-handoff-fromgate.test.js` 第一案 |
| `tests/stop.test.js` 加一案（帶有 `handoff` 的 entry，回覆不含 `/dispatch it/`）。 | Task 2 — 寫在本組的 `tests/stop-handoff.test.js` 第一案 |
