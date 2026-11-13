---
status: design-intent
last_verified: 2026-11-13
---

# Gate 一次寫對 — A 組（程式庫）Implementation Plan

**Goal:** 補上 B、C 兩組要用的程式庫函式：intercepts 記放行與首次通過率、四行接進題目與剝掉四行、gate 的機械修正，以及已答題比對時剝掉四行。
**Architecture:** 三個任務各改一層。Task 1 讓 `intercept` 帶 `fixed`，讓 `summary()` 把 `pass` 列排除在 `total` 之外，另算 `gates`，`sessions.js --intercepts` 多印一行。Task 2 在 `lib/plain.js` 加 `withPlain`、`stripPlain`、`answerKeyed`，換掉 `PLAIN_RULE` 的字面，並讓 `lib/gates.js`、`lib/replay.js` 用剝過四行的題目句找答案。Task 3 在 `lib/handoff.js` 加 `fixGate`，並讓 `answeredOf` 回傳剝過四行的題目句。
**Tech Stack:** Node.js >=22.13（`package.json` 的 `engines`），沒有任何相依套件；測試用 `node:test` 與 `node:assert/strict`。
**Spec:** [2026-11-13-gate-first-try-design.md](2026-11-13-gate-first-try-design.md)（本組負責 §1、§2、§4 的程式庫部分；索引：[2026-11-13-gate-first-try-index.md](2026-11-13-gate-first-try-index.md)）

## Global Constraints

- Node 版本下限 `>=22.13`（`package.json` `engines.node`）；`package.json` 沒有 `dependencies`，不得新增相依套件。
- 縮排照各檔原樣：`lib/*.js` 四格；`scripts/sessions.js` 兩格；`tests/intercepts.test.js`、`tests/sessions-intercepts.test.js` 四格；新測試檔 `tests/plain-stem.test.js`、`tests/gate-fix.test.js` 用四格。
- `lib/` 不得 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 每個 hook 在每條路徑都 exit 0（`CONTRIBUTING.md:22`）；`lib/intercepts.js` 檔頭：「Nothing here may throw, and nothing here changes a decision」（`lib/intercepts.js:7`）。`lib/hook.js` 的 `intercept` 整段包在 `try` 裡，維持不變。
- 每個 export 的名字都要有 importer；新檔要先 `git add`，`tests/source.test.js` 才看得到（`CONTRIBUTING.md:24`）。本組新 export 的 `withPlain`、`stripPlain`、`answerKeyed`、`fixGate` 都由本組測試檔與 `lib/` 引用。
- `lib/handoff.js <-> lib/plain.js` 已是既有循環（`.fankeel/map.md` 的 import cycles；`lib/plain.js:10` 在檔頂 require `./handoff.js`）。`lib/handoff.js` 只在函式內 require `./plain.js`（`lib/handoff.js:387`、`:390`），本組照這個做法，不在檔頂 require。
- `MAX_HEADER_WIDTH = 12`（`lib/handoff.js:258`）；`gateHeader(from, to)` 超過 12 欄時回傳 `→<To>`（`lib/handoff.js:306-309`）。
- `tests/gate-plain.test.js:112`（`/\`plain\`[\s\S]*Subject beside verb/`）與 `:151-155`（`PLAIN_RULE` 含 `plainLines` 的四個中文字首）必須對新的 `PLAIN_RULE` 照樣通過。
- 被派出的 implementer 只跑自己任務的測試指令，不跑整套；整組提交前由上層跑 `suite.js --fast`。
- 版本號由 C 組 bump，本組不動 `scripts/version.js`。

## Risks

- `summary()` 回傳多了 `gates`，`tests/station-intercepts.test.js:77`、`:97`、`tests/pane-state.test.js:192`、`tests/session-card-tab.test.js:26` 都 `deepEqual` `{ total: 0, byRule: [], recent: [] }` — Task 1 — 這幾個值來自 `lib/station.js` 的 `NO_INTERCEPTS()`（`lib/station.js:520-522`，沒有日誌或日期不重疊時直接回它，不呼叫 `summary`），所以應該不受影響；Task 1 第 6 步跑 `tests/station-intercepts.test.js` 確認，失敗時回報，不改那些檔（不屬本組）。
- `lib/plain.js` 在檔頂 require `lib/handoff.js`，若 Task 3 在 `lib/handoff.js` 檔頂 require `./plain.js` 會讀到半成品的 exports — Task 3 — 只在 `answeredOf` 函式內 require，第 4 步跑 `node -e` 兩種載入順序確認。
- transcript 的 tool_use 記的是原題還是改寫版，沒有實測過（索引第五點）— Task 2 — 測試把兩種題目句都跑一遍。
- `answeredOf` 的 `lead` 比對：answer 檔的 `questions[0].question` 可能是改寫版，也可能是原題 — Task 3 — 測試兩種都放。

## Task 1: intercepts 記放行與首次通過率

**Files:**
- Modify: `lib/intercepts.js` — `DECISIONS` 加 `pass`；新的模組內常數 `noGates` 與函式 `gatesOf`（都不 export）；`summary()` 排除 `pass` 列並回傳 `gates`；`rowOf()` 在 `o.fixed === true` 時帶 `fixed: true`
- Modify: `lib/hook.js` — `intercept()` 把 `more.fixed` 傳給 `rowOf`
- Modify: `scripts/sessions.js` — `interceptsReport()` 多印 `stage gates N, first try M (P%)`
- Read: `lib/station.js` — `NO_INTERCEPTS`、`safeSummary`、`interceptsOf`（`:508-524`），確認站台不受新欄位影響
- Read: `tests/station-intercepts.test.js` — 要維持通過的 `deepEqual`
- Test: `tests/intercepts.test.js`
- Test: `tests/sessions-intercepts.test.js`

