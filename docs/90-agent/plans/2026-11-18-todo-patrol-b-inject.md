---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 B inject Implementation Plan

**Goal:** 只開了 `/fankeel-ask` 的 session 不再被當成在跑的任務：不注入站規則、不自動壓縮；`design.skill` 的 skill 文字照實說怎麼讀。
**Architecture:** `hooks/inject.js` 把 ask entry（`lib/stages.js` 的 `ASK`，`scripts/judge.js:298` 寫的 `{ active: true, stage: 'ask', class: 'ask', task: '' }`）放到跟 init-only 同一條沒任務的便宜路徑。`hooks/compact.ts` 的 `isActive` 不動——`hooks/pane.ts:764` 靠它在 ask entry 上開 Pane（entry-9）——改為新增 `compacts(entry)`，只有壓縮那一處用它。`skills/fankeel-design/SKILL.md:144-145` 的括號改寫，行數不變、位元組數不超過 `tests/skill-size.test.js` 的 19400 上限。
**Tech Stack:** Node >=22.13（`package.json` engines），CommonJS、`node:test`、`node:assert/strict`，無任何依賴；`hooks/compact.ts` 由 Claude Code engine 載入，測試以 Node 的 type stripping 直接 `import` 該檔（`tests/compact.test.js:9-11`）。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** 06785d682

本組的規格是索引列的兩條 TODO：`docs/90-agent/todo/ask-3.md`、`docs/90-agent/todo/profile-7.md`，以及它們在 `docs/90-agent/records/task-20261117T232931/survey.md:21`、`:25` 的那一行。

## Global Constraints

- `package.json`：`"engines": { "node": ">=22.13" }`，沒有 `dependencies`——不新增任何套件。
- 測試跑法：`node --test tests/<file>.test.js`；dispatched implementer 只跑自己的測試檔，父 session 在 commit 前跑 `node scripts/suite.js --fast`。
- `hooks/inject.js` 每條路徑都 exit 0（檔頭 :7-9）；沒進 mode 的 session 必須保持便宜（:11-13）。本組只動 :113-117 與 :183 用到的那個變數，以及 :27 的 require。
- `hooks/compact.ts`：兩格縮排、不加分號、engine 不能 `require` lib/，所以 `ask` 字串在檔內直接寫（同 `MAIN_AT` 的做法，:7-10）；不用 `!` non-null 斷言等非可擦除語法。
- `hooks/compact.ts` 的 `isActive` 簽名與行為不變：`hooks/pane.ts:2`、`:211`、`:764`、`:789` 都 import 它，pane.ts 屬 H 組。
- `tests/hook-reads-profile.test.js:50-62`：`profile-keys.md` 的 `design.skill` 列引用 `skills/fankeel-design/SKILL.md:144`，該行必須仍含 `` `design.skill` ``，且檔案行數不得少於 144——Task 3 的改寫保持 331 行。
- `tests/skill-size.test.js:25`：`CAPS['fankeel-design']` 是 19400，HEAD 的 `skills/fankeel-design/SKILL.md` 是 19397 B（`wc -c`）。Task 3 的改寫在同兩行內把 :144 的 `, and a single name reads as a list of one` 縮成 ` or a single name`，量得 19390 B，上限不動。
- 鄰居 session 正在改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`（索引 :13）；本組不碰。`hooks/inject.js:19` require 了 `lib/handoff.js`，那一行不動。
- `docs/90-agent/reference/profile-keys.md` 屬 C 組；本組只讀。該列判決的後續寫在 `2026-11-18-todo-patrol-b-inject-notes.md`。
- 不升版：升版在 land 時於 main 合併後做（索引 :36）。

## Risks

- 把 ask 排除寫進 `isActive` 會讓 `/fankeel-ask` 不再開 Pane（`hooks/pane.ts:761-764` 的 entry-9）— Task 2 — 先讀 `hooks/pane.ts:761-767`，測試斷言 `isActive(ask entry) === true` 仍成立。
- ask session 裡再打 `/fankeel` 時，便宜路徑的 `speaks && !mine` 不會改寫 entry，但仍要給 init 區塊 — Task 1 — 測試 2 斷言輸出不含 `stage rules:`、entry 的 stage 仍是 `ask`。
- SKILL.md 改寫把檔推過 19400 B，`tests/skill-size.test.js` 變紅 — Task 3 — 改寫同時縮短 :144 既有那句，步驟 4 先 `wc -c` 量得 19390 才跑測試；超過就再縮字，不調上限。
- SKILL.md 改寫若少一行，`profile-keys.md` 的 `:144` 引用在 `tests/hook-reads-profile.test.js` 可能仍過但指到別句 — Task 3 — 改完 `wc -l` 仍是 331，第 144 行仍含 `` `design.skill` ``。

## Task 1: inject.js 把 ask entry 當成沒任務

**Files:**
- Modify: `hooks/inject.js` — :27 的 require 加 `ASK`；:113-117 的 `initOnly` 改成 `noTask`，涵蓋 ask entry；:183 跟著改名
- Read: `lib/stages.js` — `ASK`（:549-553）與它的 export
- Read: `scripts/judge.js` — :298 寫 ask entry 的形狀
- Read: `lib/render.js` — `stage rules:`（:220、:257）與 `FANKEEL ACTIVE — `（:99）是測試要比對的字
- Read: `tests/tmp.js` — `tmp(prefix)` 回傳一個新建的暫存目錄
- Test: `tests/inject-ask.test.js`

**Interfaces:**
- Consumes: `ASK` from `lib/stages.js` — `{ stage: 'ask', class: 'ask', means: string }`
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/inject-ask.test.js`, write:

