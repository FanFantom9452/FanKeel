'use strict';
// lib/todolint.js：TODO 三段的讀法、驗收雜湊、驗收指令的執行與 new 時的 lint
// （docs/99-archive/2026-11-28-todo-acceptance-design.md §1–§2、§7 第一條）。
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
put(ROOT, 'scripts/silent.js', 'process.exitCode = 1;\n');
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

// A check that cannot run is not red because of the work (design §1–§2).
test('lint refuses a ready run: whose node --test file does not exist', () => {
    has(L({ accept: ['run: node --test tests/typo.test.js'] }), '## 驗收 第 1 項：tests/typo.test.js 不存在');
});

test('lint refuses a ready run: whose node scripts/ file does not exist', () => {
    has(L({ accept: ['run: node scripts/nonexistent.js'] }), '## 驗收 第 1 項：scripts/nonexistent.js 不存在');
});

test('lint refuses a ready run: count-lines on a file that does not exist', () => {
    has(L({ accept: ['run: count-lines nofile.txt'] }), '## 驗收 第 1 項：nofile.txt 不存在');
});

test('lint refuses a ready measure: count-lines on a file that does not exist', () => {
    has(L({ accept: ['measure: count-lines nofile.txt <= 5'] }), '## 驗收 第 1 項：nofile.txt 不存在');
});

test('lint refuses a ready measure: whose script prints no number', () => {
    has(L({ accept: ['measure: node scripts/silent.js <= 5'] }), '## 驗收 第 1 項：measure: 沒有印出數字');
});

test('lint refuses a ready run: that never finished', () => {
    has(L({ accept: ['run: node scripts/zero-hang.js'] }, { timeout: 1500 }), '## 驗收 第 1 項：run: 沒有跑完');
});

test('lint refuses a ready npx vitest run when vitest is not installed', () => {
    has(L({ accept: ['run: npx vitest run tests/red.test.js'] }), '## 驗收 第 1 項：node_modules/vitest/vitest.mjs 不存在');
    const V = tmp('fankeel-todolint-vitest-');
    put(V, 'lib/a.js', 'module.exports = 1;\n');
    put(V, 'tests/red.test.js', '\n');
    put(V, 'node_modules/vitest/vitest.mjs', 'process.exitCode = 1;\n');
    assert.deepEqual(L({ accept: ['run: npx vitest run tests/red.test.js'] }, { root: V }), []);
});

test('lint finds vitest in the nearest node_modules above the test file', () => {
    const V = tmp('fankeel-todolint-vitest-sub-');
    put(V, 'lib/a.js', 'module.exports = 1;\n');
    put(V, 'sub/tests/red.test.js', '\n');
    put(V, 'sub/node_modules/vitest/vitest.mjs', 'process.exitCode = 1;\n');
    const acc = ['run: npx vitest run sub/tests/red.test.js'];
    assert.deepEqual(L({ accept: acc }, { root: V }), []);
    has(L({ accept: ['run: npx vitest run tests/none.test.js'] }, { root: V }), 'node_modules/vitest/vitest.mjs 不存在');
});

test('lint lets a ready run: name a test file that 要做的 lists as （新檔）', () => {
    const acc = ['run: node --test tests/fresh.test.js'];
    assert.deepEqual(L({ todo: ['lib/a.js 加', 'tests/fresh.test.js（新檔）'], accept: acc }), []);
    has(L({ accept: acc }), 'tests/fresh.test.js 不存在');
    has(L({ todo: ['lib/a.js 加', 'tests/fresh.test.js 補'], accept: acc }), 'tests/fresh.test.js 不存在');
    const V = tmp('fankeel-todolint-fresh-tsx-');
    put(V, 'lib/a.js', 'module.exports = 1;\n');
    put(V, 'ui/keep.txt', 'x\n');
    put(V, 'ui/node_modules/vitest/vitest.mjs', 'process.exitCode = 1;\n');
    const tsx = ['run: npx vitest run ui/fresh.test.tsx'];
    assert.deepEqual(L({ todo: ['lib/a.js 加', 'ui/fresh.test.tsx（新檔）'], accept: tsx }, { root: V }), []);
    has(L({ todo: ['lib/a.js 加'], accept: tsx }, { root: V }), 'ui/fresh.test.tsx 不存在');
});

