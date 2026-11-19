# B gates — notes

`tests/leave.test.js:301` deep-equals the whole `d.gates` row written by `hooks/leave.js`, with no `outcome` key. Once Task 1 lands, that row also carries `outcome: 'other'` (`picked: '進 design'` matches a label that starts with neither Go to/Wrap up, Back to nor Stay in, and `other` writes no `reason`), so that one case turns red.

`tests/leave.test.js` is in B's `owns`; Task 1 step 6 applies this edit:

In `tests/leave.test.js:301`, replace

    assert.deepEqual(d.gates, [{ at: askedAt, stage: 'design', header: 'survey', question: 'Which way?', labels: ['進 design', '留在 survey'], descriptions: ['', ''], picked: '進 design' }]);

with

    assert.deepEqual(d.gates, [{ at: askedAt, stage: 'design', header: 'survey', question: 'Which way?', labels: ['進 design', '留在 survey'], descriptions: ['', ''], picked: '進 design', outcome: 'other' }]);

No other test in `tests/` deep-equals a gates row from `lib/gates.js` (checked by grep: `station-project-gates`, `station-quota-data`, `ctx`, and `mobile-sources` assert on other `gates` shapes).

The plan also makes one call the design leaves open: `back` or `stay` with an empty description writes no `reason` at all, rather than `''`. D's registry.md entry should say `reason` is omitted then.