**Interfaces:**
- Consumes: none
- Produces: `noGates() → { n: 0, firstTry: 0 }`、`gatesOf(rows: object[]) → { n: number, firstTry: number }`（`lib/intercepts.js` 模組內，不 export，供 `summary()` 用）；`intercept(rule: string|null, decision: string, extra?: { reason?: string, digest?: string, fixed?: boolean }) → boolean`，`extra.fixed === true` 時那一列多 `fixed: true`，否則沒有這個欄位；`rowOf(o)` 同樣只在 `o.fixed === true` 時帶 `fixed: true`；`summary(root, opts) → { total, byRule, recent, gates: { n: number, firstTry: number } }`（ENOENT 回 `{ total: 0, byRule: [], recent: [], gates: { n: 0, firstTry: 0 } }`，讀檔失敗另加 `error`）；`DECISIONS = ['deny', 'ask', 'block', 'queued', 'answered', 'pass']`；`node scripts/sessions.js --intercepts` 在 `gates.n > 0` 時最後一行印 `stage gates <N>, first try <M> (<P>%)`，`P = Math.round(100 * M / N)`，`total` 為 0 時只印這一行。`gate-pass` 列由 B 組在 stage gate 放行時寫，受控站與非受控站都記；`gatesOf` 不看 `mode`，兩種都算。

**Dispatch:** implementer, opus — 程式碼都寫在步驟裡，照抄並跑測試。

1. Write the failing test。在 `tests/intercepts.test.js`，把 `summary with no log is empty; an unreadable directory carries error` 整個測試換成下面這段，並在它後面加兩個新測試：

```js
test('summary with no log is empty; an unreadable directory carries error', () => {
    assert.deepEqual(lib.summary(project(), { since: '2026-11-11' }), { total: 0, byRule: [], recent: [], gates: { n: 0, firstTry: 0 } });
    const root = project();
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'intercepts'), 'not a directory');
    const out = lib.summary(root, { since: '2026-11-11' });
    assert.equal(out.total, 0);
    assert.equal(typeof out.error, 'string');
    assert.deepEqual(out.gates, { n: 0, firstTry: 0 });
});

// design 2026-11-13 gate-first-try §4: a pass row is not an intercept, and a
// pass with no gate deny since the last pass of its session and stage is a first try.
test('summary leaves pass rows out of total, byRule and recent, and counts first-try stage gates', () => {
    const root = project();
    const at = (s) => '2026-11-11T03:00:' + String(s).padStart(2, '0') + '.000Z';
    const gate = (over) => row(Object.assign({ hook: 'gate', rule: 'gate-pass', decision: 'pass', stage: 'plan', mode: 'present', digest: 'Plan -> Build | fankeel : t' }, over));
    // Written out of time order: summary sorts by `at` before it walks back.
    lib.record(root, gate({ at: at(1) }));
    lib.record(root, gate({ at: at(0), rule: 'gate19-format', decision: 'deny' }));
    lib.record(root, gate({ at: at(2) }));
    lib.record(root, gate({ at: at(3), stage: 'build' }));
    lib.record(root, row({ at: at(4), stage: 'build' }));
    lib.record(root, gate({ at: at(5), stage: 'build' }));
    lib.record(root, gate({ at: at(6), session: 'bbbbbbbb-0000-4000-8000-000000000002' }));
    const s = lib.summary(root, {});
    assert.equal(s.total, 2);
    assert.deepEqual(s.byRule.map((g) => [g.hook, g.rule, g.n]), [['gate', 'gate19-format', 1], ['guard', 'delete', 1]]);
    assert.equal(s.recent.length, 2);
    assert.ok(s.recent.every((r) => r.decision !== 'pass'));
    // at(1) follows the deny at(0): not a first try. at(2) stops at the pass at(1).
    // at(3) and at(5) are build, where only a guard ask came between. at(6) is another session.
    assert.deepEqual(s.gates, { n: 5, firstTry: 4 });
    assert.deepEqual(lib.summary(root, { session: SID }).gates, { n: 4, firstTry: 3 });
});

test('rowOf copies fixed only when it is true', () => {
    const payload = { session_id: SID, tool_input: { questions: [{ question: 'Plan -> Build | fankeel : t' }] } };
    const base = { at: '2026-11-11T03:00:00.000Z', payload, data: null, hook: 'gate', rule: 'gate-pass', decision: 'pass' };
    assert.equal(lib.rowOf(Object.assign({ fixed: true }, base)).fixed, true);
    assert.equal('fixed' in lib.rowOf(Object.assign({ fixed: 'yes' }, base)), false);
    assert.equal('fixed' in lib.rowOf(base), false);
});
```

2. Write the failing test。在 `tests/intercepts.test.js`，`const PRE = …` 那行之後加一個經由真的 `lib/hook.js` `run()` 跑 `intercept` 的測試（腳本取名 `gate.js`，所以列的 `hook` 是 `gate`）：

```js
test('intercept(): extra.fixed reaches the row; without it the row has no fixed field', () => {
    const probe = tmp('fankeel-intercepts-probe-');
    const script = path.join(probe, 'gate.js');
    fs.writeFileSync(script, 'const { run, intercept } = require(' + JSON.stringify(path.join(__dirname, '..', 'lib', 'hook.js')) + ');\n'
        + 'run((input) => { const p = JSON.parse(input); intercept(\'gate-pass\', \'pass\', { digest: \'Plan -> Build | fankeel : t\', fixed: p.fixed }); });\n');
    const root = seeded({});
    for (const fixed of [true, undefined]) {
        spawnSync(process.execPath, [script], {
            cwd: root, encoding: 'utf8', input: JSON.stringify({ session_id: SID, cwd: root, fixed }),
            env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        });
    }
    const rows = lines(root);
    assert.deepEqual(rows.map((r) => [r.hook, r.rule, r.decision, r.digest, r.fixed]), [
        ['gate', 'gate-pass', 'pass', 'Plan -> Build | fankeel : t', true],
        ['gate', 'gate-pass', 'pass', 'Plan -> Build | fankeel : t', undefined],
    ]);
    assert.equal('fixed' in rows[1], false);
});
```