```js
'use strict';

// ask-3 (docs/90-agent/todo/ask-3.md): a session that has only run
// /fankeel-ask holds an active entry with no task (scripts/judge.js open,
// lib/stages.js ASK). It is a judge's question, not a task: hooks/inject.js
// gives it no stage rules, the same as an entry that has only run /fankeel.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { ASK } = require('../lib/stages.js');

process.env.FANKEEL_GIT_TIMEOUT = '30000';

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000a3';

function seed(root, data) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
}

const readEntry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

function run(payload) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(payload),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
}

const stamp = () => new Date().toISOString();
const askEntry = () => ({ active: true, stage: ASK.stage, class: ASK.class, task: '', started: stamp(), updated: stamp() });

test('an ask entry with no task says nothing on an ordinary prompt', () => {
    const root = tmp('fankeel-hook-');
    seed(root, askEntry());
    assert.equal(run({ session_id: MINE, cwd: root, prompt: 'what does the judge think?' }), '');
});

test('/fankeel in an ask session gets the init block, not stage rules, and leaves the entry alone', () => {
    const root = tmp('fankeel-hook-');
    seed(root, askEntry());
    const out = run({ session_id: MINE, cwd: root, prompt: '/fankeel' });
    assert.doesNotMatch(out, /stage rules:/);
    assert.doesNotMatch(out, /FANKEEL ACTIVE — /);
    assert.equal(readEntry(root).stage, 'ask');
});

test('a task entry still gets its stage rules', () => {
    const root = tmp('fankeel-hook-');
    seed(root, { active: true, stage: 'build', class: 'bounded', task: 'demo', started: stamp(), updated: stamp() });
    const ctx = JSON.parse(run({ session_id: MINE, cwd: root, prompt: 'go on' })).hookSpecificOutput.additionalContext;
    assert.match(ctx, /FANKEEL ACTIVE — demo @ build/);
    assert.match(ctx, /stage rules:/);
});
```

2. Run it and watch it fail:

```
node --test tests/inject-ask.test.js
```

The first two tests fail: today the ask entry takes the active path and prints `FANKEEL ACTIVE —  @ ask` with `stage rules:`.

3. Write the implementation. In `hooks/inject.js`, replace line 27:

```js
const { positionIn, controlling, ASK } = require('../lib/stages.js');
```

