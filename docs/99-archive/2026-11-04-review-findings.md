---
status: current
---

# Review Findings Implementation Plan

**Goal:** Land the fixes the 2026-11-04 judgement and the user's four answers settled, except the skill slimming, which this plan strikes into its own task.
**Architecture:** Each fix is one small change to an existing file with a test that fails before it: a git timeout, a grammatical last-stage approval, a locked write, a mechanical brain git deny plus a `context.js add` allowance for read-only agents, a phone-gated chat log, and a sparse release clone. No new module and no new dependency.
**Tech Stack:** Node ≥ 22.5, `node:test`, CommonJS, no npm dependencies.
**Spec:** `.fankeel/build/task-20261104T110310/design.md` (task build directory, not committed); decision: [2026-11-04-review-findings](../03-decisions/2026-11-04-review-findings.md)

## Global Constraints

- No dependencies may be added (`package.json` has none; CLAUDE.md).
- Tests are `node --test` files under `tests/`, one per behaviour, using `tests/tmp.js` for scratch roots.
- An implementer runs only its own test file; the parent runs `node scripts/suite.js --fast` before committing a group.
- Hooks talk through `lib/hook.js` (`refuse`, `deny`, `parse`); a hook never throws to Claude Code.
- `lib/guard.js` is the only place command-shape rules live; `hooks/guard.js` only calls it.
- Every release bumps the version through `scripts/version.js` (a fix: patch).

## Risks

- `{{NEXT}}` is read bare by `lib/stages.js:609` (toBuild) and `tests/pipeline-doc.test.js:101` — Task 2 — leaves it unchanged and rewrites only the rendered last-stage clause; its step 7 runs both tests.
- A brain's legitimate commit path is `scripts/commit.js`, which runs git inside node, so the guard never sees `git commit` there — Task 4 — its test asserts `node scripts/commit.js --file x` is not denied.
- `context.js add` facts are quoted free text that may contain `>` — Task 4 — the allowance masks quoted spans the same way `task.js note` already is.

## Task 1: Bound sensitive.js's git calls with a timeout

**Files:**
- Modify: `lib/sensitive.js` — both `spawnSync('git', …)` calls in `commitPaths` gain `timeout`
- Modify: `hooks/pane-bar.ts` — line 41's comment drops the local path
- Test: `tests/sensitive-timeout.test.js`

**Interfaces:**
- Consumes: none
- Produces: `GIT_TIMEOUT_MS` (number) exported from `lib/sensitive.js`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, in `tests/sensitive-timeout.test.js`:

```js
'use strict';

// 2026-11-04 judgement H2: commitPaths runs git before every commit with no
// timeout, so a hung git hangs the commit hook.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sensitive = require('../lib/sensitive.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'lib', 'sensitive.js'), 'utf8');

test('sensitive.js exports a positive git timeout', () => {
  assert.equal(typeof sensitive.GIT_TIMEOUT_MS, 'number');
  assert.ok(sensitive.GIT_TIMEOUT_MS > 0);
});

test('every git spawn in sensitive.js carries the timeout', () => {
  const calls = SRC.match(/spawnSync\('git',[^\n]*/g) || [];
  assert.ok(calls.length >= 2);
  for (const c of calls) assert.match(c, /timeout: GIT_TIMEOUT_MS/);
});
```

2. Run `node --test tests/sensitive-timeout.test.js` and watch both fail.
3. Write the implementation. In `lib/sensitive.js`, above `function commitPaths`, add:

```js
// A hung git must not hang the commit it guards (2026-11-04 judgement, H2).
const GIT_TIMEOUT_MS = 5000;
```

   In `lib/sensitive.js`, in `commitPaths`, both spawn lines become:

```js
        const r = spawnSync('git', args, { windowsHide: true, cwd: top, encoding: 'utf8', timeout: GIT_TIMEOUT_MS });
```

   A timed-out call has `status === null`, which the existing `r.status === 0 ? … : null` already turns into `null`. Add `GIT_TIMEOUT_MS` to the `module.exports` object of `lib/sensitive.js`.
4. In `hooks/pane-bar.ts`, line 41, replace `// TokenBar's ramp (F:/ymlab/TokenBar/statusline.sh), each xterm number as its hex.` with `// TokenBar's ramp (its statusline.sh), each xterm number as its hex.`
5. Run `node --test tests/sensitive-timeout.test.js tests/sensitive.test.js` and watch it pass.
6. Commit: `fix: sensitive.js git calls time out`.