3. Write the failing test。在 `tests/sessions-intercepts.test.js` 檔尾加：

```js
// design 2026-11-13 gate-first-try §4: the pass rows a stage gate leaves.
function gated() {
    const root = tmp('fankeel-sessions-intercepts-gates-');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    const row = (o) => lib.record(root, Object.assign({ at: '2026-11-11T03:00:00.000Z', session: A, task: 'task-20261111T131810', agent: '', stage: 'plan', hook: 'gate', rule: 'gate-pass', decision: 'pass', digest: 'Plan -> Build | fankeel : t', mode: 'present' }, o));
    return { root, row };
}

test('stage gates and first try follow the total; pass rows are not in it', async () => {
    const { root, row } = gated();
    row({ at: '2026-11-11T03:00:00.000Z', rule: 'gate19-format', decision: 'deny' });
    row({ at: '2026-11-11T03:00:01.000Z' });
    row({ at: '2026-11-11T03:00:02.000Z', stage: 'build' });
    row({ at: '2026-11-11T03:00:03.000Z', stage: 'build', hook: 'guard', rule: 'delete', decision: 'ask' });
    row({ at: '2026-11-11T03:00:04.000Z', stage: 'build' });
    row({ at: '2026-11-11T03:00:05.000Z', session: B });
    const out = await main(['--intercepts', '--root', root]);
    assert.deepEqual(out.split('\n'), ['gate  gate19-format  1  deny=1', 'guard  delete  1  ask=1', 'total 2', 'stage gates 4, first try 3 (75%)']);
});

test('only pass rows: the gate line alone, not 沒有攔截', async () => {
    const { root, row } = gated();
    row({});
    assert.equal(await main(['--intercepts', '--root', root]), 'stage gates 1, first try 1 (100%)');
    assert.equal(interceptsReport(root, { session: B }), '沒有攔截');
});
```

4. Run it and watch it fail:

```
node --test tests/intercepts.test.js tests/sessions-intercepts.test.js
```

預期失敗：`gates` 不存在、`total` 把 pass 列算進去、`fixed` 沒寫進列、沒有 `stage gates` 那行。

5. Write the minimal implementation。

在 `lib/intercepts.js`，把第 12 行 `DECISIONS` 換成：

```js
// `pass` is a stage gate let out (design 2026-11-13 gate-first-try §4): it is
// logged so summary() can count first tries, and is never an intercept.
const DECISIONS = ['deny', 'ask', 'block', 'queued', 'answered', 'pass'];
```

在 `lib/intercepts.js`，把整個 `summary()`（`:57-91`，含上方註解）換成下面這段（`gatesOf` 放在它前面）：

```js
const noGates = () => ({ n: 0, firstTry: 0 });

// design 2026-11-13 gate-first-try §4: every pass row is a stage gate let out;
// it is a first try when, walking back over the rows of its own session and
// stage to the pass before it, none is gate.js's deny.
function gatesOf(rows) {
    const sorted = rows.slice().sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0));
    let n = 0;
    let firstTry = 0;
    sorted.forEach((r, i) => {
        if (r.decision !== 'pass') return;
        n += 1;
        let denied = false;
        for (let j = i - 1; j >= 0; j--) {
            const p = sorted[j];
            if (p.session !== r.session || p.stage !== r.stage) continue;
            if (p.decision === 'pass') break;
            if (p.hook === 'gate' && p.decision === 'deny') { denied = true; break; }
        }
        if (!denied) firstTry += 1;
    });
    return { n, firstTry };
}

// The day files from `since` to `until` (YYYY-MM-DD, both inclusive, either left out). ENOENT is "no log yet"; any
// other failure is reported, never thrown, so a page can tell the two apart.
// A pass row is left out of total, byRule and recent — the station and the
// task card read total as the number of intercepts — and counted in `gates`.
function summary(root, opts) {
    const o = opts || {};
    let names;
    try {
        names = fs.readdirSync(dirFor(root)).filter((n) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(n)).sort();
    } catch (e) {
        if (e && e.code === 'ENOENT') return { total: 0, byRule: [], recent: [], gates: noGates() };
        return { total: 0, byRule: [], recent: [], gates: noGates(), error: String((e && e.message) || e) };
    }
    const rows = [];
    try {
        for (const n of names) {
            if (o.since && n.slice(0, 10) < o.since) continue;
            if (o.until && n.slice(0, 10) > o.until) continue;
            rows.push(...parseLines(fs.readFileSync(path.join(dirFor(root), n), 'utf8')));
        }
    } catch (e) {
        return { total: 0, byRule: [], recent: [], gates: noGates(), error: String((e && e.message) || e) };
    }
    // An omitted session or task (null or undefined) is no filter; task '' is the rows with no task.
    const kept = rows.filter((r) => (o.session == null || r.session === o.session) && (o.task == null || r.task === o.task));
    const counted = kept.filter((r) => r.decision !== 'pass');
    const groups = new Map();
    for (const r of counted) {
        const key = r.hook + '\0' + r.rule;
        const g = groups.get(key) || { hook: r.hook, rule: r.rule, n: 0, decisions: {} };
        g.n += 1;
        g.decisions[r.decision] = (g.decisions[r.decision] || 0) + 1;
        groups.set(key, g);
    }
    const byRule = [...groups.values()].sort((a, b) => b.n - a.n || a.hook.localeCompare(b.hook) || a.rule.localeCompare(b.rule));
    const recent = counted.slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, RECENT);
    return { total: counted.length, byRule, recent, gates: gatesOf(kept) };
}
```

在 `lib/intercepts.js`，把整個 `rowOf()` 換成：

