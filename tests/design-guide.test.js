'use strict';
// skills/fankeel-design/design-guide.md: fankeel's own design rules, one
// page, read by every mockup before any design skill a prompt names.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const GUIDE = path.join(ROOT, 'skills', 'fankeel-design', 'design-guide.md');

test('the guide is one page, with its seven sections, and names the four skills it is distilled from', () => {
    const text = fs.readFileSync(GUIDE, 'utf8');
    const lines = text.split('\n').length;
    assert.ok(lines <= 150, 'the guide is ' + lines + ' lines; one page is 150');
    for (const h of ['## Direction', '## Operate', '## Type', '## Colour', '## Space and layout', '## Motion', '## Never']) {
        assert.ok(text.includes('\n' + h + '\n'), 'no ' + h + ' section');
    }
    for (const s of ['taste-skill', 'frontend-design', 'ui-ux-pro-max', 'impeccable']) assert.ok(text.includes(s), 'the guide does not name ' + s);
    assert.match(text, /prefers-reduced-motion/);
});

test('the mockup agent reads the guide first, and the design skill takes a list and auto', () => {
    const agent = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
    assert.match(agent, /skills\/fankeel-design\/design-guide\.md/);
    assert.doesNotMatch(agent.replace(/\s+/g, ' '), /a prompt that names none is a prompt to say so/);
    const design = designSkillText(ROOT).replace(/\s+/g, ' ');
    assert.match(design, /\[design-guide\.md\]\(design-guide\.md\)/);
    assert.match(design, /`design\.mockup: auto`/);
    assert.match(design, /`design\.skill` is a list/);
});

test('the guide carries the 2026-10-27 picks, and the mockup agent uses the catalogue and the lint', () => {
    const text = fs.readFileSync(GUIDE, 'utf8');
    assert.match(text, /designer-skills/);
    assert.match(text, /45 to 75ch/);
    assert.match(text, /16px on ordinary pages and 13px on dense operate screens/);
    assert.match(text, /accent on one element per screen/);
    assert.match(text, /never a card in a card/);
    assert.match(text, /catalog\/include\.json/);
    assert.match(text, /scripts\/design-lint\.js/);
    assert.doesNotMatch(text, /Animate `transform` and `opacity` only/);
    assert.doesNotMatch(text, /A neutral ground and one accent, locked across the whole page/);
    const agent = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
    assert.match(agent, /catalog\/include\.json/);
    assert.match(agent, /`check` is `review`/);
    assert.match(agent, /scripts\/design-lint\.js/);
});

// docs/99-archive/2026-11-19-design-entry-gate-design.md §6 and §9: the
// skill points at direction.md, gate A question 2 decides the phone, and
// render.json no longer answers it.
test('the design skill sends gate A through direction.md and lets question 2 decide the phone', () => {
    const raw = designSkillText(ROOT);
    const design = raw.replace(/\s+/g, ' ');
    assert.match(design, /gate A in \[direction\.md\]\(direction\.md\) follows `confirmed:` and comes before the approach/);
    assert.match(design, /gate A's four sketches are a question put to the user, not a second approach/);
    const gate = raw.split(/\r?\n/).filter((l) => l.includes('關卡 A 題 2'));
    assert.equal(gate.length, 1, 'one line carries 關卡 A 題 2');
    assert.match(gate[0], /`design\.phone` decides only which of its two options is Recommended/);
    assert.match(design, /\[--nature <list>\] \[--phone\] \[--scene <list>\]`/);
    assert.match(design, /`--phone` whenever the `mockup:` line says `phone <width>`/);
    assert.match(design, /`design\.mockup: auto`\*\* still sends gate A/);
    for (const gone of ['mobileDeclared(fs.readFileSync', 'The project declared a phone, and nobody is asked',
        'ask the user once, through AskUserQuestion, whether this project needs a phone layout', 'dispatch the mockup without asking',
        'the session writes `true` itself']) {
        assert.ok(!design.includes(gone), 'still says: ' + gone);
    }
    assert.ok(fs.existsSync(path.join(ROOT, 'skills', 'fankeel-design', 'direction.md')), 'the link has a target');
});

test('screen-jobs no longer says render.json loads mobile-web', () => {
    const jobs = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'rules', 'screen-jobs.md'), 'utf8');
    const row = jobs.split('\n').find((l) => l.startsWith('| `phone-home`'));
    assert.match(row, /rules\/mobile-web\.md \(which loads when design-traits\.js runs with `--phone`/);
    assert.doesNotMatch(row, /render\.json/);
});

// docs/90-agent/plans/2026-11-27-station-v3-j-staged-notes.md: step 3 of the
// design skill moves to mockup.md (group J); the tests that assert its
// sentences read SKILL.md and mockup.md back in their old order.
test('designSkillText returns SKILL.md alone, or splices mockup.md\'s body in before step 4', () => {
    const root = tmp('design-skill-text-');
    const dir = path.join(root, 'skills', 'fankeel-design');
    fs.mkdirSync(dir, { recursive: true });
    const skill = '---\nname: fankeel-design\n---\n\n# fankeel-design\n\n### 3. The mockup — frontend work only\n\nPointer.\n\n### 4. The success criterion\n\nEnd.\n';
    fs.writeFileSync(path.join(dir, 'SKILL.md'), skill);
    assert.equal(designSkillText(root), skill, 'no mockup.md: SKILL.md alone');
    const want = '---\nname: fankeel-design\n---\n\n# fankeel-design\n\n### 3. The mockup — frontend work only\n\nPointer.\n\n'
        + '**Flow before screens.** Step text.\n\n**One way through the gate.** Last.\n\n### 4. The success criterion\n\nEnd.\n';
    const step = '---\nstatus: current\nlast_verified: 2026-11-27\nsource_of_truth: x\n---\n\n# Step 3: the mockup — frontend work only\n\nRead this when design judges the task to be front-end work.\n\n\n'
        + '**Flow before screens.** Step text.\n\n**One way through the gate.** Last.\n';
    fs.writeFileSync(path.join(dir, 'mockup.md'), step);
    assert.equal(designSkillText(root), want);
    fs.writeFileSync(path.join(dir, 'mockup.md'), step.replace(/\n/g, '\r\n'));
    assert.equal(designSkillText(root), want, 'a CRLF mockup.md splices the same text');
    const got = designSkillText(root);
    for (const gone of ['status: current', '# Step 3', 'Read this when design judges']) assert.ok(!got.includes(gone), 'still holds ' + gone);
    fs.writeFileSync(path.join(dir, 'SKILL.md'), '# fankeel-design\n\n### 3. The mockup\n');
    assert.throws(() => designSkillText(root), /SKILL\.md has no "### 4\. The success criterion"/);
});

test('on this repository, designSkillText holds step 3 between its heading and step 4', () => {
    const text = designSkillText(ROOT);
    if (!fs.existsSync(path.join(ROOT, 'skills', 'fankeel-design', 'mockup.md'))) {
        assert.equal(text, fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8'));
    }
    const step3 = text.split('### 3. The mockup')[1].split('### 4. The success criterion')[0];
    assert.ok(step3.includes('**Flow before screens.**'), 'step 3 lacks its first paragraph');
    assert.ok(step3.includes('**One way through the gate.**'), 'step 3 lacks its last paragraph');
});
