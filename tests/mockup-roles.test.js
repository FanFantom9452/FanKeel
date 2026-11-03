'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §5: the mockup reads
// the user map, says who sees each block, and is drawn with extreme data.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-mockup.md'), 'utf8').replace(/\s+/g, ' ');

test('the mockup agent reads the map and marks roles and the main action', () => {
    for (const s of ['`.fankeel/map.md`', '`## Frame`', '`data-roles="<role> <role>"`', '`data-action="<task>"`', 'the class names `render.html` already uses']) {
        assert.ok(AGENT.includes(s), 'the agent does not say ' + s);
    }
});

test('a data block is one copy of markup with a typical and an extreme state', () => {
    for (const s of ['`data-long`', '`data-rows`', '`?state=extreme`', 'one copy of its markup']) assert.ok(AGENT.includes(s), s);
});

test('the served check measures the extreme state, and the return names each screen\'s largest block', () => {
    assert.match(AGENT, /render\.js "<the served url>\?state=extreme" --layout/);
    assert.match(AGENT, /any `overflow` or `overlap` in it is a failure/);
    assert.match(AGENT, /its main task, its largest block, the actions one click away, and its count of top-level blocks/);
    assert.match(AGENT, /more than seven is fixed before you return/);
});

// docs/90-agent/judgements/2026-11-03-mockup-framework-lockin.md, pick D.
test('a shell or navigation the prompt names as redesigned is drawn by the design, from the project\'s own components', () => {
    assert.ok(AGENT.includes("A new block uses the class names `render.html` already uses for the same kind of element, inside the project's own shell; where the prompt names the shell or navigation as being redesigned, it goes inside the shell the design draws, still built from the project's own components."));
    assert.ok(AGENT.includes('Rewrite only that part. The part may be the whole page when the approach says so.'));
});