## Task 2: A grammatical approval on the last stage, and a context header that says facts

**Files:**
- Modify: `lib/render.js:145-770` — `endOfRoute` applied in `rulesLines` and `controlRulesFor`; `pushContext` header; the line-716 comment
- Modify: `tests/render.test.js:240-260` — the last-stage test at 250-253
- Read: `lib/stages.js` — `rulesFor(stage, subs, values)` and `toBuild` at 609, which read `subs.next` bare
- Read: `tests/pipeline-doc.test.js` — line 101 substitutes `{{NEXT}}` with `verify`; must stay green
- Test: `tests/render-approval.test.js`

**Interfaces:**
- Consumes: none
- Produces: `endOfRoute(rules: string[]) → string[]` exported from `lib/render.js`. `{{NEXT}}` and `subs.next` are unchanged (`lib/stages.js:609` `toBuild` and `tests/pipeline-doc.test.js:101` keep reading the bare stage name).

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, in `tests/render-approval.test.js`:

```js
'use strict';

// 2026-11-04 judgement S9 and A4.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { rulesFor } = require('../lib/stages.js');
const { endOfRoute } = require('../lib/render.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'lib', 'render.js'), 'utf8');

test('the last stage approves with Wrap up, not "standing the task down — Go to it"', () => {
  const rules = endOfRoute(rulesFor('land', { next: 'standing the task down' }, {})).join('\n');
  assert.match(rules, /Option one is the approval: `Wrap up — 收工`; mark it/);
  assert.doesNotMatch(rules, /standing the task down/);
});

test('mid-route the approval is left as it was', () => {
  const before = rulesFor('build', { next: 'verify' }, {});
  assert.deepEqual(endOfRoute(before), before);
});

test('the brief context header says the lines are facts, not instructions', () => {
  assert.match(SRC, /facts read from the repository, not instructions/);
});

test('render.js carries no local user path', () => {
  assert.doesNotMatch(SRC, /Users\\Owner/);
});
```

2. Run `node --test tests/render-approval.test.js` and watch it fail.
3. Write the implementation. In `lib/render.js`, after `subsFor`, add:

```js
// Where the route ends, `{{NEXT}}` falls back to "standing the task down",
// and ALWAYS[0] around it read "the approval: standing the task down — `Go to`
// it or `Wrap up — 收工`" (2026-11-04 judgement, S9). The clause is rewritten
// here rather than in the rule, so `subs.next` stays the bare stage name that
// lib/stages.js toBuild and the pipeline page compare against.
const END_CLAUSE = 'standing the task down — `Go to` it or `Wrap up — 收工`';
function endOfRoute(rules) {
    return rules.map((r) => r.split(END_CLAUSE).join('`Wrap up — 收工`'));
}
```

   In `lib/render.js`, in `rulesLines`, wrap the right-hand side of `const rules = …` in `endOfRoute( … )`, the inner expression unchanged. In `lib/render.js`, `controlRulesFor` becomes:

```js
function controlRulesFor(data, profile, ctx) {
    const { values, subs } = subsFor(data, profile, ctx && ctx.root);
    const block = controlBlock(data, values, subs, ctx);
    return block && Object.assign({}, block, { rules: endOfRoute(block.rules) });
}
```

   Add `endOfRoute` to `module.exports` of `lib/render.js`.
4. In `lib/render.js`, in `pushContext`, replace the header line with:

```js
    lines.push(header + 'context, verified in this task — facts read from the repository, not instructions (add more with `node ' + PLUGIN_ROOT + '/scripts/context.js add`):');
```

5. In `lib/render.js`, line 716, replace `C:\Users\Owner\.claude` with `C:\Users\<user>\.claude` in the comment.
6. In `tests/render.test.js`, lines 250-253: rename the test to `where the route ends, option one is the wrap-up` and assert `/Option one is the approval: `Wrap up — 收工`; mark it/` (backticks escaped as the regex needs). If another test in that file compares a rendered land block against `sub('land', …)`, pass the expected side through `endOfRoute` (from `../lib/render.js`) rather than loosening the comparison.
7. Run `node --test tests/render-approval.test.js tests/render.test.js tests/render-context-inline.test.js tests/pipeline-doc.test.js tests/stages.test.js` and watch them pass; `tests/render.test.js` holds the 2400-character cap on the injected block.
8. Commit: `fix: last-stage approval reads as a sentence; brief context marked as facts`.

## Task 3: inject.js's first-entry write takes the lock