```js
// `fixed` is there only when the hook mended or substituted the gate it let
// out (design 2026-11-13 gate-first-try §4); every other row has no such field.
function rowOf(o) {
    const payload = o.payload || {};
    const data = o.data || null;
    const row = {
        at: o.at || new Date().toISOString(),
        session: typeof payload.session_id === 'string' ? payload.session_id : '',
        task: taskOf(data),
        agent: typeof payload.agent_type === 'string' ? payload.agent_type : '',
        stage: data && typeof data.stage === 'string' ? data.stage : '',
        hook: String(o.hook || ''),
        rule: String(o.rule || 'other'),
        decision: String(o.decision || ''),
        digest: digestOf(payload, o.digest),
        mode: modeOf(data),
    };
    if (o.fixed === true) row.fixed = true;
    return row;
}
```

在 `lib/hook.js` 的 `intercept()`，把 `lib.record(root, lib.rowOf({ … }))` 那三行換成：

```js
        return lib.record(root, lib.rowOf({
            at: new Date().toISOString(), payload, data, hook: current.hook,
            rule: rule || lib.ruleOf(more.reason), decision, digest: more.digest, fixed: more.fixed,
        }));
```

在 `scripts/sessions.js`，把整個 `interceptsReport()` 換成（兩格縮排）：

```js
function interceptsReport(root, opts) {
  const { summary, DECISIONS } = require('../lib/intercepts.js');
  const o = opts || {};
  const s = summary(root, { since: o.since || null, until: o.until || null, session: o.session || null, task: o.task == null ? null : o.task });
  if (s.error) return '攔截日誌讀不到：' + s.error;
  // design 2026-11-13 gate-first-try §4: stage gates let out, and how many went out on the first try.
  const g = s.gates && s.gates.n > 0 ? s.gates : null;
  const rate = g ? 'stage gates ' + g.n + ', first try ' + g.firstTry + ' (' + Math.round(100 * g.firstTry / g.n) + '%)' : null;
  if (!s.total) return rate || '沒有攔截';
  const lines = s.byRule.map((g) => g.hook + '  ' + g.rule + '  ' + g.n + '  '
    + DECISIONS.filter((d) => g.decisions[d]).map((d) => d + '=' + g.decisions[d]).join(','));
  lines.push('total ' + s.total);
  if (rate) lines.push(rate);
  return lines.join('\n');
}
```

6. Run it and watch it pass，連同站台那份要維持通過的測試：

```
node --test tests/intercepts.test.js tests/sessions-intercepts.test.js tests/station-intercepts.test.js
```

`tests/station-intercepts.test.js` 若失敗，不要改它，回報失敗的斷言（見 Risks 第一條）。

7. Commit:

```
git add lib/intercepts.js lib/hook.js scripts/sessions.js tests/intercepts.test.js tests/sessions-intercepts.test.js
git commit -m "feat: intercepts log stage gate passes and count first tries"
```

## Task 2: 四行接題與剝四行的工具

**Files:**
- Modify: `lib/plain.js` — 新增並 export `withPlain`、`stripPlain`、`answerKeyed`；`PLAIN_RULE` 換成索引的字面
- Modify: `lib/gates.js` — `gatesFrom` 用 `answerKeyed` 找答案，`question` 存剝過四行的題目句
- Modify: `lib/replay.js` — `eventsOf` 的 gate 事件同上
- Read: `tests/gate-plain.test.js` — `:112` 與 `:151-155` 對 `PLAIN_RULE` 的斷言，要照樣通過
- Read: `tests/replay.test.js` — `said`、`result`、`use` 的 transcript 列寫法（`:13-18`）
- Test: `tests/plain-stem.test.js`

**Interfaces:**
- Consumes: none
- Produces: `withPlain(question: string, plain: object) → string`（回傳 `question + '\n\n' + plainLines(plain)`；`plainPrinted(question, plain)` 為真，或 `plain` 的 `done`、`result`、`decide`、`risk` 有一個不是非空字串時，原樣回傳 `question`）；`stripPlain(text: string) → string`（第一個 `\n\n` 之後那一行以 `做了什麼：` 或 `Done: ` 開頭時，從那個 `\n\n` 起剪到結尾；否則原樣；不是字串回傳 `''`）；`answerKeyed(answers: object, question: string) → any`（`answers` 有自己的 `question` 鍵就回它的值；否則回第一個 `stripPlain(key) === stripPlain(question)` 的鍵的值；都沒有回 `undefined`）；`PLAIN_RULE` 的新字面（見第 4 步）。

**Dispatch:** implementer, opus — 程式碼都寫在步驟裡，照抄並跑測試。

1. Write the failing test。新建 `tests/plain-stem.test.js`：

