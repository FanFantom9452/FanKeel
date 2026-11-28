---
status: design-intent
task: task-20261128T145612
---

# TODO 驗收三段 — A lint Implementation Plan

**Goal:** 新檔 lib/todolint.js 讀 TODO 條目的 `## 要做的`／`## 驗收`／`## 不算完成` 三段，拆 argv 直接執行驗收指令，並在 new 時逐條回報違規（含 ready 的「現在必須紅」與判決要 `--from`）。
**Architecture:** 一個純 lib 檔，四個匯出：`sections`（三段讀成資料）、`acceptHash`（三段項目的 sha256）、`runCheck`（一條 run:/measure: 不經 shell 執行，count-* 在 JS 內算）、`lint`（每條違規一行字，比照 lib/plantasks.js:1027）。沒有 CLI；scripts/todo.js（C 組）與 lib/todo.js close（B 組）是使用者。
**Tech Stack:** Node >= 22.13（package.json `engines`），只用 node:fs、node:path、node:crypto、node:child_process；測試 `node --test`。
**Spec:** [2026-11-28-todo-acceptance-design.md](2026-11-28-todo-acceptance-design.md)
**Planned at:** 259f4d72d

## Global Constraints

- Node `>=22.13`（package.json `engines.node`）；package.json 沒有 `dependencies`，不新增任何套件。
- `lib/` 不 require `scripts/` 或 `hooks/`（CONTRIBUTING.md「Core logic」列：Nothing in `lib/` reaches into `scripts/` or `hooks/`）。
- 每個非互動子行程的呼叫要在同一個呼叫裡寫 `windowsHide: true`，tests/windows-hide.test.js 靜態掃 lib/ 與 scripts/ 的 `spawnSync(` 呼叫文字。
- 每個匯出名字都要有 importer，新檔要先 `git add` 才會被 tests/source.test.js 看到（CONTRIBUTING.md「Tests」列）。本組四個匯出都由 tests/todolint.test.js 引用。
- 測試用 `node --test`；暫存目錄一律由 tests/tmp.js 的 `tmp(prefix)` 開，不自己 mkdtemp。
- 由 `node --test` 底下再 spawn `node --test` 時要刪掉 `NODE_TEST_CONTEXT`（lib/suite.js:300-302 的同一個理由：父行程設了它，子行程的 reporter 會變成 subtest stream）。
- 縮排 4 個空白、`'use strict';` 開頭，比照 lib/todo.js。
- commit 訊息符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 原始檔不能有 NUL byte（tests/source.test.js `no source file holds a NUL byte`）。
- 派出去的實作者只跑自己的測試檔 `node --test tests/todolint.test.js`，不跑全套。

## Risks

- 巢狀 `node --test` 繼承 `NODE_TEST_CONTEXT`，子行程 exit code 與輸出不可靠 — Task 1 — `runCheck` spawn 前從 env 刪掉它，測試以 tests/red.test.js 實跑確認 exit 1、green 確認 exit 0。
- Windows 上 `npx` 是 `npx.cmd`，Node 22 不准不帶 shell 去 spawn `.cmd` — Task 1 — `npx vitest run` 改走 `process.execPath <root>/node_modules/vitest/vitest.mjs run …`；本 repo 沒有 vitest，這條路徑沒有實跑測試，只測白名單接受它。
- C 組可能傳整個檔（含 frontmatter）或只傳 body — Task 1、2 — `blocks` 先剝掉開頭的 `---…---` frontmatter，兩種都一樣；frontmatter 的 `accept:` 行因此不影響 `acceptHash`。
- 「提到判決的那一行要有路徑」會擋到現有 72 條未結條目的寫法 — Task 2 — 這正是設計要擋的（§2）；E 組重寫時照新規則寫，本組不放寬。
- C 組 `rewrite` 在 body 末尾追加「驗收改過：…」一行 — Task 1 — `acceptHash` 只算三段下的 `- ` 項目，非項目行不影響雜湊，測試直接斷言這點。
- skills/fankeel-init/SKILL.md:183-188 要搬進來的條目另寫 `## 為什麼還開著` 一段，它的 `- ` 項目若被當成三段的項目，lint 會報散文項目、雜湊也會跟著它變 — Task 1、2 — `blocks` 碰到三個以外的標題就把目前段落設成 null，該標題下的項目不進 `sections`、`lint`、`acceptHash`；標題放在三段之前、中間、之後各測一次。
- 三段最後一項之後的 `- ` 行（例如 `amend --append "- …"`）仍屬 `## 不算完成`，會改變雜湊 — Task 1 — 本組不放寬；C 組 `--append` 的擋法要涵蓋開頭是 `- ` 的行，寫在 notes 檔。

## Task 1: 三段讀法、驗收雜湊與指令執行

**Files:**
- Modify: `lib/todolint.js` — 新檔：`blocks`、`todoItem`、`splitAccept`、`forbidItem`、`checkCommand`、`sections`、`acceptHash`、`runCheck`
- Test: `tests/todolint.test.js` — 新檔：scratch repo、`entry()` 產生器、sections／acceptHash／runCheck 的測試
- Read: `tests/tmp.js` — `tmp(prefix)` 開暫存目錄
- Read: `lib/suite.js` — 第 300-302 行刪 `NODE_TEST_CONTEXT` 的寫法