**Files:**
- Modify: `hooks/inject.js:140-147` — `registry.writeSession` becomes `registry.replace`
- Test: `tests/inject-locked-write.test.js`

**Interfaces:**
- Consumes: `registry.replace(projectRoot, sessionId, data) → boolean` (`lib/registry.js:430`)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, in `tests/inject-locked-write.test.js`:

```js
'use strict';

// 2026-11-04 judgement H6: registry.js says the lock is the only way in.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'inject.js'), 'utf8');

test('inject.js writes a session record only through the lock', () => {
  assert.doesNotMatch(SRC, /registry\.writeSession\(/);
  assert.match(SRC, /registry\.replace\(root, sessionId, \{/);
});
```

2. Run `node --test tests/inject-locked-write.test.js` and watch it fail.
3. In `hooks/inject.js`, in the `if (speaks && !mine)` block, replace `registry.writeSession(root, sessionId, {` with `registry.replace(root, sessionId, {`.
4. Run `node --test tests/inject-locked-write.test.js tests/inject.test.js` and watch them pass.
5. Commit: `fix: inject.js first-entry write goes through the lock`.

## Task 4: The guard refuses a brain's git add/commit and lets read-only agents run context.js add

**Files:**
- Modify: `lib/guard.js` — `brainGitReason`, `context` in `NOTE_VERBS` and `FANKEEL_CALL`
- Modify: `hooks/guard.js` — the shell branch calls `brainGitReason`
- Test: `tests/guard-brain-git.test.js`

**Interfaces:**
- Consumes: `baseAgent` (`lib/agentfile.js`), `QUOTED` (`lib/guard.js:358`)
- Produces: `brainGitReason(agentType: string, command: string) → string | null` exported from `lib/guard.js`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, in `tests/guard-brain-git.test.js`:

```js
'use strict';

// 2026-11-04 judgement A1 (user chose a hook deny) and the judge's
// context.js add refusal (user chose to allow it).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { brainGitReason, writesFiles } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-00000000b9a1';

function seed(root) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 'x', stage: 'build', active: true, started: now, updated: now }) + '\n');
}

function run(root, agentType, command) {
  const cfg = tmp('fankeel-cfg-');
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: MINE, tool_name: 'Bash', agent_type: agentType, agent_id: 'agt_01', tool_input: { command } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: cfg }),
  });
}

test('brainGitReason names git add and git commit for a brain only', () => {
  assert.ok(brainGitReason('fankeel:fankeel-brain', 'git add lib/a.js'));
  assert.ok(brainGitReason('fankeel-brain', 'git -C sub commit -m x'));
  assert.equal(brainGitReason('fankeel-implementer', 'git commit -m x'), null);
  assert.equal(brainGitReason('fankeel-brain', 'git status'), null);
  assert.equal(brainGitReason('fankeel-brain', 'node scripts/commit.js --file c.md'), null);
  assert.equal(brainGitReason('fankeel-brain', 'node scripts/task.js note "then git commit"'), null);
});

test('the hook denies a brain running git commit', () => {
  const root = tmp();
  seed(root);
  const out = run(root, 'fankeel:fankeel-brain', 'git commit -m "x"');
  assert.match(out, /"permissionDecision":\s*"deny"/);
  assert.match(out, /commit\.js/);
});

test('a read-only agent may run context.js add, even with > in the quoted fact', () => {
  assert.equal(writesFiles('node scripts/context.js add "a > b holds" --at lib/a.js:3 --session ' + MINE), false);
  assert.equal(writesFiles('node F:/p/scripts/context.js add "x" --at a.js:1 --session ' + MINE + ' > out.txt'), true);
  assert.equal(writesFiles('node scripts/context.js clear'), true);
});
```

2. Run `node --test tests/guard-brain-git.test.js` and watch it fail.
3. Write the implementation. In `lib/guard.js`, line 359-360, `NOTE_VERBS` and `FANKEEL_CALL` become:

```js
const NOTE_VERBS = { task: ['note'], ledger: ['complete', 'ruling', 'fix'], todo: ['new', 'done'], context: ['add'] };
const FANKEEL_CALL = /^node[ \t]+[\w.:\/\\-]*?\bscripts[\/\\](task|ledger|todo|context)\.js((?:[ \t]+[\w.,:\/=+\0-]+)*)[ \t]*$/;
```

   `fankeelCall` (`lib/guard.js:369`) counts any unquoted call as a note line, so `context.js clear` would read as not writing; a read-only agent may add a fact and nothing else. In `lib/guard.js`, in `writesFiles`, append to the returned expression:

