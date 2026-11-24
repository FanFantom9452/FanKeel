'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §1，ask-4 A1、A3（docs/90-agent/todo/ask-4.md）：
// judge.js images 從 transcript 最後一則使用者親手送出的訊息抽圖，跳過 tool_result 與 isMeta，
// 每張印兩行：絕對路徑、url: <station 網址>（108:134），最後印 images: <judge.images>；沒有圖時什麼都不印。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const askimages = require('../lib/askimages.js');
const gatepage = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 5, 6, 7]);
const TOOL = Buffer.from([0x89, 0x50, 0x4e, 0x47, 8, 8]);
const META = Buffer.from([0x89, 0x50, 0x4e, 0x47, 9, 9]);

const img = (buf, type) => ({ type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } });

// 第 2 行是使用者親手貼圖的那則訊息。它後面那則帶 tool_result 的、和 isMeta 的，
// 頂層也都帶 image block：沒有跳過它們，抽到的就會是它們的位元組。
function transcript(prompt) {
    return [
        { type: 'user', message: { role: 'user', content: 'earlier question' } },
        { type: 'user', message: { role: 'user', content: prompt } },
        { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: {} }] } },
        { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: [img(TOOL, 'image/png')] }, img(TOOL, 'image/png')] } },
        { type: 'user', isMeta: true, message: { role: 'user', content: [img(META, 'image/png'), { type: 'text', text: 'skill body' }] } },
    ].map((e) => JSON.stringify(e)).join('\n') + '\n';
}

// transcript 放在 <cfg>/projects/<dir>/<session>.jsonl，judge.js 經 transcriptOf 自己找到它。
function seed(prompt, mode) {
    const root = tmp('fankeel-judge-images-');
    const cfg = path.join(root, 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: '', stage: 'ask', active: true, claims: [], configDir: cfg,
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(cfg, 'projects', 'F--p'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'projects', 'F--p', A + '.jsonl'), transcript(prompt));
    if (mode) {
        fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'judge.images': mode }));
    }
    return root;
}

function run(root, args) {
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8' }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

const ask = (root) => path.join(root, '.fankeel', 'build', 'ask');
// seed 的 cfg 沒有 serve.json，所以 stationUrl 只回路由，沒有 origin。
const url = (name) => 'url: ' + gatepage.pagePath(A, '.fankeel/build/ask/' + name);

test('only the png the user pasted is written, byte for byte, and its path and url are printed before images: ask', () => {
    const root = seed([img(PNG, 'image/png'), { type: 'text', text: '這個錯誤是什麼？' }]);
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(fs.readdirSync(ask(root)).filter((f) => f.includes('-img-')), ['1-s-img-1.png']);
    const file = path.join(ask(root), '1-s-img-1.png');
    assert.deepEqual(fs.readFileSync(file), PNG);
    assert.deepEqual(out.out.trimEnd().split('\n'), [file, url('1-s-img-1.png'), 'images: ask']);
});

test('a message with no image prints nothing, writes nothing and exits 0', () => {
    const root = seed([{ type: 'text', text: 'plain question' }]);
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0);
    assert.equal(out.out, '');
    assert.equal(fs.existsSync(ask(root)), false);
});

test('images: follows judge.images — ask when unset, local and git as set', () => {
    for (const [mode, want] of [[null, 'ask'], ['local', 'local'], ['git', 'git']]) {
        const root = seed([img(PNG, 'image/png'), img(JPG, 'image/jpeg')], mode);
        const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '2-t')]);
        assert.equal(out.code, 0, out.out);
        assert.deepEqual(out.out.trimEnd().split('\n'),
            [path.join(ask(root), '2-t-img-1.png'), url('2-t-img-1.png'), path.join(ask(root), '2-t-img-2.jpg'), url('2-t-img-2.jpg'), 'images: ' + want], String(mode));
    }
});

test('the manifest beside the images names the session and the transcript line of the message', () => {
    const root = seed([img(PNG, 'image/png')]);
    run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    const m = JSON.parse(fs.readFileSync(path.join(ask(root), '1-s-images.json'), 'utf8'));
    assert.equal(m.session, A);
    assert.deepEqual(m.images.map((i) => [i.k, path.basename(i.file), i.line]), [[1, '1-s-img-1.png', 2]]);
});

test('lastPrompt skips tool_result and isMeta entries', () => {
    const p = askimages.lastPrompt(transcript('q'));
    assert.equal(p.line, 2);
    assert.deepEqual(askimages.imagesOf(p), []);
});