4. In `hooks/inject.js`, replace lines 113-117 (the comment above `initOnly`, `initOnly` itself and the `if` that reads it) with:

```js
    // A session that has only run `/fankeel` holds an entry with no task. It is
    // visible to its neighbours and it is not yet in the mode: its prompts stay
    // on the cheap path below, and a second `/fankeel` still gets the init block.
    // ask-3: so does one that has only run `/fankeel-ask` — `judge.js open`
    // writes `{ active: true, stage: 'ask', class: 'ask', task: '' }`
    // (lib/stages.js ASK). A judge's question is not a task: no stage rules,
    // no claims, and hooks/compact.ts `compacts` leaves it out the same way.
    const noTask = Boolean(mine) && mine.active === true && !mine.task
        && (mine.stage === 'init' || mine.stage === ASK.stage);
    if (!mine || mine.active !== true || noTask) {
```

5. In `hooks/inject.js`, in `finish` (line 183 before the edit), replace the `initBadge` call with:

```js
            initBadge(dir, sessionId, noTask ? null : mine, starting, root);
```

6. Run it and watch it pass:

```
node --test tests/inject-ask.test.js
node --test tests/inject.test.js
```

7. Commit: `git add hooks/inject.js tests/inject-ask.test.js` and `git commit -m "fix: an ask entry gets no stage rules (ask-3)"`.

## Task 2: compact.ts 不為 ask entry 壓縮

**Files:**
- Modify: `hooks/compact.ts` — :25-26 的註解改寫；`isActive` 之後新增 export `compacts`；:167 改用 `compacts`
- Read: `hooks/pane.ts` — :2、:211、:761-767、:789 用 `isActive`，ask entry 要繼續開 Pane
- Read: `tests/compact.test.js` — `fake`、`handlerOf`、`fire` 的寫法（:14-54），新測試照抄
- Test: `tests/compact-ask.test.js`

**Interfaces:**
- Consumes: none
- Produces: `compacts(entry: Entry | null): boolean` exported from `hooks/compact.ts` — `isActive(entry)` and not (`stage === 'ask'` with no `task`)

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/compact-ask.test.js`, write:

```js
'use strict';

// ask-3 (docs/90-agent/todo/ask-3.md): an entry that has only run /fankeel-ask
// (scripts/judge.js open, lib/stages.js ASK) is active, so hooks/pane.ts opens
// the Pane on it (entry-9), but it is no task, so hooks/compact.ts never
// compacts it — not past compact.at and not when awayAt is set.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'compact.ts')).href);
const ID = 'abcdef12-0000-4000-8000-0000000000a3';
const ROOT = 'F:/proj/sub';
const ask = { active: true, stage: 'ask', class: 'ask', task: '' };
const live = { active: true, stage: 'build', class: 'bounded', task: 'demo' };

function fake(entry, tokens) {
    const calls = [];
    const files = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(entry) };
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            usage: async () => ({ startedAt: 0, context: { tokens, window: 1000000 }, rateLimits: [] }),
            id: async () => ID,
            root: async () => ROOT,
            compact: async (input) => { calls.push(input); return {}; },
        },
        fs: {
            exists: async (p) => Object.prototype.hasOwnProperty.call(files, p),
            read: async (p) => files[p],
            stat: async (p) => {
                if (!Object.prototype.hasOwnProperty.call(files, p)) throw new Error('ENOENT');
                return { kind: 'file', size: 0, mtimeMs: 0, isLink: false };
            },
        },
        env: { get: async () => undefined },
        clock: { sleep: async () => {} },
        ui: { log: () => {}, invalidate: () => {} },
    };
    return { $, calls };
}

function handlerOf(mod) {
    let handler;
    mod.register((name, fn) => { if (name === 'turn.complete') handler = fn; });
    return handler;
}