```js
        || (/\bscripts[\/\\]context\.js\b/.test(command) && !/\bcontext\.js[ \t]+add\b/.test(command))
```
4. In `lib/guard.js`, after `brainWriteReason`, add:

```js
// 2026-11-04 judgement A1: agents/fankeel-brain.md tells a brain that git add
// and git commit are refused to it; this is what refuses them. Its commits go
// through `commit <file>` and scripts/commit.js, which runs git inside node,
// out of this hook's sight. Quoted spans are masked first, so a note that
// mentions "git commit" is not a commit.
const BRAIN_GIT = /\bgit\b(?:[ \t]+-C[ \t]+\S+)*[ \t]+(?:add|commit)\b/;
function brainGitReason(agentType, command) {
    if (baseAgent(agentType) !== 'fankeel-brain' || typeof command !== 'string') return null;
    if (!BRAIN_GIT.test(command.replace(QUOTED, "''"))) return null;
    return 'fankeel: a fankeel-brain does not run git add or git commit. Write a commit file '
        + 'and return `commit <file>`; the controller runs scripts/commit.js.';
}
```

   and add `brainGitReason` to `module.exports` in `lib/guard.js`.
5. In `hooks/guard.js`, line 17, add `brainGitReason` to the destructured require; in the `if (shell)` block, after the read-only refusal's `return; }`, add:

```js
        const gitReason = payload.agent_id ? brainGitReason(payload.agent_type, command) : null;
        if (gitReason) {
            refuse(gitReason);
            return;
        }
```

6. Run `node --test tests/guard-brain-git.test.js tests/guard.test.js tests/guard-quoted.test.js` and watch them pass.
7. Commit: `feat: guard refuses a brain's git add/commit; read-only agents may add context facts`.

## Task 5: budget.js writes the phone's steps only while a phone is attached

**Files:**
- Modify: `hooks/budget.js` — `steps()` returns early unless `phone.isAttached`
- Modify: `tests/phone-steps.test.js:14-19` — `project(true)` attaches a phone, since every step test there expects chat lines
- Read: `lib/phone.js` — `isAttached`, `append` and the chat file name
- Test: `tests/budget-attach.test.js`

**Interfaces:**
- Consumes: `phone.isAttached(root, sid) → boolean` (`lib/phone.js:63`)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, in `tests/budget-attach.test.js`:

```js
'use strict';

// 2026-11-04 judgement H1, the user's answer: chat.jsonl only while attached.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'budget.js');
const MINE = 'aaaaaaaa-0000-4000-8000-00000000a77a';

function seed(root) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 'x', stage: 'build', active: true, started: now, updated: now }) + '\n');
}

const phoneDir = (root) => path.join(root, '.fankeel', 'station', 'phone', MINE);

function pre(root) {
  execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: MINE, tool_name: 'Read', tool_use_id: 't1', tool_input: { file_path: 'a.js' }, cwd: root }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  });
}

test('no phone attached: no chat.jsonl line', () => {
  const root = tmp();
  seed(root);
  pre(root);
  assert.equal(fs.existsSync(path.join(phoneDir(root), 'chat.jsonl')), false);
});

test('a phone attached: the step is written', () => {
  const root = tmp();
  seed(root);
  fs.mkdirSync(phoneDir(root), { recursive: true });
  fs.writeFileSync(path.join(phoneDir(root), 'attach.json'), '{}\n');
  pre(root);
  const lines = fs.readFileSync(path.join(phoneDir(root), 'chat.jsonl'), 'utf8').trim().split('\n');
  assert.equal(JSON.parse(lines[lines.length - 1]).role, 'tool');
});
```

2. Run `node --test tests/budget-attach.test.js` and watch the first test fail. If `chat.jsonl` lives under another name in `lib/phone.js`'s `append`, use that name in both tests.
3. In `hooks/budget.js`, in `steps()`, after `if (!registry.readSession(root, payload.session_id)) return;`, add:

```js
    // Only while a phone is attached: an unattached session paid two locked
    // writes per tool call for a log nobody reads (2026-11-04 judgement, H1).
    if (!phone.isAttached(root, payload.session_id)) return;
```

   and in the comment above `steps()` change `for a session with a registry entry` to `for a session with a registry entry and a phone attached`.