**Interfaces:**
- Consumes: none
- Produces: `sections(text) → { todo: [{ path, isNew, counts }], accept: [{ kind: 'run'|'measure'|'user', raw, argv, op, num, path, quote }], forbid: [{ kind: 'touch'|'limit'|'skip', path }] }`；`acceptHash(text) → string`（64 hex；只算三段標題與其下 `- ` 項目，換行統一 LF、去尾空白；frontmatter、非項目行與其他標題如 `## 為什麼還開著` 下的項目不算）；`runCheck(item, { root, plugin }) → { ok, exit, number, argv }`（`argv` 是實際 spawn 的 argv，`node` 換成 `process.execPath`、`<plugin>` 換成 plugin 根目錄；白名單外的 argv 不執行，回 `{ ok: false, exit: null, number: null }`）。檔內給 Task 2 用的私有函式：`blocks(text) → { todo, accept, forbid }`（各為 `- ` 項目字串陣列，標題不存在時是 `null`；三個以外的 `#`～`######` 標題結束目前段落，其下項目一律不收）、`todoItem(raw)`、`splitAccept(raw) → { kind, raw, cmd, op, num, path, quote } | null`、`forbidItem(raw) → { kind, path } | null`、`checkCommand(cmd) → { argv, problems: string[] }`、`publicAccept(a)`、`stripFront(text)`、`HEADS`、`ORDER`。

**Components:** none

**Dispatch:** implementer, opus, high — class architectural floor.

1. Write the failing test.

In `tests/todolint.test.js`, write:

```js
'use strict';
// lib/todolint.js：TODO 三段的讀法、驗收雜湊、驗收指令的執行與 new 時的 lint
// （docs/90-agent/plans/2026-11-28-todo-acceptance-design.md §1–§2、§7 第一條）。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { sections, lint, runCheck, acceptHash } = require('../lib/todolint.js');
const tmp = require('./tmp.js');

function put(root, rel, text) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
}

// A scratch repository: one lib file, a red and a green test, a script that prints a number.
const ROOT = tmp('fankeel-todolint-');
put(ROOT, 'lib/a.js', 'module.exports = 1;\n');
put(ROOT, 'tests/red.test.js', "require('node:test')('red', () => { throw new Error('red'); });\n");
put(ROOT, 'tests/green.test.js', "require('node:test')('green', () => {});\n");
put(ROOT, 'scripts/seven.js', "console.log('total 7');\n");
put(ROOT, 'README.md', 'one\ntwo\nthree\n');

// What `<plugin>` stands for: another root with its own scripts/.
const PLUGIN = tmp('fankeel-todolint-plugin-');
put(PLUGIN, 'scripts/three.js', "console.log('3');\n");

const OPTS = { root: ROOT, plugin: PLUGIN };

function entry({ state = 'ready', head = '來源：session 測試的觀察。', todo = ['lib/a.js 加一個檢查'], accept = ['run: node --test tests/red.test.js'], forbid = ['touch: tests/green.test.js'] } = {}) {
    const list = (xs) => xs.map((x) => '- ' + x).join('\n');
    return '---\nid: t-1\nstate: ' + state + '\n---\n\n' + head + '\n\n## 要做的\n\n' + list(todo) +
        '\n\n## 驗收\n\n' + list(accept) + '\n\n## 不算完成\n\n' + list(forbid) + '\n';
}

test('sections reads 要做的, 驗收 and 不算完成 into their shapes', () => {
    const s = sections(entry({
        todo: ['`lib/a.js` 加檢查', 'lib/b.js（新檔）', 'package.json 版本', 'docs/90-agent/todo/x-1.md'],
        accept: ['run: node --test tests/red.test.js', 'measure: count-lines README.md <= 2', 'user: docs/x.html 「看得懂」'],
        forbid: ['touch: tests/green.test.js', 'limit: tests/skill-size.test.js', 'skip: `tests/red.test.js`'],
    }));
    assert.deepEqual(s.todo, [
        { path: 'lib/a.js', isNew: false, counts: true },
        { path: 'lib/b.js', isNew: true, counts: true },
        { path: 'package.json', isNew: false, counts: false },
        { path: 'docs/90-agent/todo/x-1.md', isNew: false, counts: false },
    ]);
    assert.deepEqual(s.accept.map((a) => [a.kind, a.argv, a.op, a.num, a.path, a.quote]), [
        ['run', ['node', '--test', 'tests/red.test.js'], null, null, null, null],
        ['measure', ['count-lines', 'README.md'], '<=', 2, null, null],
        ['user', null, null, null, 'docs/x.html', '看得懂'],
    ]);
    assert.equal(s.accept[0].raw, 'run: node --test tests/red.test.js');
    assert.deepEqual(s.forbid, [
        { kind: 'touch', path: 'tests/green.test.js' },
        { kind: 'limit', path: 'tests/skill-size.test.js' },
        { kind: 'skip', path: 'tests/red.test.js' },
    ]);
});

test('sections does not count CHANGELOG.md, .claude-plugin/ or records', () => {
    const s = sections(entry({ todo: ['CHANGELOG.md', '.claude-plugin/plugin.json', 'docs/90-agent/records/r.md', 'lib/a.js'] }));
    assert.deepEqual(s.todo.map((t) => t.counts), [false, false, false, true]);
});

test('sections keeps a double-quoted count-matches string as one argv', () => {
    const s = sections(entry({ accept: ['measure: count-matches "t t" README.md == 0', 'run: `node --test tests/red.test.js`'] }));
    assert.deepEqual(s.accept[0].argv, ['count-matches', 't t', 'README.md']);
    assert.deepEqual(s.accept[1].argv, ['node', '--test', 'tests/red.test.js']);
});

test('acceptHash is 64 hex and ignores CRLF, trailing blanks, frontmatter and non-item lines', () => {
    const text = entry();
    const h = acceptHash(text);
    assert.match(h, /^[0-9a-f]{64}$/);
    assert.equal(acceptHash(text.replace(/\n/g, '\r\n')), h);
    assert.equal(acceptHash(text.replace('- run: node --test tests/red.test.js', '- run: node --test tests/red.test.js   ')), h);
    assert.equal(acceptHash(text.replace('state: ready', 'state: ready\naccept: ' + 'a'.repeat(64))), h);
    assert.equal(acceptHash(text + '\n驗收改過：2026-11-28 換一支測試\n'), h);
    assert.notEqual(acceptHash(entry({ accept: ['run: node --test tests/green.test.js'] })), h);
    assert.notEqual(acceptHash(entry({ forbid: ['touch: lib/a.js'] })), h);
    assert.notEqual(acceptHash(entry({ todo: ['lib/a.js 另一個說明'] })), h);
});

test('sections and acceptHash skip a heading other than the three, such as ## 為什麼還開著', () => {
    const text = entry();
    const extra = '## 為什麼還開著\n\n- run: node --test tests/green.test.js\n- touch: lib/a.js\n\n';
    for (const t of [extra + text.replace(/^---[\s\S]*?---\n\n/, ''), text.replace('## 要做的', extra + '## 要做的'),
        text.replace('## 不算完成', extra + '## 不算完成'), text + '\n' + extra]) {
        assert.deepEqual(sections(t), sections(text));
        assert.equal(acceptHash(t), acceptHash(text));
    }
});

test('runCheck counts bytes, lines and matches in JS', () => {
    const m = (argv, op, num) => runCheck({ kind: 'measure', argv, op, num }, OPTS);
    assert.deepEqual(m(['count-bytes', 'README.md'], '==', 14), { ok: true, exit: 0, number: 14, argv: ['count-bytes', 'README.md'] });
    assert.equal(m(['count-lines', 'README.md'], '==', 3).number, 3);
    assert.equal(m(['count-matches', 'o', 'README.md'], '==', 2).number, 2);
    assert.equal(m(['count-lines', 'README.md'], '<', 3).ok, false);
    const gone = m(['count-lines', 'nope.md'], '>=', 0);
    assert.deepEqual([gone.ok, gone.exit, gone.number], [false, 1, null]);
    assert.equal(runCheck({ kind: 'run', argv: ['count-lines', 'README.md'] }, OPTS).ok, true);
});

test('runCheck spawns node --test without a shell: red is exit 1, green is exit 0', () => {
    const red = runCheck({ kind: 'run', argv: ['node', '--test', 'tests/red.test.js'] }, OPTS);
    assert.deepEqual([red.ok, red.exit], [false, 1]);
    assert.equal(red.argv[0], process.execPath);
    const green = runCheck({ kind: 'run', argv: ['node', '--test', 'tests/green.test.js'] }, OPTS);
    assert.deepEqual([green.ok, green.exit], [true, 0]);
});

test('runCheck reads the last number a script prints and substitutes <plugin>', () => {
    const seven = runCheck({ kind: 'measure', argv: ['node', 'scripts/seven.js'], op: '>=', num: 7 }, OPTS);
    assert.deepEqual([seven.ok, seven.number], [true, 7]);
    assert.equal(runCheck({ kind: 'measure', argv: ['node', 'scripts/seven.js'], op: '<', num: 7 }, OPTS).ok, false);
    const three = runCheck({ kind: 'measure', argv: ['node', '<plugin>/scripts/three.js'], op: '==', num: 3 }, OPTS);
    assert.deepEqual([three.ok, three.number], [true, 3]);
    assert.equal(three.argv[1], PLUGIN.replace(/\\/g, '/') + '/scripts/three.js');
});

test('runCheck runs nothing outside the whitelist', () => {
    const r = runCheck({ kind: 'run', argv: ['bash', '-c', 'exit 0'] }, OPTS);
    assert.deepEqual(r, { ok: false, exit: null, number: null, argv: ['bash', '-c', 'exit 0'] });
});
```