// design.md:19 的退路：這個 session 沒有 transcript 時不抽圖、不問存放，只寫文字描述。
// 交付方式是 images 什麼都不印、結束碼 0、什麼檔都不寫，skill 看到空輸出就走退路。
test('no transcript for this session prints nothing, writes nothing and exits 0', () => {
    const root = seed([img(PNG, 'image/png')]);
    fs.rmSync(path.join(root, 'cfg', 'projects', 'F--p', A + '.jsonl'));
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0, out.out);
    assert.equal(out.out, '');
    assert.equal(fs.existsSync(ask(root)), false);
});

test('--transcript names the file directly, and a session with no transcript prints nothing', () => {
    const root = seed([img(PNG, 'image/png')]);
    const file = path.join(root, 'cfg', 'projects', 'F--p', A + '.jsonl');
    const moved = path.join(root, 'elsewhere.jsonl');
    fs.renameSync(file, moved);
    const none = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(none.code, 0);
    assert.equal(none.out, '');
    const named = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s'), '--transcript', moved]);
    assert.equal(named.code, 0, named.out);
    assert.deepEqual(named.out.trimEnd().split('\n'), [path.join(ask(root), '1-s-img-1.png'), url('1-s-img-1.png'), 'images: ask']);
});

test('with a station recorded, url: carries its origin', () => {
    const root = seed([img(PNG, 'image/png')]);
    fs.mkdirSync(path.join(root, 'cfg', 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, 'cfg', 'fankeel', 'serve.json'), JSON.stringify({ pid: 1, port: 28888, url: 'http://127.0.0.1:28888/', started: 'x' }));
    const out = run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]);
    assert.equal(out.code, 0, out.out);
    assert.equal(out.out.split('\n')[1], 'url: http://127.0.0.1:28888' + gatepage.pagePath(A, '.fankeel/build/ask/1-s-img-1.png'));
});

// ---- record --git-images、判決 md 的 ## Images、images --record --git（ask-4 A8-A10、A13）----