```js
'use strict';

// design 2026-11-13 gate-first-try §1: hooks/gate.js puts the four plain lines
// under the gate's question, so the answer is keyed by the question with them.
// withPlain adds them, stripPlain takes them off again, and answerKeyed finds
// an answer whichever form of the question each side holds.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withPlain, stripPlain, answerKeyed, plainLines, PLAIN_RULE } = require('../lib/plain.js');
const { gatesFrom } = require('../lib/gates.js');
const replay = require('../lib/replay.js');

const GOOD = { done: '讀者讀了六個 hook。', result: '測試全部通過，因為 gate 有擋下空白欄位。', decide: '你要決定進不進 Build。', risk: '手機畫面沒有實際打開過。' };
const EN = { done: 'Read six hooks.', result: 'Tests pass.', decide: 'Go to Build or not.', risk: 'The phone page was not opened.' };
const Q = 'Plan -> Build | fankeel : t，要進下一站嗎？';

test('withPlain puts the four lines under the question after a blank line', () => {
    assert.equal(withPlain(Q, GOOD), Q + '\n\n' + plainLines(GOOD));
    assert.ok(withPlain(Q, GOOD).endsWith('還沒驗過或有風險：手機畫面沒有實際打開過。'));
    assert.equal(withPlain(Q, EN), Q + '\n\nDone: Read six hooks.\nResult: Tests pass.\nYou decide: Go to Build or not.\nNot checked or risky: The phone page was not opened.');
});

test('withPlain leaves the question alone when the lines are there or a part is missing', () => {
    const once = withPlain(Q, GOOD);
    assert.equal(withPlain(once, GOOD), once);
    assert.equal(withPlain(Q + '\n' + plainLines(GOOD), GOOD), Q + '\n' + plainLines(GOOD));
    assert.equal(withPlain(Q, Object.assign({}, GOOD, { risk: '' })), Q);
    assert.equal(withPlain(Q, Object.assign({}, GOOD, { decide: 3 })), Q);
    assert.equal(withPlain(Q, null), Q);
});

test('stripPlain cuts from the blank line before 做了什麼： or Done: to the end', () => {
    assert.equal(stripPlain(withPlain(Q, GOOD)), Q);
    assert.equal(stripPlain(withPlain(Q, EN)), Q);
    assert.equal(stripPlain(Q), Q);
    // Only the first blank line is looked at.
    assert.equal(stripPlain('A\n\nB\n\n做了什麼：x'), 'A\n\nB\n\n做了什麼：x');
    assert.equal(stripPlain('A\n\nnot plain'), 'A\n\nnot plain');
    assert.equal(stripPlain(undefined), '');
    assert.equal(stripPlain(7), '');
});

test('answerKeyed: its own key first, else the key whose stem matches, else undefined', () => {
    const long = withPlain(Q, GOOD);
    assert.equal(answerKeyed({ [Q]: 'Go to Build' }, Q), 'Go to Build');
    assert.equal(answerKeyed({ [long]: 'Go to Build' }, Q), 'Go to Build');
    assert.equal(answerKeyed({ [Q]: 'Go to Build' }, long), 'Go to Build');
    assert.deepEqual(answerKeyed({ [long]: ['a', 'b'] }, long), ['a', 'b']);
    assert.equal(answerKeyed({ other: 'x' }, Q), undefined);
    assert.equal(answerKeyed({}, Q), undefined);
    assert.equal(answerKeyed(null, Q), undefined);
    // An inherited name is not a key.
    assert.equal(answerKeyed({}, 'toString'), undefined);
});

test('PLAIN_RULE says hooks/gate.js shows the plain lines', () => {
    assert.match(PLAIN_RULE, /hooks\/gate\.js shows it/);
    assert.match(PLAIN_RULE, /one line each opening 做了什麼：\/結果：\/要你決定：\/還沒驗過或有風險：/);
    assert.doesNotMatch(PLAIN_RULE, /before asking, print/);
    // lib/render.js:257 puts it in every stage block; tests/render.test.js:579 caps that at 230 characters.
    assert.ok(PLAIN_RULE.length <= 230, String(PLAIN_RULE.length));
});

const T = (ms) => new Date(Date.UTC(2026, 10, 13, 1) + ms).toISOString();
// The answer is keyed by the rewritten question (hooks/resume.js:209 reads tool_response);
// the tool_use may hold either form, which nobody has measured.
const asked = (question) => [
    { type: 'assistant', requestId: 'r1', timestamp: T(0), message: { model: 'claude-opus-5', usage: { input_tokens: 1 }, content: [
        { type: 'tool_use', id: 'q1', name: 'AskUserQuestion', input: { questions: [{ header: 'Plan→Build', question, options: [{ label: 'Go to Build' }, { label: 'Stay in Plan' }] }] } }] } },
    { type: 'user', timestamp: T(1000), toolUseResult: { answers: { [withPlain(Q, GOOD)]: 'Go to Build' } },
        message: { content: [{ type: 'tool_result', tool_use_id: 'q1', content: 'answered' }] } },
];

test('gatesFrom finds the answer for either form of the question, and stores the stem', () => {
    for (const question of [Q, withPlain(Q, GOOD)]) {
        const [g] = gatesFrom(asked(question), [], replay.answerOf);
        assert.equal(g.picked, 'Go to Build');
        assert.equal(g.question, Q);
    }
});

test('replay finds the same answer for either form of the question', () => {
    for (const question of [Q, withPlain(Q, GOOD)]) {
        const gate = replay.eventsOf(asked(question), {}).events.find((e) => e.kind === 'gate');
        assert.equal(gate.qs[0].a, 'Go to Build');
        assert.equal(gate.qs[0].q, Q);
        assert.equal(gate.qs[0].own, false);
    }
});
```

2. Run it and watch it fail:

```
node --test tests/plain-stem.test.js
```

預期失敗：`withPlain is not a function`（`lib/plain.js` 還沒有這三個名字）。

3. Write the minimal implementation。在 `lib/plain.js`，`plainPrinted()` 之後、`module.exports` 之前加：

```js
// design 2026-11-13 gate-first-try §1: hooks/gate.js puts the four lines under
// the gate's first question, a blank line between. A question that already
// carries them, or a plain short of a part, goes back as it came.
function withPlain(question, plain) {
    if (typeof question !== 'string') return question;
    if (!plain || typeof plain !== 'object') return question;
    if (!PLAIN_PARTS.every(([key]) => typeof plain[key] === 'string' && plain[key] !== '')) return question;
    if (plainPrinted(question, plain)) return question;
    return question + '\n\n' + plainLines(plain);
}

// The question withPlain was handed: from the first blank line to the end
// when the line after it opens the first plain part, in either language.
function stripPlain(text) {
    if (typeof text !== 'string') return '';
    const at = text.indexOf('\n\n');
    if (at < 0) return text;
    return /^(?:做了什麼：|Done: )/.test(text.slice(at + 2)) ? text.slice(0, at) : text;
}

// An answer to `question` from AskUserQuestion's `answers`, whose keys are the
// question as the user saw it — with the four lines or without (the tool_use
// may hold the other form).
function answerKeyed(answers, question) {
    if (!answers || typeof answers !== 'object') return undefined;
    if (Object.prototype.hasOwnProperty.call(answers, question)) return answers[question];
    const stem = stripPlain(question);
    const key = Object.keys(answers).find((k) => stripPlain(k) === stem);
    return key === undefined ? undefined : answers[key];
}
```