test('lint refuses a ready count-* or test file that is a directory', () => {
    put(ROOT, 'sub/keep.txt', 'x\n');
    has(L({ accept: ['run: count-lines sub'] }), '## 驗收 第 1 項：sub 不是檔案');
    has(L({ accept: ['measure: count-bytes sub <= 0'] }), '## 驗收 第 1 項：sub 不是檔案');
    fs.mkdirSync(path.join(ROOT, 'tests', 'dir.test.js'), { recursive: true });
    has(L({ accept: ['run: node --test tests/dir.test.js'] }), '## 驗收 第 1 項：tests/dir.test.js 不是檔案');
});

test('lint finds a ready <plugin>/scripts/ file under the plugin root', () => {
    assert.deepEqual(L({ accept: ['measure: node <plugin>/scripts/three.js >= 4'] }), []);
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

test('lint refuses an absolute 要做的 path, drive or rooted', () => {
    has(L({ todo: ['C:/x.js（新檔）'] }), '## 要做的 第 1 項：C:/x.js 要是 repository 內的相對路徑');
    has(L({ todo: ['/etc/x'] }), '## 要做的 第 1 項：/etc/x 要是 repository 內的相對路徑');
});

test('lint refuses a 要做的 item that does not start with a repository path', () => {
    has(L({ todo: ['lib/a.js 加', '（新檔）lib/b.js'] }), '## 要做的 第 2 項：開頭不是 repository 路徑');
    has(L({ todo: ['lib/a.js 加', '：加一個檢查'] }), '## 要做的 第 2 項：開頭不是 repository 路徑');
});

test('lint wants one 要做的 path that counts', () => {
    put(ROOT, 'package.json', '{}\n');
    has(L({ todo: ['package.json 版本'] }), '## 要做的 沒有一個算數的路徑');
});

// README.md has 3 lines: each comparison at, below and above the bar.
test('runCheck holds each comparison at the bar itself and one either side', () => {
    const m = (op, num) => runCheck({ kind: 'measure', argv: ['count-lines', 'README.md'], op, num }, OPTS).ok;
    const at = (op) => [2, 3, 4].map((num) => m(op, num));
    assert.deepEqual(at('<='), [false, true, true]);
    assert.deepEqual(at('>='), [true, true, false]);
    assert.deepEqual(at('=='), [false, true, false]);
    assert.deepEqual(at('<'), [false, false, true]);
    assert.deepEqual(at('>'), [true, false, false]);
});

test('lint refuses a ready measure: met exactly at the bar, and takes < and > there', () => {
    for (const op of ['<=', '>=', '==']) has(L({ accept: ['measure: count-lines README.md ' + op + ' 3'] }), 'measure: 現在已經滿足');
    for (const op of ['<', '>']) assert.deepEqual(L({ accept: ['measure: count-lines README.md ' + op + ' 3'] }), []);
});

test('a heading that only starts like one of the three, such as ## 驗收條件, is not that section', () => {
    const text = entry();
    for (const [head, near] of [['## 要做的', '## 要做的事'], ['## 驗收', '## 驗收條件'], ['## 不算完成', '## 不算完成嗎']]) {
        has(lint(text.replace(head + '\n', near + '\n'), { state: 'ready', froms: [], ...OPTS }), '缺標題 ' + head);
        const extra = near + '\n\n- run: node --test tests/green.test.js\n- touch: lib/a.js\n- lib/a.js 另一件事\n\n';
        const t = text.replace('## 要做的', extra + '## 要做的');
        assert.deepEqual(sections(t), sections(text));
        assert.equal(acceptHash(t), acceptHash(text));
    }
});

test('runCheck and lint refuse a path after = in a flag, and still take --test-name-pattern=', () => {
    for (const [cmd, why] of [['npx vitest run --config=C:/x.mjs tests/a.test.js', '指令含絕對路徑'],
        ['npx vitest run --config=C:\\x.mjs tests/a.test.js', '指令含絕對路徑'],
        ['npx vitest run --config=/etc/x tests/a.test.js', '指令含絕對路徑'],
        ['npx vitest run --config=../x.mjs tests/a.test.js', '指令含 `..`']]) {
        refused('run', cmd.split(' '));
        has(L({ accept: ['run: ' + cmd] }), why);
    }
    const named = runCheck({ kind: 'run', argv: ['node', '--test', '--test-name-pattern=green', 'tests/green.test.js'] }, OPTS);
    assert.deepEqual([named.ok, named.exit], [true, 0]);
});
