'use strict';
// design-35 / design-27: the nine-contrary ruling
// (docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md) and the
// designmotionhq write-back (docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:417-498).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DESIGN = path.join(ROOT, 'skills', 'fankeel-design');
const read = (rel) => fs.readFileSync(path.join(DESIGN, rel), 'utf8').replace(/\r\n/g, '\n');
const readRoot = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const bullets = (rel) => read(rel).split('\n').filter((l) => l.startsWith('- '));
const TAG = '[designmotionhq]';

// extract :417-498, the rows marked 精 that are neither scene- nor component-bound:
// [id, file under skills/fankeel-design, line, phrase on that line].
const PRECISE = [
    ['V-28#5', 'rules/saas.md', 107, /1px lighter top edge/],
    ['p-29#5', 'rules/saas.md', 83, /wherever the hierarchy is deeper than two levels/],
    ['p-73#3', 'rules/saas.md', 108, /about 20% less saturated/],
    ['V-01#3', 'rules/data-extremes.md', 30, /a back arrow flips/],
    ['V-01#4', 'rules/data-extremes.md', 21, /formatted through `Intl`/],
    ['p-03#2', 'rules/operate.md', 19, /0\.08 as the default/],
    ['p-36#1', 'rules/operate.md', 20, /about 2, 12 and 32px/],
    ['V-28#1', 'rules/operate.md', 20, /0 1px 2px with 0 8px 24px/],
    ['V-13#6', 'rules/mobile-web.md', 21, /padded by the bar's height plus the inset/],
    ['V-13#5', 'rules/mobile-web.md', 25, /the 44 by 44px touch target applies there/],
    ['p-02#4', 'rules/landing.md', 17, /a result with its unit/],
    ['p-67#5', 'rules/landing.md', 18, /benefits are three at most/],
    ['p-02#5', 'rules/landing.md', 19, /up to three callouts pointing at real UI/],
    ['V-16#1', 'design-guide.md', 57, /actually loaded by the page/],
    ['p-69#1', 'design-guide.md', 79, /named by role \(surface, text, accent\)/],
    ['p-70#3', 'design-guide.md', 80, /grey secondary text is where it most often fails/],
    ['V-30#5', 'design-guide.md', 84, /lean toward the primary hue by about 4%/],
    ['p-72#2', 'design-guide.md', 90, /such as 4, 8, 12, 16 and 24px/],
    ['p-53#5', 'design-guide.md', 95, /contrast measured at the lightest point/],
    ['p-14#2', 'design-guide.md', 112, /250ms in and about 150ms out/],
    ['p-21#1', 'design-guide.md', 112, /linear timing is kept for spinners and marquees/],
    ['p-68#1', 'design-guide.md', 116, /animation-timeline: scroll\(\)/],
];

const EXCLUDED = [
    ['p-53#1', 'its only counterpart is reference ui-guide.md, and gradients sit on few screens; stays reference'],
    ['p-66#1', 'icon drawing (circle size, 24px grid, 2px stroke) is one component set; stays reference'],
    ['p-71#2', 'duplicate of operate.md grouping by space and design-guide.md "group with space and tone first"'],
    ['p-74#4', 'its glow contradicts design-guide.md "no neon and no outer glow"; design-guide.md already says colour is never the only carrier'],
    ['p-75#2', 'its 55% opacity description contradicts the same source p-70#3 on solid greys; one source contradicting itself'],
    ['V-16#3', 'the 40/700, 24/700, 18/400, 14/400 scale is read off one video frame with no source; design-guide.md caps families already'],
    ['V-17#2', 'duplicate of design-guide.md "accent on one element per screen"'],
    ['V-26#2', 'operate.md already folds secondary actions past the third into a menu'],
    ['p-64#1', 'a card hover spec, one component (user answer 2); its 200ms already sits in the 150 to 250ms band'],
    ['p-64#4', 'an image zoom inside one card, one component (user answer 2)'],
    ['V-05#3', 'a theme-toggle reveal, one component and decorative (user answer 2)'],
    ['p-29#2', 'the 40% / 56% figures are unverified, and mobile-web.md already forbids hiding primary destinations behind a hamburger'],
    ['p-39#6', 'a segmented control under five tabs is one component; stays reference'],
    ['p-73#5', 'duplicate of saas.md "one text colour used at different opacities for hierarchy"'],
    ['p-02#3', 'universal.md already ranks primary, secondary and text link; 90/10 is an unmeasured weight estimate'],
    ['p-67#1', 'a fixed Hero, proof, pain, solution, CTA order differs from landing.md\'s order by visitor question; not more precise, another order'],
    ['p-67#2', 'a 3-second read cannot be checked on a mockup'],
];

// More precise, not written yet: the group's Modify files ran out (plan Risks).
const DEFERRED = [
    ['p-62#1', 'not written yet: group D had no Modify slot left under FILE_CAP, so motion.md:26 waits for a later round; the value is extract :459'],
    ['p-46#2', 'not written yet: group D had no Modify slot left under FILE_CAP, so a11y.md:13 waits for a later round; the value is extract :473'],
];

test('a pending submit goes busy, never greyed out (nine-contrary :72)', () => {
    const lines = bullets('rules/data-extremes.md');
    const busy = lines.filter((l) => /goes busy while its request is pending/.test(l));
    assert.equal(busy.length, 1);
    assert.match(busy[0], /keeps its width and focus, shows a spinner, and ignores a second press, so one press cannot send twice/);
    assert.match(busy[0], /it is not greyed out as disabled\./);
    assert.match(busy[0], /\[impeccable\] \[designmotionhq\]\s*$/);
    assert.ok(!lines.some((l) => /is disabled while its request is pending/.test(l)));
});

test('saas forms point at the busy state, not the old disable (nine-contrary :137)', () => {
    const text = read('rules/saas.md');
    assert.match(text, /\(the pending-request busy state in data-extremes\.md still applies\)/);
    assert.doesNotMatch(text, /pending-request disable/);
});

test('ui-guide: the FAQ accordion line carries the note before its source (nine-contrary :78)', () => {
    const lines = readRoot('docs/90-agent/reference/ui-guide.md').split('\n').filter((l) => l.includes('FAQ、條款等長內容用手風琴折疊'));
    assert.equal(lines.length, 1);
    assert.ok(lines[0].includes('（count=1）（fankeel 註：FAQ 不照「一次只開一項」，可同時開多題；一步接一步的流程才單開，依 designmotionhq p-62#3）來源：https://'));
});

test('every designmotionhq write-back sits on its line, original tag first, designmotionhq last', () => {
    for (const [id, rel, line, re] of PRECISE) {
        const hit = bullets(rel).filter((l) => re.test(l));
        assert.equal(hit.length, 1, id + ' in ' + rel + ': ' + hit.length + ' lines');
        assert.match(read(rel).split('\n')[line - 1], re, id + ' is not on ' + rel + ':' + line);
        assert.match(hit[0], /\[[a-z0-9-]+\] \[designmotionhq\]\s*$/, id + ': want [<original>] ' + TAG + ' at the end');
    }
});

test('each excluded or deferred row has a reason and is not also written back', () => {
    const kept = new Set(PRECISE.map(([id]) => id));
    for (const [id, reason] of [...EXCLUDED, ...DEFERRED]) {
        assert.ok(!kept.has(id), id + ' is both written back and set aside');
        assert.ok(reason.length >= 20, id + ' has no reason');
    }
});

test('the tag appears on the write-backs and the busy line, nowhere else', () => {
    const files = ['design-guide.md', ...fs.readdirSync(path.join(DESIGN, 'rules')).filter((f) => f.endsWith('.md')).map((f) => 'rules/' + f)];
    const tagged = files.flatMap((rel) => bullets(rel).filter((l) => l.includes(TAG)));
    const written = new Set(PRECISE.map(([, rel, , re]) => bullets(rel).find((l) => re.test(l))));
    assert.equal(PRECISE.length, 22);
    assert.equal(tagged.length, written.size + 1);
    assert.match(read('design-guide.md'), /\[designmotionhq\] for the @designmotionhq pattern pages and videos/);
});

test('designmotionhq-precise.md marks every 更精確 row once, as the arrays here say (design-27)', () => {
    const rows = readRoot('docs/90-agent/reference/design-sources/designmotionhq-precise.md').split('\n')
        .filter((l) => /^\| [pV]-\d+#\d+ \|/.test(l))
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    const by = new Map();
    for (const [id, where, why] of rows) {
        assert.ok(!by.has(id), id + ' listed twice');
        by.set(id, { where, why });
    }
    assert.equal(rows.length, PRECISE.length + EXCLUDED.length + DEFERRED.length);
    assert.equal(rows.length, 41);
    for (const [id, rel, line] of PRECISE) {
        assert.equal(by.get(id) && by.get(id).where, '已收進 skills/fankeel-design/' + rel + ':' + line, id);
    }
    for (const [id, reason] of EXCLUDED) assert.deepEqual(by.get(id), { where: '排除', why: reason }, id);
    for (const [id, reason] of DEFERRED) assert.deepEqual(by.get(id), { where: '未收', why: reason }, id);
});

test('mockup.md: a shipped screen changes only after current and proposed side by side, and ship is not approval', () => {
    const text = read('mockup.md').replace(/\s+/g, ' ');
    assert.match(text, /\*\*Changing a screen that already ships\.\*\*/);
    assert.match(text, /the current screen and the proposed one side by side before the gate/);
    assert.match(text, /rendered from the real code/);
    assert.match(text, /A render reviewer's `ship` is a verdict on the page's quality, not the user's approval/);
    assert.match(text, /only with the user's own answer quoted on its line/);
});