4. 在 `lib/plain.js`，把第 217 行 `PLAIN_RULE` 換成索引 `## 共用介面` 的字面（217 字）：

```js
const PLAIN_RULE = 'Every gate: write `plain` in its `json gate` block, one line each opening 做了什麼：/結果：/要你決定：/還沒驗過或有風險：; hooks/gate.js shows it. Subject beside verb; no living verbs on things; keep 因為/所以; no abstract verb for a sentence.';
```

5. 在 `lib/plain.js`，把 `module.exports` 換成：

```js
module.exports = { PLAIN_RULE, PLAIN_SHAPE, plainProblem, plainLines, plainPrinted, withPlain, stripPlain, answerKeyed, MAX_SENTENCE_WIDTH, DECISION_RULE_FROM, DONE_HEADING, longSentences, bareCodes, optionCodes, TERMS, proseProblem, proseFindings, todoIds };
```

6. 在 `lib/gates.js`，第 16 行 `const { AWAY_QUESTION } = require('./context.js');` 之後加：

```js
// design 2026-11-13 gate-first-try §1: the answers are keyed by the question
// with its four plain lines; the stored question is the stem.
const { answerKeyed, stripPlain } = require('./plain.js');
```

7. 在 `lib/gates.js` 的 `gatesFrom()`，把 `const answer = answerOf(answers[q.question]);` 與 `question:` 那一行換成：

```js
                const answer = answerOf(answerKeyed(answers, q.question));
                out.push({
                    at: ask.at,
                    stage: stageWhen(moves, ask.at),
                    header: typeof q.header === 'string' ? q.header : '',
                    question: typeof q.question === 'string' ? clip(stripPlain(q.question), QUESTION_LEN) : '',
```

（`labels:` 起到 `});` 不動。）

8. 在 `lib/replay.js`，第 8 行 `const usage = require('./usage.js');` 之後加：

```js
// design 2026-11-13 gate-first-try §1: a gate's answer is keyed by the
// question with its four plain lines; the replay shows the stem.
const { answerKeyed, stripPlain } = require('./plain.js');
```

9. 在 `lib/replay.js` 的 `eventsOf()`，把 `const a = answerOf(answers[q.question]);` 與 `q: clip(q.question, GATE_CLIP),` 換成：

```js
                        const a = answerOf(answerKeyed(answers, q.question));
                        const labels = (Array.isArray(q.options) ? q.options : []).map((o) => o && o.label);
                        return {
                            q: clip(stripPlain(q.question), GATE_CLIP),
```

（`a:`、`own:`、`labels:` 三行不動。）

10. Run it and watch it pass，連同 `PLAIN_RULE` 與 replay、gates 的既有測試：

```
node --test tests/plain-stem.test.js tests/gate-plain.test.js tests/replay.test.js tests/leave.test.js
```

`tests/gate-plain.test.js` 裡斷言 controller block 印 `plain` 的兩行（`:114-115`）若因本任務以外的原因失敗，屬 B 組要刪的兩行，回報即可。

11. Commit:

```
git add lib/plain.js lib/gates.js lib/replay.js tests/plain-stem.test.js
git commit -m "feat: plain lines joined to and stripped from a gate question"
```

## Task 3: gate 機械修正與已答題剝四行

**Files:**
- Modify: `lib/handoff.js` — gate-19 開頭的 regex 提成常數 `GATE19`；新函式並 export `fixGate`；`answeredOf` 的 `question` 與 `lead` 用 `stripPlain`
- Read: `lib/plain.js` — `stripPlain`、`withPlain`（Task 2 產出）
- Read: `tests/gate.test.js` — `reaskRoot`（`:590-600`）的任務目錄與 answer 檔寫法
- Test: `tests/gate-fix.test.js`

**Interfaces:**
- Consumes: Task 2 的 `stripPlain(text: string) → string`、`withPlain(question: string, plain: object) → string`（`lib/plain.js`）
- Produces: `fixGate(questions: object[], next: string|null, route: string[]) → { questions: object[], fixed: string[] }`（深拷貝，不改輸入；`fixed` 只會含 `questions[0].header`、`questions[0].options[0].label`；輸入不是陣列或沒有第一題時回傳 `{ questions, fixed: [] }`，`questions` 是原輸入）；`answeredOf(root, data) → { stage, question, answer, stale, lead }[]`，`question` 是 `stripPlain(answers 的 key)`，`lead` 以剝過的句子比 `questions[0].question` 剝過的句子。

**Dispatch:** implementer, opus — 程式碼都寫在步驟裡，照抄並跑測試。

1. Write the failing test。新建 `tests/gate-fix.test.js`：

