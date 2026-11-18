'use strict';

// profile-5 (docs/90-agent/todo/profile-5.md): docs/90-agent/reference/profile-keys.md
// is the table of every profile key, the files that read it, what it changes,
// and a ruling where a hook or a rule does not follow it. These tests keep it
// from rotting: a key added to KEYS without a row fails, a row whose cited file
// no longer reads its key fails, and a ruling that is not 一致 has to name a
// TODO entry that is still on disk.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { KEYS } = require('../lib/profile.js');

const ROOT = path.join(__dirname, '..');
const PAGE = path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md');
const TODO = path.join(ROOT, 'docs', '90-agent', 'todo');
// Keys a reader builds from a prefix: lib/stages.js brainModel reads
// 'stage.model.' + stage, lib/render.js reads 'prompt.' + name.
const COMPUTED = ['stage.model.', 'prompt.'];
const CITE = /`([\w./-]+\.(?:js|ts|md)):(\d+)`/g;

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function rows() {
    const out = new Map();
    for (const line of fs.readFileSync(PAGE, 'utf8').split(/\r?\n/)) {
        const m = /^\| `([^`]+)` \|(.*)\|\s*$/.exec(line);
        if (!m) continue;
        out.set(m[1], m[2].split('|').map((s) => s.trim()));
    }
    return out;
}

function needle(key) {
    const prefix = COMPUTED.find((p) => key.startsWith(p));
    return prefix
        ? new RegExp('[\'"`]' + esc(prefix) + '[\'"`]')
        : new RegExp('[\'"`]' + esc(key) + '[\'"`=]');
}

test('every key in lib/profile.js KEYS has one row, and every row is a key', () => {
    const table = rows();
    for (const key of Object.keys(KEYS)) assert.ok(table.has(key), key + ' has no row in profile-keys.md');
    for (const key of table.keys()) assert.ok(Object.prototype.hasOwnProperty.call(KEYS, key), key + ' is a row but not a key');
    assert.equal(table.size, Object.keys(KEYS).length);
});

test('every file a row cites still names its key, and the cited line is inside the file', () => {
    for (const [key, cells] of rows()) {
        const cites = [...cells[0].matchAll(CITE)];
        assert.ok(cites.length, key + ': no `path:line` in the reader cell');
        for (const [, rel, line] of cites) {
            const file = path.join(ROOT, rel);
            assert.ok(fs.existsSync(file), key + ': ' + rel + ' is gone');
            const text = fs.readFileSync(file, 'utf8');
            assert.ok(Number(line) <= text.split(/\r?\n/).length, key + ': ' + rel + ':' + line + ' is past the end of the file');
            assert.match(text, needle(key), key + ': ' + rel + ' no longer names the key');
        }
    }
});

test('a ruling that is not 一致 links a TODO entry that is on disk', () => {
    let open = 0;
    for (const [key, cells] of rows()) {
        const ruling = cells[2];
        assert.match(ruling, /^(一致|改 hook|改規則)/, key + ': ruling must open with 一致, 改 hook or 改規則');
        if (ruling.startsWith('一致')) continue;
        open += 1;
        const link = /\]\(\.\.\/todo\/([\w-]+)\.md\)/.exec(ruling);
        assert.ok(link, key + ': a 改 ruling links ../todo/<id>.md');
        assert.ok(fs.existsSync(path.join(TODO, link[1] + '.md')), key + ': ' + link[1] + ' is not on disk');
    }
    // The 2026-11-18 survey found two, profile-6 (land.push) and profile-7
    // (design.skill), and the 11-18 TODO patrol fixed both. With none left open,
    // those two rows must still be here, say 一致 and name the test that proves
    // it, so a page rewritten without them still fails.
    if (open > 0) return;
    const table = rows();
    for (const [key, proof] of [['land.push', 'guard-push-profile'], ['design.skill', 'design-skill-inject']]) {
        assert.ok(table.has(key), key + ': the fixed row is gone');
        assert.match(table.get(key)[2], new RegExp('^一致.*`tests/' + proof + '\\.test\\.js`'), key + ': the fixed row names its proof');
    }
});

test('the stage.agents section names the value it set and the measurement it rests on', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    const at = text.indexOf('## 2026-11-18：`stage.agents`');
    assert.ok(at >= 0, 'no stage.agents section');
    const section = text.slice(at);
    assert.match(section, /`survey,build,verify`/);
    assert.match(section, /\$6\.26/);
    assert.match(section, /quota-4/);
});