2. Run it and watch it fail.

```
node --test tests/todolint.test.js
```

Expected: every test fails with `Cannot find module '../lib/todolint.js'`.

3. Write the minimal implementation.

In `lib/todolint.js`, write:

```js
'use strict';

// TODO 條目的三段 — 要做的、驗收、不算完成 — 的讀法、驗收指令的執行與 new 時的 lint。
// Design: docs/90-agent/plans/2026-11-28-todo-acceptance-design.md §1–§2.
//
// 擋文字遊戲靠程式執行，不靠詞表：每條 run:/measure: 拆成 argv 直接 spawn，
// 白名單外的開頭、shell 字元、`..` 與絕對路徑一律拒絕；count-* 在這裡用 JS 算，
// Windows 上也不呼叫 wc／grep。

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const HEADS = { todo: '## 要做的', accept: '## 驗收', forbid: '## 不算完成' };
const ORDER = ['todo', 'accept', 'forbid'];

// Paths a `## 要做的` item may name that do not count as the work: bookkeeping files.
const UNCOUNTED = [/^package\.json$/, /^CHANGELOG\.md$/, /^\.claude-plugin\//, /^docs\/90-agent\/todo(\/|$)/, /^docs\/90-agent\/records(\/|$)/];

const NEW_MARK = '（新檔）';
const COUNTERS = ['count-bytes', 'count-lines', 'count-matches'];
const SHELL = [';', '&', '|', '`', '$(', '>', '<'];
const TIMEOUT = 300000;
const WHITELIST = 'node --test <tests/ 下的檔>、node scripts/<檔>、node <plugin>/scripts/<檔>、npx vitest run <檔>、count-bytes <路徑>、count-lines <路徑>、count-matches <字串> <路徑>';

function stripFront(text) {
    const s = String(text || '').replace(/\r\n?/g, '\n');
    const m = /^---\n[\s\S]*?\n---\n/.exec(s);
    return m ? s.slice(m[0].length) : s;
}

// Each of the three headings: null when absent, else the `- ` items under it up to the next heading.
function blocks(text) {
    const out = { todo: null, accept: null, forbid: null };
    let cur = null;
    for (const raw of stripFront(text).split('\n')) {
        const line = raw.replace(/[ \t]+$/, '');
        if (/^#{1,6} /.test(line)) {
            cur = ORDER.find((k) => line === HEADS[k]) || null;
            if (cur && !out[cur]) out[cur] = [];
            continue;
        }
        if (cur && line.startsWith('- ')) out[cur].push(line.slice(2).trim());
    }
    return out;
}

// One surrounding pair of backticks is formatting, not a shell character.
function unwrap(s) {
    return String(s).trim().replace(/^`([^`]*)`$/, '$1');
}

function tokens(cmd) {
    const out = [];
    const re = /"([^"]*)"|(\S+)/g;
    let m;
    while ((m = re.exec(cmd))) out.push(m[1] !== undefined ? m[1] : m[2]);
    return out;
}

function firstPath(raw) {
    const m = /^`([^`]+)`|^(\S+)/.exec(raw);
    if (!m) return '';
    return (m[1] || m[2]).replace(/[（：，、。].*$/, '').replace(/\\/g, '/').replace(/^\.\//, '');
}

function todoItem(raw) {
    const p = firstPath(raw);
    return { path: p, isNew: raw.includes(NEW_MARK), counts: !!p && !UNCOUNTED.some((re) => re.test(p)) };
}

function splitMeasure(rest) {
    const m = /^(.*?)\s+(<=|>=|==|<|>)(?:\s+(\S+))?\s*$/.exec(rest);
    if (!m) return { cmd: rest, op: null, num: null };
    const num = m[3] !== undefined && /^-?\d+(?:\.\d+)?$/.test(m[3]) ? Number(m[3]) : null;
    return { cmd: m[1], op: m[2], num };
}

function splitAccept(raw) {
    const m = /^(run|measure|user):\s*(.*)$/.exec(raw);
    if (!m) return null;
    const kind = m[1];
    const rest = m[2].trim();
    const a = { kind, raw, cmd: null, op: null, num: null, path: null, quote: null };
    if (kind === 'user') {
        const q = /「([^」]+)」/.exec(rest);
        a.quote = q ? q[1].trim() : null;
        const head = unwrap(rest.split('「')[0]).split(/\s+/)[0];
        a.path = head && /[/.]/.test(head) ? head : null;
        return a;
    }
    if (kind === 'measure') {
        const s = splitMeasure(rest);
        a.cmd = unwrap(s.cmd);
        a.op = s.op;
        a.num = s.num;
    } else {
        a.cmd = unwrap(rest);
    }
    return a;
}

function publicAccept(a) {
    return { kind: a.kind, raw: a.raw, argv: a.cmd === null ? null : tokens(a.cmd), op: a.op, num: a.num, path: a.path, quote: a.quote };
}

function forbidItem(raw) {
    const m = /^(touch|limit|skip):\s*(.*)$/.exec(raw);
    if (!m) return null;
    return { kind: m[1], path: firstPath(m[2].trim()) };
}

function sections(text) {
    const b = blocks(text);
    return {
        todo: (b.todo || []).map(todoItem),
        accept: (b.accept || []).map(splitAccept).filter(Boolean).map(publicAccept),
        forbid: (b.forbid || []).map(forbidItem).filter((f) => f && f.path),
    };
}

// sha256 of the three headings and their `- ` items, LF and right-trimmed:
// a line appended after them, or a frontmatter field, leaves it unchanged.
function acceptHash(text) {
    const b = blocks(text);
    const body = ORDER.map((k) => [HEADS[k], ...(b[k] || []).map((i) => '- ' + i)].join('\n')).join('\n');
    return crypto.createHash('sha256').update(body, 'utf8').digest('hex');
}

// Why an argv is not one this file will run; empty when it is on the whitelist.
function whitelist(argv) {
    const [a, b, ...rest] = argv;
    if (a === 'node' && b === '--test') {
        const files = rest.filter((t) => !t.startsWith('--'));
        if (!files.length) return ['`node --test` 一定要帶 tests/ 下的檔名，不准跑全套'];
        const out = [];
        for (const f of files) if (!/^tests\/[^*?]+\.[cm]?js$/.test(f)) out.push('`node --test` 只跑 tests/ 下點名的檔，收到 ' + f);
        for (const t of rest.filter((x) => x.startsWith('--'))) if (!/^--test-name-pattern=/.test(t)) out.push('`node --test` 不收旗標 ' + t);
        return out;
    }
    if (a === 'node' && /^(?:<plugin>\/)?scripts\/[^/*?]+\.js$/.test(b || '')) return [];
    if (a === 'npx' && b === 'vitest' && rest[0] === 'run') {
        return rest.slice(1).some((f) => !f.startsWith('-')) ? [] : ['`npx vitest run` 一定要帶檔名'];
    }
    if (a === 'count-bytes' || a === 'count-lines') return argv.length === 2 ? [] : ['`' + a + '` 只收一個路徑'];
    if (a === 'count-matches') return argv.length === 3 ? [] : ['`count-matches` 收一個字串和一個路徑'];
    return ['開頭 `' + argv.slice(0, 2).join(' ') + '` 不在白名單（只准 ' + WHITELIST + '）'];
}

function checkCommand(cmd) {
    const problems = [];
    const bare = String(cmd || '').split('<plugin>').join('');
    const sh = SHELL.filter((c) => bare.includes(c));
    if (sh.length) problems.push('指令含 shell 字元 ' + sh.map((c) => '`' + c + '`').join(' ') + '：不經 shell 執行，拆成 argv 直接 spawn');
    if (bare.includes('..')) problems.push('指令含 `..`');
    const argv = tokens(cmd || '');
    if (!argv.length) return { argv, problems: [...problems, '沒有指令'] };
    for (const t of argv) if (/^(?:[a-zA-Z]:)?[\\/]/.test(t)) problems.push('指令含絕對路徑 ' + t);
    problems.push(...whitelist(argv));
    return { argv, problems };
}

function counted(argv, root) {
    const [cmd, a, b] = argv;
    let buf;
    try { buf = fs.readFileSync(path.join(root, cmd === 'count-matches' ? b : a)); } catch (e) { return null; }
    if (cmd === 'count-bytes') return buf.length;
    const s = buf.toString('utf8');
    if (cmd === 'count-lines') return s === '' ? 0 : s.replace(/\r?\n$/, '').split(/\r?\n/).length;
    return a === '' ? 0 : s.split(a).length - 1;
}

function lastNumber(s) {
    const all = String(s || '').match(/-?\d+(?:\.\d+)?/g);
    return all ? Number(all[all.length - 1]) : null;
}

function holds(n, op, num) {
    if (op === '<=') return n <= num;
    if (op === '>=') return n >= num;
    if (op === '<') return n < num;
    if (op === '>') return n > num;
    if (op === '==') return n === num;
    return false;
}

function realArgv(argv, root, plugin) {
    const sub = argv.map((t) => t.split('<plugin>').join(String(plugin || '').replace(/\\/g, '/')));
    if (sub[0] === 'node') return [process.execPath, ...sub.slice(1)];
    // npx is npx.cmd on Windows, which Node will not spawn without a shell.
    if (sub[0] === 'npx' && sub[1] === 'vitest') return [process.execPath, path.join(root, 'node_modules', 'vitest', 'vitest.mjs'), ...sub.slice(2)];
    return sub;
}

// One run: or measure: item, run where `root` is. `ok` is exit 0 for run:,
// the printed number meeting the comparison for measure:.
function runCheck(item, { root, plugin } = {}) {
    const given = item.argv || [];
    if (!given.length || whitelist(given).length) return { ok: false, exit: null, number: null, argv: given };
    const dir = root || process.cwd();
    const argv = realArgv(given, dir, plugin);
    let exit = null;
    let number = null;
    if (COUNTERS.includes(argv[0])) {
        number = counted(argv, dir);
        exit = number === null ? 1 : 0;
    } else {
        const env = { ...process.env };
        // A parent node --test sets this, and the child's exit and output stop meaning what they say.
        delete env.NODE_TEST_CONTEXT;
        const r = spawnSync(argv[0], argv.slice(1), { cwd: dir, env, encoding: 'utf8', windowsHide: true, timeout: TIMEOUT, maxBuffer: 64 * 1024 * 1024 });
        exit = r.error || r.status === null ? null : r.status;
        number = lastNumber(r.stdout);
    }
    const ok = item.kind === 'measure'
        ? number !== null && item.op != null && item.num != null && holds(number, item.op, item.num)
        : exit === 0;
    return { ok, exit, number, argv };
}

module.exports = { sections, runCheck, acceptHash };
```

4. Run it and watch it pass.

```
node --test tests/todolint.test.js
```

Expected: 9 tests pass. `lint` is still `undefined` in the destructure; no test calls it yet.

5. Commit.

```
git add lib/todolint.js tests/todolint.test.js
git commit -m "feat(todo): lib/todolint.js 讀三段、算 accept 雜湊、不經 shell 跑驗收"
```

## Task 2: new 時的 lint

**Files:**
- Modify: `lib/todolint.js` — 加 `lint`、`judgementProblems`、`where`，匯出 `lint`
- Test: `tests/todolint.test.js` — 在 Task 1 的測試之後追加 lint 的拒絕與通過案例
- Read: `lib/plantasks.js` — 第 1027 行 `lint()` 的 `out.push` 一條一行寫法

**Interfaces:**
- Consumes: Task 1 的 `blocks`、`todoItem`、`splitAccept`、`forbidItem`、`checkCommand`、`publicAccept`、`stripFront`、`runCheck`、`HEADS`、`ORDER`（同檔）
- Produces: `lint(text, { state, froms: string[], root, plugin }) → string[]`，每條違規一行，空陣列＝通過。`state === 'ready'` 時實跑每條通過指令檢查的 `run:`／`measure:`，已經綠或已經滿足就各報一條；`state === 'decision'` 要至少一條 `user:`；watch／blocked 不跑指令。`froms` 可以是絕對或相對路徑、`\` 或 `/`，比對時取 `docs/90-agent/judgements/` 起的那一段。訊息以 `## <段名> 第 <n> 項：` 開頭（項目層級），或段名／`body 第 <n> 行` 開頭。

**Components:** none

**Dispatch:** implementer, opus, high — class architectural floor.

1. Write the failing test.

In `tests/todolint.test.js`, after the last test from Task 1, append:

```js
const has = (v, s) => assert.ok(v.some((l) => l.includes(s)), 'no line with ' + s + ' in:\n' + v.join('\n'));
const L = (over, opts = {}) => lint(entry(over), { state: (over && over.state) || 'ready', froms: [], ...OPTS, ...opts });

test('lint passes a ready entry whose run: is red and measure: unmet', () => {
    assert.deepEqual(L({ accept: ['run: node --test tests/red.test.js', 'measure: count-lines README.md <= 2', 'user: docs/x.html 「看得懂」'] }), []);
});

test('lint names a missing heading and a heading with no item', () => {
    const text = entry().replace(/## 不算完成[\s\S]*$/, '');
    has(lint(text, { state: 'ready', froms: [], ...OPTS }), '缺標題 ## 不算完成');
    has(L({ forbid: [] }), '## 不算完成 下沒有 `- ` 項目');
});

test('lint refuses an 驗收 item that is not run:, measure: or user:', () => {
    has(L({ accept: ['check: 跑一下測試'] }), '## 驗收 第 1 項：開頭要是 run:、measure: 或 user:');
});

test('lint reports user: without a path and without a quote apart', () => {
    const noPath = L({ accept: ['user: 「看得懂」'] });
    has(noPath, 'user: 缺頁面或檔案路徑');
    assert.ok(!noPath.some((l) => l.includes('缺「」')));
    const noQuote = L({ accept: ['user: docs/x.html 看得懂'] });
    has(noQuote, 'user: 缺「」引號');
    assert.ok(!noQuote.some((l) => l.includes('缺頁面')));
});

test('lint refuses measure: without a comparison or without a number', () => {
    has(L({ accept: ['measure: count-lines README.md 2'] }), 'measure: 缺比較符號');
    has(L({ accept: ['measure: count-lines README.md <='] }), 'measure: 比較符號後缺數字');
});

test('lint refuses every shell character', () => {
    for (const cmd of ['node --test tests/red.test.js; echo', 'node --test tests/red.test.js && echo', 'node scripts/seven.js | x',
        'node scripts/`x`.js', 'node scripts/$(x).js', 'node scripts/seven.js > out.txt', 'node scripts/seven.js < in.txt']) {
        has(L({ accept: ['run: ' + cmd] }), '指令含 shell 字元');
    }
});

test('lint refuses .. and absolute paths', () => {
    has(L({ accept: ['run: node --test tests/../tests/red.test.js'] }), '指令含 `..`');
    has(L({ accept: ['measure: count-lines ../README.md <= 1'] }), '指令含 `..`');
    has(L({ accept: ['measure: count-lines /etc/passwd <= 1'] }), '指令含絕對路徑');
});

test('lint refuses a command outside the whitelist', () => {
    for (const cmd of ['npm test', 'bash x.sh', 'node -e 1', 'git status']) has(L({ accept: ['run: ' + cmd] }), '不在白名單');
});

test('lint refuses node --test with no file or a glob', () => {
    has(L({ accept: ['run: node --test'] }), '`node --test` 一定要帶 tests/ 下的檔名');
    has(L({ accept: ['run: node --test tests/*.test.js'] }), '`node --test` 只跑 tests/ 下點名的檔');
});

test('lint refuses a node --test flag other than --test-name-pattern=', () => {
    has(L({ accept: ['run: node --test --test-reporter=spec tests/red.test.js'] }), '`node --test` 不收旗標 --test-reporter=spec');
    has(L({ accept: ['run: node --test --test-only tests/red.test.js'] }), '`node --test` 不收旗標 --test-only');
    assert.deepEqual(L({ accept: ['run: node --test --test-name-pattern=red tests/red.test.js'] }), []);
});

test('lint refuses npx vitest run without a file', () => {
    has(L({ accept: ['run: npx vitest run'] }), '`npx vitest run` 一定要帶檔名');
    has(L({ accept: ['run: npx vitest run --reporter=dot'] }), '`npx vitest run` 一定要帶檔名');
});

test('lint refuses count-bytes and count-lines without exactly one path', () => {
    has(L({ accept: ['measure: count-bytes <= 1'] }), '`count-bytes` 只收一個路徑');
    has(L({ accept: ['measure: count-lines README.md lib/a.js <= 1'] }), '`count-lines` 只收一個路徑');
});

test('lint refuses count-matches without one string and one path', () => {
    has(L({ accept: ['measure: count-matches README.md <= 1'] }), '`count-matches` 收一個字串和一個路徑');
    has(L({ accept: ['measure: count-matches o README.md lib/a.js <= 1'] }), '`count-matches` 收一個字串和一個路徑');
});

test('lint refuses a run: with no command after it', () => {
    has(L({ accept: ['run:'] }), '## 驗收 第 1 項：沒有指令');
    has(L({ accept: ['run: ``'] }), '## 驗收 第 1 項：沒有指令');
});

test('lint refuses a ready run: or measure: that is already green', () => {
    has(L({ accept: ['run: node --test tests/green.test.js'] }), 'run: 現在已經綠');
    has(L({ accept: ['run: count-lines README.md'] }), 'run: 現在已經綠');
    has(L({ accept: ['measure: count-lines README.md >= 0'] }), 'measure: 現在已經滿足');
});

test('lint does not run commands for watch and blocked', () => {
    for (const state of ['watch', 'blocked']) assert.deepEqual(L({ state, accept: ['run: node --test tests/green.test.js'] }), []);
});

test('lint wants a user: on a decision entry', () => {
    has(L({ state: 'decision', accept: ['run: node --test tests/red.test.js'] }), 'decision 條目至少要一條 user:');
    assert.deepEqual(L({ state: 'decision', accept: ['user: docs/x.html 「就這樣做」'] }), []);
});

test('lint wants a path on every line that mentions a judgement', () => {
    has(L({ head: '來源：依 11-20 那份判決。' }), '提到判決卻沒有 docs/90-agent/judgements/ 下的路徑');
});

test('lint wants a --from for every judgement the body names', () => {
    const J = 'docs/90-agent/judgements/2026-11-20-x.md';
    has(L({ head: '來源：判決 ' + J + '。' }), '引了判決 ' + J + ' 卻沒有對應的 --from');
    assert.deepEqual(L({ head: '來源：判決 ' + J + '。' }, { froms: [J] }), []);
    assert.deepEqual(L({ head: '來源：' + J }, { froms: [path.join(ROOT, J)] }), []);
});

test('lint refuses a prose 不算完成 item and a bare touch:', () => {
    has(L({ forbid: ['不要改測試'] }), '## 不算完成 第 1 項：開頭要是 touch:、limit: 或 skip:');
    has(L({ forbid: ['touch:'] }), '## 不算完成 第 1 項：touch: 缺路徑');
});

test('lint ignores a ## 為什麼還開著 section and its items wherever it sits', () => {
    const extra = '## 為什麼還開著\n\n- session 2026-11-20 看到漏掉，做完是 red 變綠\n- 不要改測試\n\n';
    for (const t of [entry().replace('## 要做的', extra + '## 要做的'), entry().replace('## 不算完成', extra + '## 不算完成'), entry() + '\n' + extra]) {
        assert.deepEqual(lint(t, { state: 'ready', froms: [], ...OPTS }), []);
    }
});

test('lint checks 要做的 paths exist, or are marked new under a parent that exists', () => {
    has(L({ todo: ['lib/zz.js 加'] }), 'lib/zz.js 不存在；新檔要寫「（新檔）」');
    assert.deepEqual(L({ todo: ['lib/zz.js（新檔）'] }), []);
    has(L({ todo: ['nodir/zz.js（新檔）'] }), 'nodir/zz.js 的上層目錄不存在');
    has(L({ todo: ['../x.js'] }), '要是 repository 內的相對路徑');
});

test('lint refuses a 要做的 item that does not start with a repository path', () => {
    has(L({ todo: ['lib/a.js 加', '（新檔）lib/b.js'] }), '## 要做的 第 2 項：開頭不是 repository 路徑');
    has(L({ todo: ['lib/a.js 加', '：加一個檢查'] }), '## 要做的 第 2 項：開頭不是 repository 路徑');
});

test('lint wants one 要做的 path that counts', () => {
    put(ROOT, 'package.json', '{}\n');
    has(L({ todo: ['package.json 版本'] }), '## 要做的 沒有一個算數的路徑');
});
```

2. Run it and watch it fail.

```
node --test tests/todolint.test.js
```

Expected: Task 1's 9 tests pass; every new `lint …` test fails with `TypeError: lint is not a function`.

3. Write the minimal implementation.

In `lib/todolint.js`, above `module.exports`, add:

```js
const JUDGEMENT = /docs\/90-agent\/judgements\/[^\s`)」）]+\.md/g;

function where(sec, i) {
    return HEADS[sec] + ' 第 ' + (i + 1) + ' 項';
}

// 「依某某判決」without a path, and a judgement path with no --from: the two
// ways an entry cited a ruling while the --from check never ran (2026-11-28).
function judgementProblems(text, froms) {
    const out = [];
    const norm = (p) => String(p).replace(/\\/g, '/').replace(/^.*?(docs\/90-agent\/judgements\/)/, '$1');
    const given = new Set((froms || []).map(norm));
    const named = new Set();
    stripFront(text).split('\n').forEach((line, i) => {
        const paths = line.replace(/\\/g, '/').match(JUDGEMENT) || [];
        for (const p of paths) named.add(p);
        if (line.includes('判決') && !paths.length) {
            out.push('body 第 ' + (i + 1) + ' 行提到判決卻沒有 docs/90-agent/judgements/ 下的路徑：「' + line.trim().slice(0, 40) + '」');
        }
    });
    for (const p of named) if (!given.has(p)) out.push('引了判決 ' + p + ' 卻沒有對應的 --from');
    return out;
}

// What an entry's three sections got wrong, one line each; empty is clean.
// Shaped like lib/plantasks.js lint(). A ready entry's run:/measure: are run
// once here and must be red now: one already green proves nothing.
function lint(text, { state, froms = [], root, plugin } = {}) {
    const dir = root || process.cwd();
    const out = [];
    const b = blocks(text);
    for (const k of ORDER) {
        if (!b[k]) out.push('缺標題 ' + HEADS[k]);
        else if (!b[k].length) out.push(HEADS[k] + ' 下沒有 `- ` 項目');
    }

    const todo = (b.todo || []).map(todoItem);
    todo.forEach((t, i) => {
        if (!t.path) return out.push(where('todo', i) + '：開頭不是 repository 路徑');
        if (t.path.includes('..') || /^(?:[a-zA-Z]:)?\//.test(t.path)) {
            return out.push(where('todo', i) + '：' + t.path + ' 要是 repository 內的相對路徑');
        }
        const abs = path.join(dir, t.path);
        if (fs.existsSync(abs)) return undefined;
        if (!t.isNew) return out.push(where('todo', i) + '：' + t.path + ' 不存在；新檔要寫「（新檔）」');
        if (!fs.existsSync(path.dirname(abs))) return out.push(where('todo', i) + '：' + t.path + ' 的上層目錄不存在');
        return undefined;
    });
    if (todo.length && !todo.some((t) => t.counts)) {
        out.push(HEADS.todo + ' 沒有一個算數的路徑（package.json、CHANGELOG.md、.claude-plugin/、docs/90-agent/todo/、docs/90-agent/records/ 不算）');
    }

    const accept = [];
    (b.accept || []).forEach((raw, i) => {
        const a = splitAccept(raw);
        if (!a) return out.push(where('accept', i) + '：開頭要是 run:、measure: 或 user:，收到「' + raw.slice(0, 40) + '」');
        a.i = i;
        accept.push(a);
        if (a.kind === 'user') {
            if (!a.path) out.push(where('accept', i) + '：user: 缺頁面或檔案路徑');
            if (!a.quote) out.push(where('accept', i) + '：user: 缺「」引號裡使用者要說的話');
            return undefined;
        }
        if (a.kind === 'measure' && !a.op) return out.push(where('accept', i) + '：measure: 缺比較符號（<=、>=、<、>、== 之一）');
        if (a.kind === 'measure' && a.num === null) return out.push(where('accept', i) + '：measure: 比較符號後缺數字');
        const c = checkCommand(a.cmd);
        for (const p of c.problems) out.push(where('accept', i) + '：' + p);
        a.runnable = !c.problems.length;
        return undefined;
    });
    if (state === 'decision' && !accept.some((a) => a.kind === 'user')) out.push(HEADS.accept + '：decision 條目至少要一條 user:');

    (b.forbid || []).forEach((raw, i) => {
        const f = forbidItem(raw);
        if (!f) out.push(where('forbid', i) + '：開頭要是 touch:、limit: 或 skip:，不收散文項目');
        else if (!f.path) out.push(where('forbid', i) + '：' + f.kind + ': 缺路徑');
    });

    out.push(...judgementProblems(text, froms));

    if (state === 'ready') {
        for (const a of accept.filter((x) => x.runnable)) {
            const r = runCheck(publicAccept(a), { root: dir, plugin });
            if (a.kind === 'run' && r.exit === 0) {
                out.push(where('accept', a.i) + '：run: 現在已經綠（' + r.argv.join(' ') + ' exit 0），ready 條目的 run: 必須現在紅');
            }
            if (a.kind === 'measure' && r.ok) {
                out.push(where('accept', a.i) + '：measure: 現在已經滿足（印出 ' + r.number + ' ' + a.op + ' ' + a.num + '），ready 條目的 measure: 必須現在還不滿足');
            }
        }
    }
    return out;
}
```

In `lib/todolint.js`, replace the `module.exports` line with:

```js
module.exports = { sections, lint, runCheck, acceptHash };
```

4. Run it and watch it pass.

```
node --test tests/todolint.test.js
```

Expected: all 33 tests pass.

5. Commit.

```
git add lib/todolint.js tests/todolint.test.js
git commit -m "feat(todo): lib/todolint.js lint — 三段格式、白名單指令、ready 必須紅、判決要 --from"
```

## Coverage

| promise | task |
|---|---|
| 未結條目的 body 有三個標題：`## 要做的`、`## 驗收`、`## 不算完成`，各至少一個 `- ` 項目。來源段照舊寫在三段之前。 | Task 1（`blocks`；三個以外的標題如 skills/fankeel-init/SKILL.md:185 的 `## 為什麼還開著` 不收、不進雜湊）、Task 2（缺標題、沒有項目、其他標題放行） |
| `## 要做的` 每一項以一個 repository 路徑開頭，後面可以接說明。路徑不存在時要寫「（新檔）」，而且它的上層目錄要存在。下列路徑不算數 | Task 1（`todoItem` 的 `counts`）、Task 2（不存在、上層目錄、沒有算數的路徑） |
| `## 驗收` 每一項以 `run:`、`measure:` 或 `user:` 開頭，沒有第四種 | Task 1（`splitAccept`）、Task 2（錯開頭、user 缺路徑／引號、measure 缺比較／數字） |
| `## 不算完成` 每一項以 `touch:`、`limit:` 或 `skip:` 開頭，沒有散文項目 | Task 1（`forbidItem`）、Task 2（散文項目、缺路徑）；touch／limit／skip 在 done 時的檢查是 group B |
| decision 條目的驗收就是使用者的決定：至少一條 `user:`。 | Task 2 |
| watch／blocked 條目同樣三段；它們的 `run:`／`measure:` 在 new 時不要求紅 | Task 2（watch、blocked 不跑指令）；轉 ready 時由 group C 的 `amend --state ready` 以 `state: 'ready'` 呼叫 `lint` |
| 「完成條件：」那一行由 `## 驗收` 取代；docs/90-agent/reference/todo.md 與 agents/fankeel-todo-writer.md 改寫成三段。 | group C（c-cli plan，§1 末條） |
| 缺標題、標題下沒有項目、項目開頭不是規定的幾種，就拒絕，訊息寫出哪一段哪一項。 | Task 2（`where()` 的「## 段 第 n 項：」） |
| `user:` 沒有路徑、沒有「」引號，分開報。 | Task 2 |
| `measure:` 沒有比較符號或沒有數字就拒絕。 | Task 2 |
| 指令不經 shell 執行：拆成 argv 直接 spawn。出現 `;`、`&`、`|` | Task 1（`checkCommand`、`whitelist`、`runCheck` 的 `spawnSync` 無 shell、count-* 在 JS 內算、`<plugin>` 代換）、Task 2（shell 字元、`..`、白名單外、`node --test` 不帶檔） |
| ready 條目在 new 時把每條 `run:` 實際跑一次，必須紅（exit ≠ 0）；每條 `measure:` 跑一次 | Task 2 |
| body 出現「判決」兩個字或 `docs/90-agent/judgements/` 下的路徑，就要求每一份被提到的判決都有路徑 | Task 2（`judgementProblems`） |
| 通過後把三段的內容算一個 sha256，寫進 frontmatter 的 `accept:`。 | Task 1（`acceptHash`）；寫進 frontmatter 是 group C |
| tests/todolint.test.js（新檔），每一種各一個先紅後綠的拒絕案例：缺段、錯開頭、`user:` 缺路徑、`user:` 缺引號、`measure:` 缺比較、shell 字元、`..`、白名單外指令、`node --test` 不帶檔、ready 的 `run:` 已經綠、寫「判決」沒路徑、有路徑沒 `--from`、`不算完成` 散文項目。 | Task 1、Task 2（§7 第一條，列的十三種各有一個 test；另外白名單的每條細規則 — `node --test` 旗標只收 `--test-name-pattern=`、`npx vitest run` 要帶檔、count-bytes／count-lines 只收一個路徑、count-matches 收字串與路徑、`run:` 後沒指令 — 與 `## 要做的` 開頭不是路徑，也各有一個 test，拿掉任一條檢查都有 test 變紅） |
| verify 的 mutation：lib/todolint.js 與 close 裡每一條檢查各拿掉一次，上面對應的測試要紅；每條檢查都對到一個測試案例。 | Task 1、Task 2（lib/todolint.js 的每條檢查各有一個 test，含白名單細規則與 `## 要做的` 開頭不是路徑；close 的檢查是 group B） |