```js
'use strict';

// design 2026-11-13 gate-first-try §2: the two slips in a session's own gate a
// script can mend — a header that is not gateHeader, and option one right but
// for its case. And the plan stage's finding: answeredOf gives the question
// without the four plain lines hooks/gate.js puts under it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { fixGate, formatProblems, answeredOf } = require('../lib/handoff.js');
const { withPlain } = require('../lib/plain.js');

const ROUTE = ['survey', 'plan', 'build', 'verify', 'land'];
const gate = (over, one) => [Object.assign({ header: 'Plan→Build', question: 'Plan -> Build | fankeel : t，要進下一站嗎？', options: [
    { label: one || 'Go to Build (Recommended)', description: 'd' }, { label: 'Stay in Plan', description: 'd' }, { label: '暫停', description: 'd' }] }, over)];

test('a wrong header becomes gateHeader and the case of option one is mended; the input is not touched', () => {
    const asked = gate({ header: 'Plan' }, 'go to build (Recommended)');
    const before = JSON.stringify(asked);
    const got = fixGate(asked, 'build', ROUTE);
    assert.equal(JSON.stringify(asked), before);
    assert.equal(got.questions[0].header, 'Plan→Build');
    assert.equal(got.questions[0].options[0].label, 'Go to Build (Recommended)');
    assert.deepEqual(got.fixed, ['questions[0].header', 'questions[0].options[0].label']);
    assert.deepEqual(formatProblems({ questions: got.questions }, 'build', ROUTE), []);
});

test('Back to an earlier stage is mended; a later stage is not', () => {
    const back = fixGate(gate({ header: 'Plan→Survey', question: 'Plan -> Survey | fankeel : t，要退回去嗎？' }, 'back to survey — 重查'), 'build', ROUTE);
    assert.equal(back.questions[0].options[0].label, 'Back to Survey — 重查');
    assert.deepEqual(back.fixed, ['questions[0].options[0].label']);
    const later = fixGate(gate({}, 'back to verify'), 'build', ROUTE);
    assert.equal(later.questions[0].options[0].label, 'back to verify');
    assert.deepEqual(later.fixed, []);
});

test('a header wider than twelve columns becomes the destination alone', () => {
    const got = fixGate(gate({ header: 'Survey→Plan', question: 'Survey -> Design | fankeel : t，進 design 嗎？' }, 'Go to Design'), 'design', ['survey', 'design', 'plan']);
    assert.equal(got.questions[0].header, '→Design');
    assert.deepEqual(got.fixed, ['questions[0].header']);
});

test('a right gate, a question not opening "<This> -> <Next> |", and no questions are left as they are', () => {
    const right = gate({});
    const got = fixGate(right, 'build', ROUTE);
    assert.deepEqual(got, { questions: right, fixed: [] });
    assert.notEqual(got.questions, right);
    const loose = gate({ header: 'x', question: 'plan -> build | fankeel : t' }, 'go to build');
    assert.deepEqual(fixGate(loose, 'build', ROUTE).fixed, []);
    assert.equal(fixGate(loose, 'build', ROUTE).questions[0].options[0].label, 'go to build');
    assert.deepEqual(fixGate('x', 'build', ROUTE), { questions: 'x', fixed: [] });
    assert.deepEqual(fixGate([], 'build', ROUTE), { questions: [], fixed: [] });
    // At the route's end there is no "Go to" to mend.
    assert.deepEqual(fixGate(gate({}, 'go to build'), null, ROUTE).fixed, []);
});

const PLAIN = { done: '讀者讀了六個 hook。', result: '測試全部通過。', decide: '你要決定進不進 Design。', risk: '手機畫面沒有實際打開過。' };
const HEAD = 'Survey -> Design | fankeel : t，進 design 嗎？';
const PALETTE = 'Which palette base should the ramp use?';
function answered(first) {
    const root = tmp('fankeel-gate-fix-');
    const dir = path.join(root, '.fankeel', 'build', 'task-20260919T093012');
    fs.mkdirSync(dir, { recursive: true });
    const long = withPlain(HEAD, PLAIN);
    fs.writeFileSync(path.join(dir, 'survey-answer.md'), JSON.stringify({
        questions: [{ question: first }, { question: PALETTE }], answers: { [long]: 'Go to Design', [PALETTE]: 'OKLCH' },
    }));
    return answeredOf(root, { stage: 'design', started: '2026-09-19T09:30:12.345Z', route: ['survey', 'design', 'plan'] });
}

test('answeredOf gives the question without the four lines, and lead compares the stripped sentences', () => {
    for (const first of [withPlain(HEAD, PLAIN), HEAD]) {
        assert.deepEqual(answered(first).map((a) => [a.stage, a.question, a.answer, a.lead]), [
            ['survey', HEAD, 'Go to Design', true],
            ['survey', PALETTE, 'OKLCH', false],
        ]);
    }
});
```

2. Run it and watch it fail:

```
node --test tests/gate-fix.test.js
```

預期失敗：`fixGate is not a function`；`answeredOf` 的 `question` 仍帶四行。

3. Write the minimal implementation。

在 `lib/handoff.js`，`function formatProblems` 之前加常數，並把 `formatProblems` 裡 `const m = /^([A-Z][a-z]+) -> ([A-Z][a-z]+|收工) \| [^:]+ : \S/.exec(String(q.question || ''));` 換成 `const m = GATE19.exec(String(q.question || ''));`：

```js
// gate-19's opening, `<This> -> <Next> | <project> : <task>`: read by
// formatProblems to check a gate and by fixGate to mend one.
const GATE19 = /^([A-Z][a-z]+) -> ([A-Z][a-z]+|收工) \| [^:]+ : \S/;
```

在 `lib/handoff.js`，`function formatProblem(` 之前加：

```js
// design 2026-11-13 gate-first-try §2: a session's own gate, with the two
// slips a script can mend mended before formatProblems runs — the header that
// is not gateHeader(This, Next), and option one reading `Go to <next>` or
// `Back to <a stage before This>` in the wrong case. A copy: the input is
// untouched. `fixed` names each field changed.
function fixGate(questions, next, route) {
    if (!Array.isArray(questions) || !questions[0] || typeof questions[0] !== 'object') return { questions, fixed: [] };
    const out = JSON.parse(JSON.stringify(questions));
    const q = out[0];
    const fixed = [];
    const m = GATE19.exec(String(q.question || ''));
    if (!m || !STAGE_WORDS.includes(m[1])) return { questions: out, fixed };
    const from = m[1];
    const want = gateHeader(from, m[2]);
    if (String(q.header || '').trim() !== want) {
        q.header = want;
        fixed.push('questions[0].header');
    }
    const one = Array.isArray(q.options) && q.options[0] && typeof q.options[0] === 'object' ? q.options[0] : null;
    if (one && typeof one.label === 'string') {
        // The stages option one may go back to, as formatProblems reads them.
        const stages = Array.isArray(route) ? route.map(stageWord) : [];
        const earlier = stages.slice(0, Math.max(stages.indexOf(from), 0));
        const heads = (next ? ['Go to ' + stageWord(next)] : []).concat(earlier.map((s) => 'Back to ' + s));
        if (!heads.some((h) => one.label.startsWith(h))) {
            const hit = heads.find((h) => one.label.slice(0, h.length).toLowerCase() === h.toLowerCase());
            if (hit) {
                one.label = hit + one.label.slice(hit.length);
                fixed.push('questions[0].options[0].label');
            }
        }
    }
    return { questions: out, fixed };
}
```

