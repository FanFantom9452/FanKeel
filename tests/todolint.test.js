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
put(ROOT, 'scripts/zero-exit1.js', "console.log('0'); process.exitCode = 1;\n");
put(ROOT, 'scripts/zero-hang.js', "process.stdout.write('0\\n'); setInterval(() => {}, 1000);\n");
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

const refused = (kind, argv) => assert.deepEqual(runCheck({ kind, argv, op: '>=', num: 0 }, OPTS), { ok: false, exit: null, number: null, argv });

test('runCheck refuses a .. segment in a node --test file', () => {
    refused('run', ['node', '--test', 'tests/../package.json']);
    refused('run', ['node', '--test', 'tests/../x.js']);
});

test('runCheck refuses a .. segment in a node scripts/ file and a count-* path', () => {
    refused('run', ['node', 'scripts/..\\..\\evil.js']);
    refused('measure', ['count-lines', '../outside.md']);
    refused('measure', ['count-matches', 'o', 'lib/../../outside.md']);
});

test('runCheck refuses an absolute path, drive or rooted, in any whitelisted argv', () => {
    refused('measure', ['count-bytes', path.join(ROOT, 'README.md')]);
    refused('measure', ['count-lines', 'C:\\Windows\\win.ini']);
    refused('measure', ['count-lines', '\\Windows\\win.ini']);
    refused('run', ['npx', 'vitest', 'run', '/etc/x.test.js']);
});

test('measure ignores a non-zero exit when the printed number holds', () => {
    const r = runCheck({ kind: 'measure', argv: ['node', 'scripts/zero-exit1.js'], op: '==', num: 0 }, OPTS);
    assert.deepEqual([r.ok, r.exit, r.number], [true, 1, 0]);
});

test('measure does not count a run that was killed after printing a number', () => {
    const r = runCheck({ kind: 'measure', argv: ['node', 'scripts/zero-hang.js'], op: '==', num: 0 }, { ...OPTS, timeout: 1500 });
    assert.deepEqual([r.ok, r.exit, r.number], [false, null, null]);
});