// 兩張圖的 ask：先跑 images 寫出圖與 manifest，再寫 brief，brief 用 `圖 k：` 寫每張圖的描述。
function filed(mode) {
    const root = seed([img(PNG, 'image/png'), img(JPG, 'image/jpeg'), { type: 'text', text: 'q' }], mode);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    assert.equal(run(root, ['images', '--session', A, '--out', path.join(ask(root), '1-s')]).code, 0);
    const brief = path.join(ask(root), '1-s-brief.md');
    fs.writeFileSync(brief, '# Which dialog?\n\n圖 1：錯誤對話框，寫著 ENOENT\n- 圖 2：設定頁的 Save 鈕\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    return { root, brief };
}

function record(root, brief, extra) {
    return run(root, ['record', '--session', A, '--brief', brief, '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', ...(extra || [])]);
}

const judged = (root) => path.join(root, 'docs', 'judgements');
const mdOf = (root, re) => fs.readdirSync(judged(root)).find((f) => (re || /-ramp\.md$/).test(f));
const LOCAL1 = '[圖 1](../../.fankeel/build/ask/1-s-img-1.png) — 錯誤對話框，寫著 ENOENT — ' + A + ':2';

test('record --git-images 2 copies image 2 beside the judgement and lists both between Question and Answer', () => {
    const { root, brief } = filed(null);
    const out = record(root, brief, ['--git-images', '2']);
    assert.equal(out.code, 0, out.out);
    const md = mdOf(root);
    const stem = md.replace(/\.md$/, '');
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-2.jpg')), JPG);
    assert.equal(fs.existsSync(path.join(judged(root), stem + '-img-1.png')), false);
    assert.ok(out.out.split('\n').includes('tracked: docs/judgements/' + stem + '-img-2.jpg'), out.out);
    const text = fs.readFileSync(path.join(judged(root), md), 'utf8');
    const q = text.indexOf('## Question');
    const i = text.indexOf('## Images');
    const a = text.indexOf('## Answer');
    assert.ok(q >= 0 && q < i && i < a, 'Images sits between Question and Answer');
    const lines = text.split('\n');
    assert.ok(lines.includes(LOCAL1), text);
    assert.ok(lines.includes('![圖 2](' + stem + '-img-2.jpg) — 設定頁的 Save 鈕 — ' + A + ':2'), text);
    assert.ok(text.includes('# Which dialog?\n\n圖 1：錯誤對話框'), 'the brief is copied as it was');
    assert.doesNotMatch(text, /data:image/);
});

test('judge.images ask with no --git-images puts no image in git', () => {
    const { root, brief } = filed(null);
    const out = record(root, brief);
    assert.equal(out.code, 0, out.out);
    assert.equal(fs.readdirSync(judged(root)).some((f) => f.includes('-img-')), false);
    assert.doesNotMatch(out.out, /^tracked: /m);
    const lines = fs.readFileSync(path.join(judged(root), mdOf(root)), 'utf8').split('\n');
    assert.ok(lines.includes(LOCAL1));
    assert.ok(lines.some((l) => l.startsWith('[圖 2](../../.fankeel/build/ask/1-s-img-2.jpg) — ')));
});

test('judge.images git copies every image, under the name freePath gave the judgement', () => {
    const { root, brief } = filed('git');
    assert.equal(record(root, brief).code, 0);
    const out = record(root, brief);
    assert.equal(out.code, 0, out.out);
    const stem = mdOf(root, /-ramp-2\.md$/).replace(/\.md$/, '');
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-1.png')), PNG);
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-2.jpg')), JPG);
    assert.deepEqual(out.out.split('\n').filter((l) => l.startsWith('tracked: ')),
        ['tracked: docs/judgements/' + stem + '-img-1.png', 'tracked: docs/judgements/' + stem + '-img-2.jpg']);
});

test('judge.images local copies none, even with --git-images, and says how to add them later', () => {
    const { root, brief } = filed('local');
    const out = record(root, brief, ['--git-images', '1']);
    assert.equal(out.code, 0, out.out);
    assert.equal(fs.readdirSync(judged(root)).some((f) => f.includes('-img-')), false);
    assert.match(out.out, /^images: local — --git-images ignored/m);
});

test('--git-images naming an image the brief does not have files nothing', () => {
    const { root, brief } = filed(null);
    const out = record(root, brief, ['--git-images', '3']);
    assert.equal(out.code, 1);
    assert.match(out.out, /no image 3/);
    assert.equal(fs.existsSync(judged(root)) && fs.readdirSync(judged(root)).some((f) => f.endsWith('.md')), false);
});

test('a brief with no images beside it gets no ## Images section', () => {
    const { root } = filed(null);
    const plain = path.join(root, 'plain-brief.md');
    fs.writeFileSync(plain, '# Which ramp?\n');
    const out = record(root, plain);
    assert.equal(out.code, 0, out.out);
    assert.doesNotMatch(fs.readFileSync(path.join(judged(root), mdOf(root)), 'utf8'), /## Images/);
});

test('images --record --git 1 adds a local image to git later, rewrites its line and redraws the page', () => {
    const { root, brief } = filed(null);
    assert.equal(record(root, brief).code, 0);
    const md = path.join(judged(root), mdOf(root));
    const stem = path.basename(md, '.md');
    const out = run(root, ['images', '--record', md, '--git', '1', '--project', root]);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(fs.readFileSync(path.join(judged(root), stem + '-img-1.png')), PNG);
    assert.ok(out.out.split('\n').includes('tracked: docs/judgements/' + stem + '-img-1.png'), out.out);
    const lines = fs.readFileSync(md, 'utf8').split('\n');
    assert.ok(lines.includes('![圖 1](' + stem + '-img-1.png) — 錯誤對話框，寫著 ENOENT — ' + A + ':2'));
    assert.ok(lines.some((l) => l.startsWith('[圖 2](../../.fankeel/build/ask/1-s-img-2.jpg) — ')), 'image 2 stays local');
    assert.ok(fs.readFileSync(md.replace(/\.md$/, '.html'), 'utf8').includes(stem + '-img-1.png'));
    const again = run(root, ['images', '--record', md, '--git', '1', '--project', root]);
    assert.equal(again.code, 0, again.out);
    assert.match(again.out, /^already: 圖 1/m);
});

test('images --record --git with an image that is gone copies nothing', () => {
    const { root, brief } = filed(null);
    assert.equal(record(root, brief).code, 0);
    const md = path.join(judged(root), mdOf(root));
    fs.rmSync(path.join(ask(root), '1-s-img-2.jpg'));
    const out = run(root, ['images', '--record', md, '--git', '1,2', '--project', root]);
    assert.equal(out.code, 1);
    assert.match(out.out, /圖 2 is gone/);
    assert.equal(fs.readdirSync(judged(root)).some((f) => f.includes('-img-')), false);
});

test('parseList and descriptionsOf read what the brief and the flag say', () => {
    assert.deepEqual(askimages.parseList('3,1,3'), [1, 3]);
    assert.equal(askimages.parseList('1,x'), null);
    assert.equal(askimages.parseList(''), null);
    const d = askimages.descriptionsOf('# t\n\n圖 1：錯誤對話框\n- **圖 2**: 設定頁\n圖 3（不是描述）\n');
    assert.deepEqual([...d], [[1, '錯誤對話框'], [2, '設定頁']]);
});
