'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §4: operate screens
// get their own rules in the one guide, not a second guide beside it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GUIDE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'design-guide.md');

test('the guide has an Operate section between Direction and Type, and stays one page', () => {
    const text = fs.readFileSync(GUIDE, 'utf8');
    const at = text.indexOf('\n## Operate\n');
    assert.ok(at > text.indexOf('\n## Direction\n') && at < text.indexOf('\n## Type\n'), 'no Operate between Direction and Type');
    const section = text.slice(at, text.indexOf('\n## Type\n'));
    for (const s of ['`users.md`', 'largest block', 'one click from its entry screen', 'two levels deep', 'disabled, with the reason', 'Seven top-level blocks', '6 to 25', 'never truncated', 'longest and shortest value and with 0, 1 and many rows', 'its app shell', 'three-click rule']) {
        assert.ok(section.includes(s), 'Operate does not say ' + s);
    }
    assert.match(text, /\[ops\] for the 2026-11-03 survey/);
    assert.ok(text.split('\n').length <= 150, 'the guide is over one page');
    assert.doesNotMatch(fs.readdirSync(path.dirname(GUIDE)).join(' '), /saas/i);
});

// docs/90-agent/judgements/2026-11-03-mockup-framework-lockin.md, pick D: this
// was the one rule that kept a stated redesign of the shell or navigation out
// of the mockup.
test('the mockup keeps the app shell unless the design states a redesign of the shell or navigation', () => {
    const text = fs.readFileSync(GUIDE, 'utf8');
    assert.ok(text.includes("\n- A new block uses the project's own components inside its app shell; the mockup draws its own navigation or shell only where the design states a redesign of them, as [Direction](#direction) asks of every redesign. [ops]\n"));
});
