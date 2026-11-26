'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', ...rel.split('/')), 'utf8');

test('fankeel-ask runs why.js before the brief and hands an outside answer to judge.js followup', () => {
    const skill = read('skills/fankeel-ask/SKILL.md');
    assert.match(skill, /scripts\/why\.js <詞或路徑>/);
    assert.match(skill, /judge\.js followup --session <id>/);
    assert.match(skill, /or picked by the user at the follow-up/);
});

test('fankeel-ask step 3b says what to do with a follow-up that is also outside', () => {
    assert.match(read('skills/fankeel-ask/SKILL.md'), /追問也在分支外 — 照回答處理` means\s+follow the person's answer as given, no further follow-up/);
});

test('the survey history lens runs why.js over the scanned terms', () => {
    assert.match(read('skills/fankeel-survey/SKILL.md'), /also runs `node <plugin>\/scripts\/why\.js/);
});

const flat = (rel) => read(rel).replace(/\s+/g, ' ');

// ask-7: docs/90-agent/judgements/2026-11-26-qmd-local-search.md:252 — every
// brief is preceded by why.js --files and carries a related: line.
test('fankeel-ask runs why.js --files before every brief and writes related:', () => {
    const t = flat('skills/fankeel-ask/SKILL.md');
    assert.match(t, /Before writing any brief, run `node <plugin>\/scripts\/why\.js --files <中文叫法>,<english name> \[<group>\.\.\.\]`/);
    assert.match(t, /`related: <path>, <path>`/);
    assert.match(t, /`related: none \(<terms tried>\)`, the groups exactly as passed/);
    assert.match(t, /copies the line into the record's frontmatter as `related:`/);
});

test('the related: rule is part of step 1, before the judge is dispatched', () => {
    const t = flat('skills/fankeel-ask/SKILL.md');
    const rule = t.indexOf('**Earlier judgements, before every brief.**');
    assert.ok(rule > t.indexOf('1. **Run `node <plugin>/scripts/judge.js open'), 'after step 1 opens');
    assert.ok(rule < t.indexOf('2. **Dispatch it once**'), 'before step 2');
});

// judge-11's count: the session sums the judges' missed: lines after record.
test('fankeel-ask counts missed: after record and rejudges at eight', () => {
    const t = flat('skills/fankeel-ask/SKILL.md');
    assert.match(t, /\*\*3c\. Count `missed:`\.\*\*/);
    assert.match(t, /git grep -c "\^missed:" -- <judgements bucket>/);
    assert.match(t, /At 8 or more, open a TODO with `todo\.js new --from/);
    const c = t.indexOf('**3c. Count');
    assert.ok(c > t.indexOf('**3b. If record prints'), 'after 3b');
    assert.ok(c < t.indexOf('4. **Say what the stage accepted'), 'before step 4');
});