在 `lib/handoff.js` 的 `answeredOf()`（`:186`），`function answeredOf(root, data) {` 之後、`const route = …` 那行之前，加這一行（`lib/plain.js` 在檔頂 require 本檔，所以只能在函式內 require）：

```js
    const { stripPlain } = require('./plain.js');
```

同一個 `lib/handoff.js` 的 `answeredOf()` 裡，把 `:201-207`——`// The question the gate opened with…` 那兩行註解、`const head = …` 兩行、與 `for (const [question, value] of Object.entries(answers)) { … }` 迴圈——換成：

```js
            // The question the gate opened with: its routing question, about
            // that gate's moment and nothing a later gate asks. Both sides
            // without the four plain lines hooks/gate.js puts under it.
            const head = Array.isArray(got.questions) && got.questions.length > 1 && got.questions[0] && typeof got.questions[0].question === 'string'
                ? stripPlain(got.questions[0].question) : null;
            for (const [key, value] of Object.entries(answers)) {
                const question = stripPlain(key);
                out.push({ stage, question, answer: Array.isArray(value) ? value.join(', ') : String(value), stale, lead: question === head });
            }
```

在 `lib/handoff.js` 的 `module.exports`，`formatProblems,` 之後加 `fixGate,`：

```js
module.exports = { holder, handedBack, liveAwait, tailEntries, checkoutFor, withCheckout, baseFor, dirFor, taskScratch, scratchDir, handoffPath, commitPath, answerPath, contextPath, relayPath, pendingPath, readPending, answersSince, answeredOf, handedOffSince, ledgerCommitPath, readGate, isPatrol, patrolEntries, patrolProblem, doNowProblem, reportProblem, formatProblem, gateProblem, formatProblems, fixGate, gateProblems, PAUSE, stageWord, gateHeader, skipReason, gateMatches, answersGate, writeAnswer, lapOf, lapsUsed, readsOf, workflowOf, previousHandoff, width, awaitState, awaitHandoff, newestCommit, pendingTool, owesReply, backgroundedShell, backgroundRun, busyFor, SHELL_BUSY_MS, launched, caseOfPrompt, markFiles, liveMarks };
```

4. Run it and watch it pass，連同重問與格式的既有測試，並確認兩種載入順序都拿得到函式：

```
node --test tests/gate-fix.test.js tests/gate.test.js tests/gate-format.test.js
node -e "const p=require('./lib/plain.js');const h=require('./lib/handoff.js');console.log(typeof p.stripPlain,typeof h.fixGate)"
node -e "const h=require('./lib/handoff.js');const p=require('./lib/plain.js');console.log(typeof p.stripPlain,typeof h.fixGate)"
```

兩行 `node -e` 都要印 `function function`。

5. Commit:

```
git add lib/handoff.js tests/gate-fix.test.js
git commit -m "feat: fixGate mends header and option one case; answeredOf strips plain lines"
```

## Coverage

| promise | task |
|---|---|
| §1 stage gate（`isGate` 或 `backGate`）放行時，hook 從報告檔 json gate 的 `plain` 取四行，經 `updatedInput` 接在第一題的 `question` 後面 | Task 2（`withPlain`）；hook 接線與刪除 `plainUnprinted` 等屬 B 組 |
| §1 `plain` 欄位本身的格式檢查（`plainProblem`）照舊，壞了仍退件（併入第 3 節的一次列完）。 | Task 2 不動 `plainProblem`；併入一次列完屬 B 組 |
| §1 題目已經帶著這四行（controller 自己貼了）時不重複接。 | Task 2（`withPlain` 以 `plainPrinted` 判斷，測試 `withPlain leaves the question alone…`） |
| §1 預答、監控站代答、gate.away 的離開題都作用在改寫後的題目上，`answers` 的 key 是改寫後的題目句。 | Task 2（`answerKeyed`，`lib/gates.js`、`lib/replay.js`）、Task 3（`answeredOf` 剝四行）；hook 端的 key 屬 B 組 |
| §1 注入給 controller 的「先印四行」規則（`lib/stages.js` 的 Every gate 行、controller 的 `its plain lines printed above it`） | Task 2（`PLAIN_RULE` 字面）；`lib/stages.js`、skills 與文件屬 C 組 |
| §2 session 自己打的 gate：`header` 不等於 `gateHeader(from, to)` 時換成正確值；option one 只差大小寫 | Task 3（`fixGate`）；換完再跑格式檢查屬 B 組 |
| §2 controlled 站：題目「看起來是在抄 json gate」（現行 `looksLikeAttempt`）卻不逐字相符時，改以檔案的 `questions` 原文代送 | B 組（`hooks/gate.js`），本組無任務 |
| §2 代送一律只回 `updatedInput`、不帶 `permissionDecision`。實測 auto 模式可用，所以不另做 auto 模式的退件分支 | B 組（`hooks/gate.js`），本組無任務 |
| §2 `lib/stages.js:125` 的 `{{NEXT}}` 改注入字面的 option one（`Go to Plan`） | C 組；本組的 Task 3 `fixGate` 是它說的第二道大小寫修正 |
| §4 stage gate 放行時，`intercept('gate-pass', 'pass', …)` 記一筆；代送放行另帶 `fixed: true`。 | Task 1（`intercept` 與 `rowOf` 帶 `fixed`）；呼叫端屬 B 組 |
| §4 `lib/intercepts.js` 的 `summary()` 把 `pass` 列從 `total` 與 `byRule` 排除 | Task 1 |
| §4 `node scripts/sessions.js --intercepts` 多印一行 `stage gates N, first try M (P%)`。 | Task 1 |
| 成功標準：tests/intercepts.test.js／sessions-intercepts.test.js 加 pass 列不進 total、首次通過率 | Task 1 |