async function fire(handler, $) {
    await handler($, { answer: '', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' }, async () => ({ text: 'ok' }));
    await new Promise((r) => setImmediate(r));
}

test('an ask entry stays active for the Pane but does not compact', async () => {
    const mod = await load();
    assert.equal(mod.isActive(ask), true);
    assert.equal(mod.compacts(ask), false);
    assert.equal(mod.compacts(live), true);
    assert.equal(mod.compacts({ active: true, stage: 'init', task: '' }), false);
    assert.equal(mod.compacts(null), false);
});

test('an ask-only session past compact.at is not compacted', async () => {
    const { $, calls } = fake(ask, 900000);
    await fire(handlerOf(await load()), $);
    assert.equal(calls.length, 0);
});

test('an ask-only session with awayAt is not compacted either', async () => {
    const { $, calls } = fake({ ...ask, awayAt: Date.now() }, 10);
    await fire(handlerOf(await load()), $);
    assert.equal(calls.length, 0);
});

test('a task session past compact.at still compacts', async () => {
    const { $, calls } = fake(live, 900000);
    await fire(handlerOf(await load()), $);
    assert.equal(calls.length, 1);
});
```

2. Run it and watch it fail:

```
node --test tests/compact-ask.test.js
```

The first test fails on `mod.compacts is not a function`; the second on `calls.length` 1.

3. Write the implementation. In `hooks/compact.ts`, replace lines 25-30 (the comment above `isActive` and `isActive` itself) with:

```ts
// hooks/inject.js noTask: active is exactly true, and an entry that only ran
// /fankeel (stage init, no task) is not in the mode yet. hooks/pane.ts opens
// the Pane on every entry this keeps, the ask entry among them (entry-9).
export function isActive(entry: Entry | null): boolean {
  if (!entry || entry.active !== true) return false
  return !(entry.stage === 'init' && !entry.task)
}

// ask-3: scripts/judge.js open writes { active: true, stage: 'ask', class: 'ask',
// task: '' } for a /fankeel-ask with no task (lib/stages.js ASK). It keeps the
// Pane, but a judge's question is no task to compact for, away or not.
export function compacts(entry: Entry | null): boolean {
  if (!entry || !isActive(entry)) return false
  return !(entry.stage === 'ask' && !entry.task)
}
```

4. In `hooks/compact.ts`, in the `turn.complete` handler, replace the line `if (!found || !isActive(found.entry)) return out` with:

```ts
      if (!found || !compacts(found.entry)) return out
```

5. Run it and watch it pass:

```
node --test tests/compact-ask.test.js
node --test tests/compact.test.js
node --test tests/pane.test.js
```

`tests/pane.test.js:1773` seeds an ask entry and expects the Pane; it must stay green.

6. Commit: `git add hooks/compact.ts tests/compact-ask.test.js` and `git commit -m "fix: an ask entry never compacts (ask-3)"`.

## Task 3: design skill 照實說 `design.skill` 怎麼讀

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — :144-145 的括號 `(the injected mockup rule names them all)` 改成從 `task.js profile show` 讀，同行 `, and a single name reads as a list of one` 縮成 ` or a single name`；行數不變，19397 B → 19390 B
- Read: `scripts/task.js` — `cmdProfile` 的 `show`（:1381-1386）印出全部鍵
- Read: `tests/hook-reads-profile.test.js` — :50-62 要求 `SKILL.md:144` 仍含 `` `design.skill` ``
- Read: `tests/skill-size.test.js` — :25 `'fankeel-design': 19400`，本組擁有但不改：改寫後 19390 B
- Read: `docs/90-agent/reference/profile-keys.md` — :29 的 `design.skill` 列（C 組擁有，本組不改）
- Test: `tests/design-skill-inject.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test. In `tests/design-skill-inject.test.js`, write:

```js
'use strict';

// profile-7 (docs/90-agent/todo/profile-7.md): no hook or lib file reads
// design.skill except lib/profile.js, which defines it, so the design skill
// must not say an injected rule lists it. The design stage reads it itself.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SKILL = path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md');
const KEY = /['"`]design\.skill['"`]/;

test('the design skill reads design.skill from task.js profile show, not from an injection', () => {
    const text = fs.readFileSync(SKILL, 'utf8').replace(/\s+/g, ' ');
    assert.doesNotMatch(text, /injected mockup rule/);
    assert.match(text, /`design\.skill` is a list or a single name; every entry when the profile sets it \(read it from `node <plugin>\/scripts\/task\.js profile show`\)/);
});

test('line 144, which profile-keys.md cites, still names design.skill', () => {
    const lines = fs.readFileSync(SKILL, 'utf8').split(/\r?\n/);
    assert.match(lines[143], /`design\.skill`/);
});

test('no hook and no lib file but lib/profile.js names design.skill, so nothing injects it', () => {
    const found = [];
    for (const dir of ['hooks', 'lib']) {
        for (const name of fs.readdirSync(path.join(ROOT, dir))) {
            if (!/\.(js|ts)$/.test(name) || (dir === 'lib' && name === 'profile.js')) continue;
            if (KEY.test(fs.readFileSync(path.join(ROOT, dir, name), 'utf8'))) found.push(dir + '/' + name);
        }
    }
    assert.deepEqual(found, [], 'a file now reads design.skill: say so in skills/fankeel-design/SKILL.md');
});
```

2. Run it and watch it fail:

```
node --test tests/design-skill-inject.test.js
```

The first test fails on `injected mockup rule`.

3. Write the implementation. In `skills/fankeel-design/SKILL.md`, replace lines 144-145 — today line 144 is `they go to the tune loop as one request. Also name the installed design skills to load: `design.skill` is a list, and a single name reads as a list of one; every entry when the profile sets it (the injected` and line 145 begins `mockup rule names them all) and otherwise` — with these two lines, so the file stays 331 lines and 19390 bytes (19397 at HEAD; cap 19400 in `tests/skill-size.test.js:25`):

```md
they go to the tune loop as one request. Also name the installed design skills to load: `design.skill` is a list or a single name; every entry when the profile sets it (read it
from `node <plugin>/scripts/task.js profile show`) and otherwise the ones you judge fit, from `taste-skill:taste-skill`, `taste-skill:soft-skill`,
```

4. Measure the file against the cap before the tests; expect `331` lines and `19390` bytes, and if bytes exceed 19400, shorten the new words in lines 144-145 — do not raise `CAPS['fankeel-design']`:

```
wc -l -c skills/fankeel-design/SKILL.md
```

5. Run it and watch it pass:

```
node --test tests/design-skill-inject.test.js
node --test tests/skill-size.test.js
node --test tests/hook-reads-profile.test.js
node --test tests/design-skill.test.js
```

6. Commit: `git add skills/fankeel-design/SKILL.md tests/design-skill-inject.test.js` and `git commit -m "docs: design skill reads design.skill from profile show (profile-7)"`.

## Coverage

| promise | task |
|---|---|
| ask-3 要做成：查明兩處是否把 stage 為 ask 的 entry 算成任務；若是，排除它。（`hooks/inject.js:116`） | Task 1 |
| ask-3 要做成：同上，`hooks/compact.ts:27-30` | Task 2 |
| ask-3 完成條件：測試在只有 ask entry 的 session 斷言不觸發自動壓縮 | Task 2 |
| ask-3 完成條件：也不注入站規則 | Task 1 |
| profile-7 要做成：skills/fankeel-design/SKILL.md 約 144 行 the injected mockup rule names them all 改成 read design.skill from task.js profile show and load every entry | Task 3 |
| profile-7 完成條件：那句不再說 injected、改說從 task.js profile show 讀 | Task 3 |
| profile-7 完成條件：tests/hook-reads-profile.test.js 仍綠 | Task 3 |
| 索引 B 列 owns：`tests/skill-size.test.js`（fankeel-design 上限 19400）不被推過 | Task 3（縮字，19390 B，上限不動） |
| profile-7 完成條件：profile-keys.md 的 design.skill 列判決改成一致 | struck — `docs/90-agent/reference/profile-keys.md` 屬 C 組；寫在 notes 檔交給擁有者 |
| design.md §1–3、Approach 檔案表、proves it done | struck — 屬 H、I 組（Pane 與 spend），不在本組列 |
