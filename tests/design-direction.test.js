'use strict';
// docs/90-agent/plans/2026-11-19-design-entry-gate-design.md, Success 4:
// skills/fankeel-design/direction.md holds gate A's three questions and gate
// B's one, inside AskUserQuestion's caps, and the sketch reading list.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { width } = require('../lib/handoff.js');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'skills', 'fankeel-design', 'direction.md');
const text = () => fs.readFileSync(FILE, 'utf8');
const section = (name) => text().split('\n## ' + name + '\n')[1].split('\n## ')[0];
const HEADERS = ['畫面草圖', '手機版', '草圖粗細', '挑方向'];

test('direction.md carries the four headers, each within 12 columns (lib/handoff.js:303)', () => {
    assert.ok(fs.existsSync(FILE), 'no skills/fankeel-design/direction.md');
    const found = [...text().matchAll(/^- header: `([^`]+)`$/gm)].map((m) => m[1]);
    assert.deepEqual(found, HEADERS);
    for (const h of found) assert.ok(width(h) <= 12, h + ' is ' + width(h) + ' columns');
});

test('every option description in the two gates is 100 characters or fewer', () => {
    const rows = [section('Gate A: before anything is drawn'), section('Gate B: after the sketches return')]
        .flatMap((s) => s.split('\n'))
        .map((l) => l.match(/^\| `([^`]+)` \| (.+) \|$/))
        .filter(Boolean);
    assert.equal(rows.length, 9, 'gate A has 3 + 2 + 2 options, gate B 2 rows');
    for (const [, label, desc] of rows) {
        assert.ok([...desc].length <= 100, label + ': ' + [...desc].length + ' characters');
    }
});

test('the gate A labels and their order are the ones the design fixed', () => {
    const labels = [...section('Gate A: before anything is drawn').matchAll(/^\| `([^`<]+)` \| [^`]/gm)].map((m) => m[1]);
    assert.deepEqual(labels, ['先看四個方向', '直接畫一張', '這次不畫', '只畫桌面', '加畫手機版', '只看排版', '多一個主要操作畫面']);
});

test('the lines and prompt prefixes other groups read are written in their shared shape', () => {
    const t = text();
    assert.ok(t.includes('`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「'));
    assert.ok(t.includes('`direction: <letter> <name>[，加 <letter> 的<哪一塊>] — 使用者：「…」（<sketch file>）`'));
    assert.match(t, /^direction sketch: <letter> <name> — <繞著什麼組織>\ngrain: <layout\|detail>$/m);
    assert.match(t, /`add to: <that sketch's path>`/);
    assert.match(t, /`離開中，照建議`/);
    assert.doesNotMatch(t, /草圖夠嗎/, 'the user replaced the second gate B question');
});

test('## Sketch reading is one table of sources, and names what a sketch does not read', () => {
    const s = section('Sketch reading');
    assert.match(s, /^\| 來源 \| 讀哪一節 \|$/m);
    const sources = [...s.matchAll(/^\| `([^`]+)` \|/gm)].map((m) => m[1]);
    assert.deepEqual([...new Set(sources)], ['design-guide.md', 'rules/screen-jobs.md', 'rules/operate.md', 'rules/landing.md', 'rules/app.md', 'rules/saas.md', 'rules/mobile-web.md']);
    for (const f of sources) assert.ok(fs.existsSync(path.join(ROOT, 'skills', 'fankeel-design', f)), f + ' is not on disk');
    for (const out of ['rules/universal.md', 'rules/a11y.md', 'rules/data-extremes.md', 'rules/motion.md', 'catalog/include.json']) {
        assert.ok(s.includes('`' + out + '`'), 'the not-read line names ' + out);
    }
    assert.match(s.split('\n').find((l) => l.startsWith('| `rules/mobile-web.md`')), /only when the task is itself a phone screen/);
});

// Whole-branch review: --phone follows the mockup: line, and the mockup agent
// reads rules/mobile-web.md in a prompt's paths as "the task is a phone screen",
// so a sketch for 加畫手機版 on a desktop task would draw a phone frame.
test('a sketch prompt leaves rules/mobile-web.md out unless the task is itself a phone screen', () => {
    const flat = (t) => t.replace(/\s+/g, ' ');
    assert.ok(flat(text()).includes("The session leaves `rules/mobile-web.md` out of a sketch prompt's paths unless the task is itself a phone screen"));
    const skill = flat(fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8'));
    assert.ok(skill.includes("a sketch draws one, and the session puts `rules/mobile-web.md` in its prompt's paths, only when the task is itself a phone screen"));
});