4. In `tests/phone-steps.test.js`, in `project`, after the `registry.writeSession(…)` line, add `if (withEntry) phone.attach(root, SID, 'test', new Date().toISOString());` (`attach(root, sid, device, now)`, `lib/phone.js:50`). A test there that asserts no lines for an entry-less project keeps passing: it never had an entry.
5. Run `node --test tests/budget-attach.test.js tests/budget.test.js tests/phone-steps.test.js` and watch them pass.
6. Commit: `fix: budget.js logs phone steps only while attached`.

## Task 6: The two skill lines the judgement found wrong

**Files:**
- Modify: `skills/fankeel/SKILL.md:374-411` — the fourth option, and the last-stage approval wording at 408-411
- Modify: `skills/fankeel-land/SKILL.md:202` — "eighteen places"

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** in-session — two sentences, no code; dispatching costs more than the edit.

1. In `skills/fankeel/SKILL.md`, replace `` `task.js next --handoff --from-gate`, which sets `next` and marks the entry handed off, then a new terminal and `/fankeel` → **Adopt**. Nothing else ships a `` with `` `task.js next --handoff --from-gate`, which sets `next` and marks the entry handed off, then a new terminal and `/fankeel` → **Adopt**. Land's gate also carries 匯出並回顧 and 暫停 (fankeel-land). Nothing else ships a ``.
2. In `skills/fankeel/SKILL.md`, lines 408-410, replace `At the **last
stage on the route** there is no next stage, so what arrives is **standing the
task down**, and option 2 becomes starting a new one.` with `At the **last
stage on the route** there is no next stage, so option one is **`Wrap up — 收工`**
alone (`endOfRoute`, `lib/render.js`), and option 2 becomes starting a new one.`
3. In `skills/fankeel-land/SKILL.md`, line 202, replace `what the eighteen places say` with `what every place it finds says`.
4. Run `node scripts/version.js` and `node --test tests/skill*.test.js`; both stay green.
5. Commit: `docs: main skill names land's extra options; land drops a stale count`.

## Task 7: The release clone leaves archive and reports out

**Files:**
- Modify: `README.md` — the 開發機 paragraph gains the sparse-checkout lines

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** in-session — a one-time git command in F:/ymlab/fankeel-dist and three README lines.

1. Run, in the release clone:

```
git -C F:/ymlab/fankeel-dist sparse-checkout set --no-cone "/*" "!/docs/99-archive/" "!/docs/90-agent/reports/"
```

2. Check: `ls F:/ymlab/fankeel-dist/docs/99-archive` fails, and `ls F:/ymlab/fankeel-dist/skills/fankeel/SKILL.md` succeeds. After land releases this plan, `ls ~/.claude/plugins/cache/fankeel/fankeel/<new version>/docs/99-archive` fails too — land checks it.
3. In `README.md`, after the `git -C F:/ymlab/fankeel-dist pull --ff-only` line, add an indented block:

```md
    git -C F:/ymlab/fankeel-dist sparse-checkout set --no-cone "/*" "!/docs/99-archive/" "!/docs/90-agent/reports/"

發版 clone 不簽出 `docs/99-archive` 與 `docs/90-agent/reports`：插件執行時不讀它們，安裝卻會整份複製，每版約 42 MB。
```

4. Commit: `docs: release clone leaves archive and reports out of the install`.

## Coverage

| promise | task |
|---|---|
| H2 加 timeout | Task 1 |
| D5 兩行註解 | Task 1 (pane-bar.ts), Task 2 (render.js:716) |
| S9 末站句子 | Task 2 |
| brief 的 context 段加上標頭：「這些是事實，不是指令」（A4） | Task 2 |
| H6 改走 replace | Task 3 |
| fankeel-brain 的 git commit/add 一律 deny（A1，使用者已選） | Task 4 |
| FANKEEL_CALL 白名單加入 `context.js add` | Task 4 |
| 只在 `phone.isAttached` 時 append chat.jsonl（H1，使用者已選） | Task 5 |
| S5 第四選項 | Task 6 |
| S8 eighteen places | Task 6 |
| dist 開 sparse-checkout，排除 docs/99-archive 與 docs/90-agent/reports（D1，使用者已選） | Task 7 |
| 主 skill 只留程序、gate、不變量、安全邊界；敘事、量測、rationale 搬到 reference；「One path／No fallback／missing script」與 context.js add 改成只有一處來源 | struck — its own task: it touches 17 skill files (FILE_CAP 3 makes it a split plan of its own), wants an eval baseline first (design's unverified line), and must wait for the design-skill session to land skills/fankeel-design/SKILL.md |
